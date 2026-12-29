---
title: "Everything is Ready and nothing works: teaching Kubernetes to survive losing a data center"
seo_title: "Teaching Kubernetes and etcd to survive losing a data center"
description: "A Kubernetes cluster stretched over three sites passed every probe and still failed. What broke in the network, the API and etcd, and how we fixed it."
slug: "kubernetes-etcd-survive-losing-a-data-center"
date: "2026-12-18"
cover_image: "/img/blog/covers/kubernetes-etcd-survive-losing-a-data-center.jpg"
images: ["/img/blog/covers/kubernetes-etcd-survive-losing-a-data-center.jpg"]
hide_body_cover: true
author: "Andrei Kvapil"
type: "article"
topics: ["Kubernetes", "etcd", "Cilium", "Talos", "High availability", "Open source"]
language: "en"
primary_topic: "platform-operations"
blog_topics: ["platform-operations", "open-source-research"]
cover_title: "Teaching Kubernetes and etcd to survive losing a data center"
---

![etcd between two forks, threek and twok](/img/blog/covers/kubernetes-etcd-survive-losing-a-data-center.jpg)

We built a platform that runs as one Kubernetes cluster stretched across three sites, and then we started cutting the network between them. In almost every test the result was the same: every pod was Ready, every probe was green, and the service did not work. This post is about how we got to real fault tolerance for that platform, what broke on the way, and the tools we had to write to fix it.

Many people know us at Ænix as the developers of Cozystack. Besides Cozystack, we build a turnkey platform for running a public cloud. It has billing, projects, self-service, integrations with external systems, and several backends, Cozystack among them.

The platform is built on Kubernetes in the most literal sense. Its backend runs on the Kubernetes [API Aggregation Layer](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/apiserver-aggregation/) and controller-runtime. Its own resources live in etcd clusters managed by our [etcd-operator](https://github.com/cozystack/etcd-operator), and its only relational database, the Postgres behind Keycloak, is run by the CloudNativePG (CNPG) operator. The platform has no state store, leader election or replication of its own: it gets all of that from Kubernetes.

This design let us avoid replicated storage entirely. There is no DRBD, no Ceph and no disk synchronization between sites. Every etcd member and every Postgres replica sits on its own local volume, and etcd and Postgres carry data between sites through their own replication. They have to agree on which copy is the primary anyway, so doing the same work again one layer below would be redundant. Block replication between cities would also add latency to every write and bring one more layer that we would have to teach to survive a broken link.

We chose this design on purpose. Kubernetes was built for fault tolerance from the start: the declared state lives in etcd behind a quorum, controllers bring the system back to that state after any failure, everything that must run as a single instance uses leader election, and probes take traffic away from unhealthy pods. If you build the whole backend on these mechanisms, the platform should get fault tolerance almost for free.

In practice, Kubernetes turned out to be far less ready for this than people usually assume, and we had to build a lot of it ourselves.

## The setup

We tested the theory on one of our real installations. The system is sized for up to 10,000 concurrent users, and the fault tolerance requirement was simple: losing any site, or the link between any two sites, must not take the platform down.

Here is how it is laid out, so the rest of the post is easy to follow. It is a single Kubernetes cluster on our own hardware, stretched across three sites, with no replication between clusters and no managed cloud services. Every node carries the standard `topology.kubernetes.io/zone` label, so in this post "zone" and "site" mean the same thing.

- Two data centers in different cities run all of the workload. A third site holds a single node called the witness, which acts as an arbiter; I explain below why it is needed. The sites are connected over L3, with no shared L2 between them.
- Latency from the main sites to the witness is about 23 ms and 43 ms. Inside a site it is a fraction of a millisecond.
- The link between the data centers is 100 Mbit/s. That is narrow, so we cannot afford unnecessary traffic over it, which is one more reason to keep requests inside their own zone wherever possible.
- There are 13 nodes. Each site has one control-plane node, and each data center also has two database nodes, two workload nodes and one monitoring node. The witness has only its control-plane node.
- The nodes run Talos Linux. The network is Cilium with VXLAN tunnels between nodes and kube-proxy replacement, which means Cilium itself implements Kubernetes Services and decides which pod a connection goes to. Users come in from outside through Cilium's Gateway API implementation, with an entry point in each data center.

There are two levels of etcd here, and the distinction matters later.

The first is the etcd of Kubernetes itself. Talos runs its three members on the control-plane nodes, one per site, and a kube-apiserver runs next to each of them.

The second is the platform's etcd. Each platform service (`iam`, `files`, `logging`, `notifications` and others, eight in total) is a separate aggregated API server in its own namespace with its own three-member etcd cluster. etcd-operator manages these clusters and places one member of each in every zone: both data centers and the witness. A request to the platform API first reaches kube-apiserver, which passes it through the aggregation layer to the API server of the right service, and that server reads and writes its own etcd. So one Kubernetes cluster holds nine etcd clusters: one for Kubernetes and eight for the platform.

The platform stores logs in VictoriaLogs in cluster mode, and its only relational database, as I said, is the Postgres for Keycloak.

We tested on these versions:

- Kubernetes 1.36.3 on Talos 1.14.0-alpha.1;
- Cilium 1.19.5;
- etcd 3.6.11 for Kubernetes (the stock Talos image) and 3.6.1 for the platform;
- etcd-operator 0.5.8;
- VictoriaLogs 1.47.0;
- extractedprism 0.6.0.

The tests that taught us the most were network failures and the loss of a site. Almost every such run ended the same way: all pods Ready, all probes green, and the service down.

Below I go through what broke at each level (the network between sites, access to the Kubernetes API, and etcd itself) and how we fixed it. Along the way I describe three small projects that grew out of this work:

- [extractedprism](https://github.com/lexfrei/extractedprism), a local load balancer for the Kubernetes API on every node, inspired by Talos KubePrism. It does not depend on discovery and can move kubelet away from an API server that has lost quorum;
- [threek](https://github.com/aenix-io/threek), an agent that keeps the etcd leader on the site that can see every other site;
- [twok](https://github.com/aenix-io/twok), a research project on running etcd on two sites with an external arbiter instead of a third member.

## Why we need a witness

We started with only two data centers, but fault tolerance required a third site. etcd, and the whole of Kubernetes with it, keeps working as long as it has quorum, a strict majority of voting members. With only two data centers, the majority always ends up in one of them. Put two members in the first data center and one in the second, and losing the first takes quorum with it. Split them evenly, and quorum is lost when either one fails, while a broken link between them leaves neither side able to write. However you arrange the members, one data center becomes the one the cluster cannot live without.

A third vote on a separate site breaks that symmetry. When either data center or the link between them fails, one side still holds two votes out of three. You do not need a full third data center for this. The witness runs no workload: it has one control-plane node with an etcd member and an API server, and its job is to vote.

This approach has a cost. The witness is a full Raft member and takes part in confirming every write, so the latency to it directly affects how fast etcd is.

## Latency or availability

When you stretch a cluster across cities, the first thing you hit is speed, before fault tolerance even comes up. Every hop between sites costs tens of milliseconds, and Kubernetes Services spread traffic evenly over all endpoints by default. A chain of a controller, an aggregated API and a SubjectAccessReview (a request asking kube-apiserver whether a user may perform an action) can easily collect several cross-zone hops for one request.

The first interesting case involved the `kubernetes` Service in the `default` namespace. Kubernetes creates this Service in every cluster, and pods use its address (usually `10.96.0.1`) to find the Kubernetes API. Everything in the cluster talks to it: controllers, operators, any pod that needs the API. The API servers publish the endpoints for this Service themselves, each adding its own address. The witness is farther away than the other sites, so requests that landed on its API server took noticeably longer. To avoid that, we gave the witness API server the flag `--endpoint-reconciler-type=none`. With this flag, the server stops publishing its endpoint into the `kubernetes` Service, and clients in the cluster no longer reach it, while the witness remains a full etcd member and still votes in the quorum.

That fixed one Service on one site. For the rest of our Services we set `trafficDistribution: PreferClose`. This field asks for traffic to go to pods in the client's zone first, and to other zones only when the client's zone has none. The `trafficDistribution` field with the `PreferClose` value became GA in Kubernetes 1.33, and on a cluster without zones it falls back to the default behavior:

```yaml
apiVersion: v1
kind: Service
spec:
  trafficDistribution: PreferClose
```

> Kubernetes 1.33 added the value `PreferSameZone` as a synonym for `PreferClose`. In 1.35 `PreferSameZone` became GA and `PreferClose` was deprecated. Cilium 1.19.5 supports only `PreferClose` (and the `service.kubernetes.io/topology-mode` annotation); with `PreferSameZone`, zone-aware routing does not work in it.

etcd cannot do this. Every write and every linearizable read (a read guaranteed to see the latest write) must be confirmed by a majority of members. When the members sit in different zones, every such operation pays the cross-zone RTT, the time a packet takes to reach another site and come back. No Service setting gets around that. We still placed etcd members one per zone, and we pull the API server of each platform service toward the zones that hold its etcd members with a soft, preferred `podAffinity`. On the test cluster, reads from etcd took 139–166 ms with this layout.

## The illusion of Ready

The worst scenario was not a site dying completely but a partial failure. In this test we cut the link between the two data centers while both sides could still reach the witness and the witness could reach both. Every site and every etcd member is alive, and quorum formally exists, but not every member can reach every other member.

The loss of a whole site works as designed: the two remaining members elect a new leader and the cluster carries on. A partial failure, however, brought the cluster to a standstill. [Kirill Ilin](https://github.com/sircthulhu), who ran the tests, summed it up: linearizable reads were slow, writes were either slow or failed, and the API servers kept reporting that everything was fine.

![The link between sites A and B is cut, and the witness can see both](partial-partition.png)

Kubernetes is not lying here. A readiness probe answers whether the process is alive and responds locally. It does not answer whether the process can serve a request right now across a partly broken network. A pod that accepts TCP connections but hangs on every request stays in the endpoints, and traffic keeps going to it.

Logs gave us the clearest example. VictoriaLogs in cluster mode has three kinds of nodes: `vlinsert` accepts logs, `vlstorage` stores them, and `vlselect` runs queries. Logs are sharded across the `vlstorage` nodes without replicas, so every query goes to all of them at once. If one node ends up on the other side of the partition, `vlselect` waits for it until the 30-second query deadline and then aborts the whole query. During the partition, users saw no logs at all rather than half of them. The `-search.allowPartialResponse` flag does not help: it applies only when a node returns an error, the connection timeout is hardwired to the same 30 seconds, and on a keep-alive connection that is already open between queries no error arrives at all. All the pods stay Ready the whole time.

![vlselect waits 30 seconds for an unreachable vlstorage and aborts the whole query](victorialogs-partition.png)

We fixed this with the layout that VictoriaLogs itself recommends for high availability: a full copy of the logs in each zone, a separate cluster per zone, a collector that writes to all of them, and readers that query the `vlselect` in their own zone through a Service with `PreferClose`. The price is twice the storage, because each zone keeps all the logs. In return, a query that used to hang for 30 seconds and fail answered in under a second when we measured it in production. The price turned out to be small for us: over eight weeks each copy grew to about 26 GiB with 90-day retention, so the second copy costs a few tens of gigabytes of disk.

In the end, almost all of our work came down to one goal: make Ready mean "works" again, and stop sending traffic where nobody can serve it.

## The network

### A gateway that does not know about zones

Cilium's Gateway API implementation was the biggest surprise in the network. A request from outside arrives at the entry point in one of the data centers, where the Envoy built into Cilium accepts it and picks the pod to send it to. Inside the cluster, pods on different nodes talk through VXLAN tunnels. The problem is that Envoy builds its list of pods (its upstream) from the endpoints of all zones and ignores `PreferClose` (cilium/cilium#48738, #48134). When we blocked VXLAN traffic between zones in one direction, about half of the requests through each entry point timed out.

We worked around it with an extra Service next to each real one: `<svc>-zonal`, a Service without a selector whose only endpoint is the ClusterIP of the real Service. Envoy sees a single address, and the actual pod is chosen by the Cilium datapath (its eBPF programs on each node), which does respect zones. After this change every request on the test stand went through. There is a downside: the pod is chosen per connection rather than per request, so Envoy's retries and its outlier detection (Envoy removing pods that return errors from load balancing) no longer mean much.

![Left: Envoy balances across pods in every zone. Right: with svc-zonal, Cilium picks the pod and respects zones](gateway-zonal.png)

## Access to the Kubernetes API

This is where we found the most problems. On a node, clients reach the Kubernetes API in two ways: kubelet and everything else on the host go through a local load balancer, and pods go through the `kubernetes` Service in the `default` namespace, the same `10.96.0.1`. Both paths had problems.

### KubePrism and extractedprism

Talos ships KubePrism, a local TCP load balancer on `localhost:7445` that spreads kubelet's connections across all control-plane nodes. It builds its list of backends from the cluster's external endpoint in the machine config and from the addresses of control-plane nodes that it learns through Talos discovery.

In practice, KubePrism on our workers knew exactly one address, the cluster's external endpoint. When we isolated the site that held that address, the nodes on the majority side went NotReady.

When we looked into why, the picture was this. Discovery has two registries. The Kubernetes registry is simple: nodes store data about themselves in annotations on their `Node` objects and learn about each other from there. Since Kubernetes 1.32, however, the `AuthorizeNodeWithSelectors` feature gate restricts nodes' access to other nodes' `Node` objects, and this registry stopped working properly. The official Talos documentation calls it deprecated and advises against disabling the feature gate, because that also removes other important protections. Instead, it recommends the service registry, an external discovery service through which nodes exchange information about each other. Sidero Labs runs a public instance, and you can run your own only under a commercial license. That did not work for us: the customer requires that the cluster depend on no external services, let alone proprietary ones. So discovery did not work at all, and KubePrism had to make do with the single address from the machine config.

We replaced KubePrism with [extractedprism](https://github.com/lexfrei/extractedprism), a project by our colleague [lexfrei](https://github.com/lexfrei), inspired by KubePrism in Talos. Unlike KubePrism, extractedprism accepts a static list of endpoints, so it does not depend on discovery. We deployed it as a static pod (a pod that kubelet starts from a file on the node, without the API server) on every node and listed all the API servers in it. We immediately hit the next problem: like KubePrism, extractedprism picked the upstream with the lowest TCP connect time. A local API server without quorum accepts TCP connections perfectly well, and faster than any remote one. The load balancer was faithfully choosing the fastest backend that did not work.

First we switched to random selection, but that softened the problem rather than solving it. The fix was to check `/readyz` instead of TCP. This API server endpoint reports whether the server is ready to serve requests, including whether it has a working connection to etcd. We added the check to extractedprism itself (lexfrei/extractedprism#199 and #200). Anonymous access to `/readyz` is disabled in our clusters, so the load balancer uses kubelet's client certificate. The probe runs every 5 seconds with a 3-second timeout, and by our calculation kubelet moves off an unready API server in about 15 seconds. We tested it on staging with four partition scenarios, and the workers on the cut-off side stayed Ready.

### The kubernetes Service and its endpoints

The `10.96.0.1` story is more interesting. It looks as if setting `PreferClose` on the Service should be enough to send pods to the API server in their own zone. We did exactly that. The API server does not revert the field, but the field has no effect either. Kubernetes keeps the list of addresses behind a Service in EndpointSlice objects, and Cilium uses them to decide where to send traffic. For this Service, kube-apiserver writes the EndpointSlice itself. Its lease endpoint reconciler rewrites the slice every few seconds and writes it without topology, that is, without the hint saying which zone each address belongs to. Any topology we added by hand was gone within 2–4 seconds.

So we took this job away from the API server. The `--endpoint-reconciler-type=none` flag is now set on every API server, not only on the witness, and none of them writes anything to the `kubernetes` Service anymore. Instead, a small DaemonSet called `apiserver-endpoints` runs on each control-plane node. Every 5 seconds it checks `/readyz` of its own API server and publishes a separate EndpointSlice `kubernetes-<node>` for it, with the topology of its zone.

The publisher checks only its own API server, over localhost. If it checked its neighbors over the network, it could not tell during a partition whether an API server was broken or merely unreachable, and a mistake in an EndpointSlice hits the whole cluster at once. The DaemonSet itself reaches the API through the local load balancer on `localhost:7445`, not through the `kubernetes` Service that it is filling.

![On each control-plane node, the apiserver-endpoints pod checks its own API server and publishes an EndpointSlice with its zone](apiserver-endpoints.png)

Then two more details surfaced, and both show that in a distributed system "ready" almost never means ready.

#### The orphaned zone

When the side without quorum loses its API server, its zone no longer has any topology, and Cilium starts spreading that zone's pods across all ready backends, including the unreachable site. On staging this lost about half of the probes to `10.96.0.1` and caused about ten pod restarts per run. So now the witness takes over an orphaned zone.

The first version of this fallback did not help in practice. We found the reason in the Cilium 1.19 code (`DefaultSelectBackends`): topology is respected only while every backend has it, unready ones included. A single unready endpoint without topology switched off zone filtering for the whole Service. Now an unready endpoint keeps the topology of its zone, and the witness takes over the zone from the first round. By our calculation, the remaining window is one publishing interval (5 seconds) plus the time Cilium needs to pick up the change.

We did not send a PR to Cilium and worked around the problem on our side, in `apiserver-endpoints`. Upstream has since fixed this code on its own: in cilium/cilium#47054, unready backends no longer take part in topology-based selection. The fix landed in the 1.20 branch and is not in 1.19.

#### Talos was reading that slice

Disabling the reconciler affected something we had not thought about. Talos takes the addresses of trustd (its service that issues certificates to nodes) from the EndpointSlice with the exact name `kubernetes`. Nobody updated a slice with that name anymore, so the apid certificates on the production workers stopped being renewed, and `talosctl`, which reaches nodes through apid, could no longer get to them. On staging everything kept working by pure luck: Talos keeps the last known addresses in memory until a reboot. Now the publishers also write a `kubernetes` slice with all the addresses, hidden from the datapath: kube-proxy ignores it because it has no `kubernetes.io/service-name` label, and Cilium skips it because it carries the `service.kubernetes.io/service-proxy-name` label.

### How the API server reaches etcd

One more small thing cost us several iterations. The standard practice is to give the API server several etcd endpoints, or one DNS name that resolves to several addresses. A headless Service works that way: it has no address of its own, and its DNS name resolves to the addresses of all its pods, so the API server gets all etcd members and picks an available one itself.

What can go wrong? The API server knows nothing about topology. An etcd member on the neighboring site looks the same to it as a member in its own zone, and during a partition it may well hold on to a leaderless member on the other side. So we pointed the API servers at a regular Service with `PreferClose`, and after that everything started working.

## etcd

By this point the network worked and clients could find the API, but the test still failed. While digging into why, we discovered something we did not expect: etcd, the foundation of all of Kubernetes, cannot recover from a partial network partition on its own. This is not a bug. It follows directly from how Raft works.

### Why etcd does not heal itself

First, a short reminder about Raft, the protocol etcd uses. All writes go through one member, the leader. The leader sends them to the other members, the followers, and considers a write committed once a majority has stored it. A follower that does not hear from the leader for a while starts an election.

Now take three etcd members on three sites: A, B and the witness C. The link between A and B breaks, C can see both, and the leader is in A.

![The link between sites A and B is cut, and the witness can see both](partial-partition.png)

The leader in A keeps quorum with C and keeps accepting writes. The member in B loses the leader and tries to start an election, but C refuses to vote for it, because C can still hear a live leader. PreVote and CheckQuorum are responsible for this: they protect Raft from needless elections, so a member that cannot hear the leader cannot overthrow a leader the rest of the quorum can hear. That is by design. As a result, though, the member in B stays without a leader for as long as the partition lasts, and every client connected to it gets errors. Meanwhile, from the point of view of Kubernetes, the API server on top of it is perfectly healthy.

![PreVote: the witness refuses to vote for the member in B while it can hear the leader in A](prevote.png)

When several etcd clusters run on the same sites, the picture gets even messier: each cluster stays wherever its leader happened to be. Some clusters keep working from side B and some do not, and the outcome depends on luck.

One command fixes it: `etcdctl move-leader` to the member in C, which can see everyone.

Upstream has no ready-made mechanism for this. Leader priority was proposed and closed as stale ([etcd-io/etcd#10201](https://github.com/etcd-io/etcd/issues/10201)), and the raft library has `ForgetLeader` ([etcd-io/raft#78](https://github.com/etcd-io/raft/pull/78)), but etcd does not use it and does not expose it.

### threek

We looked at memberlist first, the library MetalLB uses, among others. It did not fit. memberlist implements SWIM: if one node cannot reach another directly, it asks a third node to check on its behalf. For memberlist this protects against false alarms, but for us it is exactly the situation we need to catch, because memberlist deliberately hides a partial partition. So we did something simpler: each member checks the others itself and reports whom it can see, and the leadership moves to wherever everyone is visible. The rule fits in one sentence:

> If the leader cannot see some member, and another member can see everyone, the leader hands leadership to that member.

Kirill implemented this in the threek project. It works like this:

- An agent, `threek-agent`, runs next to each etcd member. etcd itself, its image and its arguments stay unchanged.
- Every second, each agent checks its peers with the same request etcd uses to check them: `GET /raft/probing` on the peer port with the peer certificate. It needs no new firewall rules, and etcd logs nothing extra. A bare TCP connect would not do here, because etcd logs every connection closed before the TLS handshake.
- The agent publishes what it sees as a small record in etcd itself, under the `/threek/members/` prefix, with a 10-second lease: if the agent stops renewing it, the record disappears. The agent rewrites the record only when the picture changes, so a stable cluster gets no extra writes. kube-apiserver does not see these keys, because it reads only `/registry`.
- Only the current leader makes decisions, and only through the standard `MoveLeader` call. etcd accepts this call only on the real leader, so two agents that both believe they are the leader cannot both move the leadership. There is no consensus between agents, no fork of etcd and no new ports.
- If nobody can see everyone (a whole site is down, or the network has fallen apart completely), threek does nothing, and Raft behaves as usual.

![threek: the leader in A cannot see B and hands leadership to the witness through MoveLeader](threek.png)

To keep a flapping link from bouncing the leader back and forth, threek uses hysteresis. A link counts as down after three failed probes in a row and as up after ten successful ones. A move happens only if the link has been down for more than 15 seconds, and an agent that has just received leadership keeps it for two minutes before passing it on. Optionally, you can set a preferred leader, and the leadership returns to it after the link recovers.

With the default settings, the leader moves about 20 seconds after a partition starts; the end-to-end test in the repository measures this time.

We found one more curious thing on the way. Originally we wanted to skip probing peers and read the etcd metric `etcd_network_active_peers` instead. It turned out that this metric does not notice a peer that has stopped responding. The read timeout for peer streams is set on a dialer, which `net/http` ignores, so the stream to such a peer stays "active" until TCP gives up, and that takes minutes. Kirill sent a fix upstream ([etcd-io/etcd#22639](https://github.com/etcd-io/etcd/pull/22639)), but released versions still have the bug, so threek measures reachability itself.

### Wrapper or sidecar

The first version of threek was an image in which the `etcd` binary was replaced by a wrapper that started the real etcd and the agent next to it. The reasoning was simple: in both Talos and etcd-operator it is easier to swap an image than to add one more container. Later we reconsidered in favor of a separate controller, and we dropped the wrapper within a day. There were several reasons:

- in Talos, an explicitly set etcd image disables its standard upgrades, and etcd security fixes become tied to threek releases;
- any change to the settings restarts etcd;
- the wrapper has to reproduce etcd's flag parsing, signal handling and exit codes exactly.

Now the agent can run in two ways. With etcd-operator it is a native sidecar, a helper container that Kubernetes starts before the main one and stops after it. It is injected into the member pods by a MutatingAdmissionPolicy, a built-in Kubernetes mechanism that modifies objects on creation according to a declarative rule, without a separate webhook. A label on the cluster turns it on, so the operator itself needs no changes. On Talos the agent is a static pod on each control-plane node that connects to etcd with the client certificate Talos issues for kube-apiserver. Talos will not issue a separate certificate for the agent, and passing one through the machine config would hand the key to everyone with the `os:reader` role, which grants read-only access to the Talos API.

### Results on a live cluster

We ran the partition tests on the production cluster before it carried any real traffic. In the first run the agent was installed on only some of the etcd clusters, which gave us a direct comparison. The etcd clusters without the agent behaved exactly as described above: the member on the cut-off side stayed without a leader for the whole partition, its API server was not ready, and the node went NotReady. With threek, the leadership moved to the witness after 17 seconds, the handover itself took about 100 ms, all three members stayed in quorum, and all three API servers stayed ready.

We also tested asymmetric partitions, where traffic is cut in only one direction, and stateful filtering like a real firewall, which cuts only new connections and keeps established ones alive. threek handles these cases too: if connections from the leader disappear, it moves the leadership to the witness, and if the leader keeps its links, the leadership stays where it is.

## What if there are only two sites

People often ask us whether they can run on just two sites. We usually require at least one witness node on a third one. But I kept thinking about how to manage with two. A full third member takes part in every write and has to sit as close as the other two, and there may be no suitable third site nearby.

Back at the end of August I started a [thread on Reddit](https://www.reddit.com/r/kubernetes/comments/1vzokft/etcd_with_2_dcs_a_lightweight_arbiter/): how hard would it be to teach etcd to run on two data centers with a lightweight external arbiter that stores no data and only takes part in elections? The arbiter could be an S3 bucket or anything else. The working name, twok, came up in the same thread.

In the comments, people pointed me to how Red Hat does it. Red Hat has two approaches. [Two-Node with Arbiter](https://docs.okd.io/4.22/installing/installing_two_node_cluster/about-two-node-arbiter-installation.html) is essentially an ordinary three-member etcd in which the third node does not run the rest of the control plane or any workload but still stores a full copy of the data. [Two-Node OpenShift with Fencing](https://www.redhat.com/en/blog/two-node-openshift-fencing-improves-reliability-edge) is more interesting: it has two real etcd members and Pacemaker. When the link is lost, the nodes try to fence each other, that is, force the neighbor to power off through its BMC (the server's management controller). The survivor restarts etcd with `--force-new-cluster`, and the fenced node later comes back with an empty data directory as a learner, a non-voting member that only catches up on data. A static fencing delay based on the node name decides who survives (10 seconds and 1 second in the cluster-etcd-operator code), and the record of who survived lives in the CIB, the Pacemaker configuration database, which splits along with the nodes. For that reason a cold start or a reboot of the survivor needs a human. Besides, we run Talos, which has no Pacemaker.

The idea sat there for a long time, and I never got around to it. But threek turned out so neat (a small agent next to etcd that works only through its public APIs and touches neither the image nor the flags) that I decided to try building twok in the same form.

twok takes the mechanism from Red Hat but changes three things in it: an arbiter replaces fencing, compare-and-swap replaces the delay, and a generation number, stored in the arbiter and in the cluster's own log, replaces the memory in the CIB.

### How twok works

An agent runs next to each of the two etcd members and does nothing while the cluster has a leader. In a two-member cluster, the leader steps down as soon as it loses its follower, so the loss of a node, a link or a whole site looks the same to the agents: there is no leader.

If there has been no leader for longer than `claim-after` (20 seconds), each agent tries to increment the generation in the arbiter by one and record itself as the survivor, using compare-and-swap. A compare-and-swap is a write that succeeds only if the value has not changed since it was read. Exactly one agent can win, and the former leader gets a 5-second head start. The arbiter is a single record of a few hundred bytes in any system with an atomic compare-and-swap:

- an S3 bucket (a conditional `PUT` on the ETag);
- another etcd (a transaction on ModRevision);
- a ConfigMap in Kubernetes (resourceVersion);
- any HTTP service that supports `PUT` with `If-Match`.

At startup, each backend checks on a test key that the store honors the condition, because some S3-compatible stores accept these headers and ignore them. The arbiter is not on the write path, so latency to it does not matter.

The winner stops its etcd, appends the removal of the other member to its WAL (the log where etcd saves every write before applying it), and lets etcd start again with the same flags. etcd replays the log and within 1–2 seconds leads a single-member cluster. The loser cannot commit anything anyway, by Raft's own rules: a voting member without its partner commits nothing, whether or not it knows about the arbiter. When the link comes back, the loser learns that it has been removed. Its agent adds it back as a learner under a new ID and rewrites the member ID in its WAL, and the member catches up with the survivor from where it stopped.

![twok: both agents try a compare-and-swap in the arbiter, and one of them wins](twok.png)

A member can claim only the generation stored in its own data. This means a member with stale data can never become the survivor; it can only rejoin.

If you know DRBD, the mechanism will look familiar: DRBD's [generation identifiers](https://linbit.com/drbd-user-guide/drbd-guide-9_0-en/) play a similar role. A node that becomes primary without a connection to its peer starts a new generation of data, and on reconnect these identifiers show whose data is newer and who has to catch up. The difference is that DRBD detects split brain after the fact, when both nodes have already started a new generation, while twok hands out the new generation through a compare-and-swap in the arbiter, and only one node can get it.

### Why not --force-new-cluster

To me, this is the most interesting part of the research. `--force-new-cluster` discards WAL entries above the member's commit index, that is, everything the member does not yet know was confirmed by a majority. A follower learns the commit index from the leader's next message, so at the moment of a partition it may hold a write that was already acknowledged to the client but that the follower does not yet know is committed.

We checked this on real etcd 3.5.34 and 3.6.15: a pair of members, a client writing through the leader, and the follower killed with `SIGKILL` right after a write was acknowledged. In every run, the follower's persisted commit index lagged behind its log. `--force-new-cluster` on a copy of the same data lost between 1 and 4 acknowledged writes in every run, both with an immediate kill and with concurrent writes. The WAL edit that twok makes lost none.

twok appends the removals in the next term, with a commit at the end of the log, and truncates nothing. When we appended the removals in the current term, the way `--force-new-cluster` does, the returning member crashed with `panic: failed to update; member unknown` on both versions. Demoting the loser to a learner instead of removing it did not work either: Raft would accept such an entry, but etcd's membership layer panics on it.

### What the tests showed

All the numbers, with commands and raw logs, are in [docs/testing.md](https://github.com/aenix-io/twok/blob/main/docs/testing.md). Here are the main results.

The loser rejoins with its log intact in every mode we tried: incrementally, through a snapshot after 5,300 writes, and with a diverging tail, which is overwritten in that case. In integration tests with two agents and real etcd behind a TCP proxy, the first write on the survivor went through 29–31 seconds after the partition began, the pair recovered 5–10 seconds after the link came back, and every acknowledged write was still there.

On a Kubernetes test stand with network partitions, the first series of nine runs covered every type of arbiter. The last leader won every time, the first write went through after 29–30 seconds, the loser was voting again 7–13 seconds after the link recovered, and out of 428–476 acknowledged writes per run, none were lost. If the arbiter is unreachable at the moment of the partition, nobody writes until the arbiter or the link comes back. We chose this deliberately: here safety matters more than availability.

A one-way partition found a real bug. The loser learned about its removal before its `claim-after` expired, its etcd went into a crash loop, and the agent, with nobody to ask, never read the arbiter and never brought the member back into the cluster. Safety did not suffer: the loser accepted no writes. We fixed the bug and checked the scenario again.

The baseline without twok is interesting on its own: on plain etcd, after the link came back, the pair took about 48 seconds to elect a leader. This looks like TCP retransmission backoff on the peer streams that stayed open during the partition, but for now that is only a hypothesis.

### What twok cannot do yet

twok is a research project for now, and you should not run it in production.

A double failure, where the survivor dies before the loser comes back, needs a human: `twok arbiter claim --accept-data-loss`. Until it rejoins, the loser keeps serving serializable reads (reads from its local copy without asking the leader) from stale data, because twok fences writes, not reads and not the node. And, as with threek, clients must not stay on the loser: list both members, or route clients by site.

## Kubernetes only knows about the failures it expects

Kubernetes is a good foundation for a fault-tolerant platform, but only for the failures it knows about. A partial network failure, where everything is alive but not everything can see everything else, does not fit its model. We had to teach every level (load balancing, access to the API, etcd) to tell "Ready" apart from "works".

If you are building something similar, we would be glad to hear your feedback and to get your issues and pull requests in [threek](https://github.com/aenix-io/threek), [twok](https://github.com/aenix-io/twok), [extractedprism](https://github.com/lexfrei/extractedprism) and [etcd-operator](https://github.com/cozystack/etcd-operator).
