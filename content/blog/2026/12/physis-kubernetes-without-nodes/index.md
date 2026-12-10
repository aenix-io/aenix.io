---
title: "physis: a Kubernetes without nodes that decides for itself which physics to compute on, where and when. Infrastructure of tomorrow, part 2"
seo_title: "physis: a Kubernetes without nodes that picks the physics"
description: "physis schedules outcomes instead of pods: it picks the physics, place and start time by energy, carbon and price, and signs a receipt for every result."
date: "2026-12-10"
cover_image: "/img/blog/covers/physis-kubernetes-without-nodes.jpg"
images: ["/img/blog/covers/physis-kubernetes-without-nodes.jpg"]
author: "Timur Tukaev"
type: "article"
topics: ["Kubernetes", "Open Source", "Distributed Systems", "Platform Engineering"]
language: "en"
related_posts: ["/blog/2026/11/infrastructure-of-tomorrow-kubernetes-without-nodes/", "/blog/2026/12/kep-4080-kubernetes-without-containers/", "/blog/2026/10/kubernetes-as-the-linux-kernel/"]
---

Three weeks ago I published a [long article](https://aenix.io/blog/2026/11/infrastructure-of-tomorrow-kubernetes-without-nodes/) about what infrastructure becomes once energy is the main constraint and computing splits across dozens of different physics, from ordinary processors to Ising machines, photonic chips and living neurons in a dish. It ran long because most of it explained why all of this will happen at all, and the prototype we used to test the ideas only showed up near the end. That prototype is called physis, and the comments and private messages made it clear that many readers care more about it than about the ten forces that will shape the computing of the future. So this time I'll skip the backstory and talk about physis itself: what it is, what it can do, how it's built and how to run it yourself.

In short, physis is a scheduling and execution layer on top of the ordinary Kubernetes API, with no nodes and no pods. Instead, it has problems, described by the outcome you want, and substrates, meaning any hardware that can deliver that outcome. The code, data and records of every run live in the open repository [kuberoot-dev/physis](https://github.com/kuberoot-dev/physis) under the Apache 2.0 license.

## How a problem in physis differs from a pod

When you run something on Kubernetes, you describe the resources it needs. You write that the container needs two CPUs and four gigabytes of memory, name the image, and the scheduler finds a node where it all fits. Kubernetes doesn't know, and can't know, which algorithm runs inside the container, how much electricity it will use, or how dirty the country's grid will be in the hour it starts, because the programmer has already made all of those decisions and baked them into the image.

In physis you describe the outcome, not the resources. Say we need to cut graph G11 from the standard Gset collection so that the cut is at least 97% as good as the best known one, with 90% confidence, within ten minutes, with as little CO2 as possible, and without the data leaving four European countries. For physis, that problem looks like this:

```yaml
apiVersion: physis.kuberoot.dev/v1alpha1
kind: Problem
metadata: {name: cut-g11}
spec:
  class: maxcut
  instance: {gset: G11}
  quality: 0.97
  confidence: 0.9
  deadlineSeconds: 600
  policy: min-carbon
  zones: [DE, FR, PL, GB]
```

There are no CPUs, no image and no node in this description, and that's the point. Given a problem like this, the physis scheduler goes through every way it knows to get the cut. It can search for the cut exhaustively or with local search on a CPU, with simulated annealing on a CPU or on a dedicated digital Ising machine, with the same annealing on superconducting and reversible logic, by sampling on probabilistic bits, through the physical dynamics of an optical Ising machine, or with the QAOA quantum algorithm. For each method and each substrate, the scheduler estimates time, energy, carbon and money, and it computes carbon from the grid forecast for the country where the substrate sits, for the hour the work will run. It then picks the best option under the requested policy and writes the plan into the problem's status along with the alternatives, so you can see what it turned down and why.

![The G11 MaxCut problem goes from creation to Succeeded; the plan shows the chosen physics, zone, start time, energy and carbon, next to the Pareto front of rejected options](ov-problem.gif)

If the problem allows waiting, the scheduler also considers a delayed start, in 15-minute steps up to the deadline. Flexible work then moves to the night or to the sunny noon of the next day, when the grid is cleaner, while urgent work runs right away.

The main difference between physis and today's schedulers is that the system, not the programmer, chooses the model of computation. Handwritten digit classification shows this well. If 95% accuracy is enough, physis sends it to hyperdimensional computing; if you need 99%, to integer multiplication inside the memory itself; and if you need full accuracy, to an ordinary CPU or GPU. The energy of these three options differs by more than ten orders of magnitude, and nobody is going to choose between them by hand for every task.

![The same classification problem with targets of 0.95, 0.99 and 1.0 goes to three different physics](ov-quality.gif)

## The objects physis is made of

All physis objects are ordinary CRD resources on top of the standard Kubernetes API server. That means kubectl, RBAC and GitOps work with them out of the box, and we didn't have to write our own API server, as we would have if we'd built the system from scratch. At the same time, these objects never mention nodes. The physis code makes no calls to Node objects, and the roles it gets in the cluster grant no access to nodes or pods; a separate test checks this.

physis has seven objects, and each one covers its own part of the picture.

1. **Substrate** describes the substrate the computation runs on. It records the physics the substrate computes with, a model of its speed, power draw and accuracy, its zone, its operator and the jurisdiction the operator works under, a signing key, and signs that the agent serving the substrate is alive. Every model parameter states where it came from: a measurement, a published figure with a link to the source, or an explicit assumption.
2. **Problem** describes a problem by its outcome, as in the example above. In its status, the scheduler records the chosen plan, the alternatives and the reasons it dropped the other options.
3. **Receipt** holds a signed receipt for completed work. Each substrate's receipts form a chain, so no one can change or delete one of them without it showing.
4. **Mandate** describes an assignment that a person signs with their key. A mandate states which namespace work may run in, what daily budget is available in joules, euros and grams of CO2, which zones computation is allowed in, when the mandate expires and how independently agents may act.
5. **Link** describes a connection between zones: its latency, its bandwidth, the energy to move one byte, the jurisdictions the path crosses, and a schedule if the link isn't always available.
6. **Message** is a letter in a mailbox that substrates use to talk when they can't reach each other directly.
7. **Attestation** holds signed measurements used to verify where a substrate really is.

![A stand without nodes: empty lists of nodes and pods, and twenty substrates of different physics](ov-substrates.gif)

## The programs that work with these objects

physis has more programs than objects, but each does one job, and together they add up to a fairly simple picture.

1. **physis-scheduler** is the scheduler for the whole system. It watches for new problems, checks mandates and signatures, goes through the options across live substrates and fresh grid forecasts, and writes the plan. It doesn't run or bind anything itself, so you can restart it at any time without losing work.
2. **physis-agent** serves a substrate, one agent per substrate. It publishes its substrate's model, regularly reports that it's alive, claims the work planned for it, moves input data when needed, computes and signs a receipt. In physis the agent replaces the kubelet, except that it's tied to a device rather than a machine.
3. **physis-device** is the device core, split out of the agent into a separate program. It holds the computation and the signing key, and it talks to the agent in lines of JSON over standard input and output. The core builds for WebAssembly and runs in a sandbox, and the same protocol works for a microcontroller on a serial port.
4. **physis-ca** is a certificate authority. It issues SPIFFE certificates to physis identities, so that existing service meshes such as Istio and Linkerd can talk to physis.
5. **physis-netd** and **physis-cni**, a node service and a network plugin, together replace kube-proxy and the usual CNI and build the pod network around identities rather than IP addresses.
6. **physis-dra-bridge** is a bridge from DRA, the mechanism Kubernetes uses today to describe specialized hardware. The bridge turns every device described through DRA into a physis substrate.
7. **physis-mcp** is a Model Context Protocol server through which an AI agent finds the physis tools and calls them without knowing anything about CRDs or kubeconfig.
8. **physis-submit** is a tool that signs problems with the requester's key and verifies receipts without access to the cluster.
9. **physis-conformance** runs a suite of seventeen tests that check the behavior of any implementation of these objects, not just ours.
10. **physis-calibrate**, **physis-sim** and **physis-data** are for experiments. The first runs every algorithm on every physics and builds quality distributions, the second is a digital twin of the system on a quarter of real grid data, and the third downloads that data.

![How the objects connect: a mandate admits a problem, the scheduler picks a method from grid forecasts and links, the substrate's agent claims the work, and a signed receipt brings back the result and corrections to the models](objects.svg)

## How a problem moves through the system

In physis, a problem's path from creation to result is shorter and simpler than a pod's path in Kubernetes, even though more decisions get made along the way.

It all starts when a person or an agent creates a Problem object. If the problem came under a mandate, the scheduler first checks that the mandate is signed by a person registered in the system and hasn't expired, and if the problem itself is signed, that the signing key is authorized by that mandate. The scheduler then goes through the options, drops everything that breaks the deadline, the budget, the allowed zones, the jurisdictions or the mandate, picks the best option under the problem's policy and writes the plan. If the mandate requires a person's approval, the plan waits for that approval before it goes any further.

The substrate's agent sees a plan with its name in the problem's status, waits for the scheduled time and claims the work. It does this with an optimistic write to the problem's status that checks the object version, so when two agents compete for the same work, only the one whose write arrives first wins, and no separate lock is needed. If the problem needs data that lives on another substrate, the agent first moves it and checks it against its hash, and only then computes, signs a receipt and writes the result.

We thought separately about what happens when something breaks. If the connection to the API server drops in the middle of the work, the agent still finishes it, keeps the receipt in an on-disk queue and sends it as soon as the connection comes back. If the agent goes silent before it has claimed the work, the problem goes back to the shared pool and is scheduled again on another substrate.

![On a kuberoot cluster, a worker node loses its network in the middle of a stream of problems; the work it had claimed is finished and reported once the connection is back](ov-partition.gif)

## How the scheduler chooses

The physis scheduler searches a space with many dimensions: algorithm, effort (for example, the number of annealing steps), physics, the specific substrate, zone and start time. For each option, it first counts the elementary operations, which for annealing, the quantum algorithm and classification are known exactly before the run. The substrate model turns operations into time and energy, and on top of that come the corrections the scheduler has learned from the receipts of past runs, the site's power usage effectiveness and the energy it will take to move the data. The scheduler computes carbon from the grid's forecast intensity for the execution window, and money from that hour's price on the day-ahead electricity market. For Germany, France and Poland we compute intensity ourselves from the generation mix in Energy-Charts data, and for Great Britain we take the grid operator's official forecast.

The scheduler doesn't take quality on faith; it checks it with statistics. For each option, it uses the observed runs to estimate a lower bound on the probability of reaching the target (the so-called Wilson interval), and it doesn't offer an option it has no observations for at all. So physis doesn't promise what it hasn't checked, and when it refuses, it gives the reason as a machine-readable code such as `BudgetExceeded`, `DeadlineTooShort`, `QualityUnreachable` or `JurisdictionNotAllowed`.

![An impossible problem is rejected with reason codes and never runs](ov-refusal.gif)

A policy sets the goal of scheduling, and there are four: minimum carbon, energy, money or time. The scheduler records the chosen option together with the Pareto front, that is, the set of options where you can only win on one metric by losing on another. To see whether all this pays off, we tested it on a digital twin with real grid data from four countries for the third quarter of 2026. Compared with what ordinary Kubernetes does, which runs work on a CPU, in the zone of its data and right away, physis with an energy goal uses 90% less energy and emits 91% less CO2, and no problem has to wait for it. The same twin showed that minimum money is dangerous as the only goal. The electricity market has hours with negative prices, and in those hours a scheduler that saves money picks the most energy-hungry option and ends up using 35 times more energy than Kubernetes. So money is only worth optimizing within an energy and carbon budget.

![A flexible problem with a one-day deadline is scheduled for the hour with the cleanest grid](ov-deferred.gif)

Scheduling in physis is hierarchical, much like control in the power grids themselves. Every few minutes or hours, the global level picks a zone and a start time from grid forecasts. Within seconds, the site level picks a substrate inside its zone, because it knows that zone's queues. The third, local level lives in the agent itself. If the device's latest results show that the planned effort is no longer enough for the required quality, the agent raises the effort by one step on its own and signs in the receipt what it actually ran. The levels announce themselves through Lease objects, and if the global level disappears, a site keeps scheduling the work bound to its zone on its own.

![The global level and the DE and FR sites; the global level is stopped, and the DE site schedules its own work](ov-hierarchy.gif)

## Substrates and eighteen physics

Today physis can schedule work on eighteen physics of computation, and two of them are real. One is the ordinary CPU; the other is the GPU, played on the stand by the Apple M4 graphics processor, which the agent reaches through the MLX library and times on the device itself. We emulate the other sixteen physics, among them a digital Ising machine, superconducting and reversible logic, probabilistic bits, a coherent optical Ising machine, a quantum processor, analog in-memory computing, a photonic core, a neuromorphic chip, a living neuron culture, a systolic tensor array, in-DRAM computing, a dataflow processor, stochastic and hyperdimensional computing, and a coarse-grained reconfigurable array (CGRA). The algorithm the emulated physics would run executes on a CPU and counts its operations, and the device model converts them into the time and energy of the real machine using published data.

In a system like this, emulation is how the experiment is set up. It tests the mechanism, that is, whether the layer can describe different physics, choose between them and stay within the constraints, while the substrate model remains a starting hypothesis that the system reconciles with reality through receipts. We tested this in a separate experiment where five physics actually used 30 times more energy than their models said. The prediction error dropped from 32% over the first ten runs to 7.6% over the first hundred, and the total energy came out almost the same as in a run where the truth was known in advance. The same will happen when someone connects a real Ising machine or photonic chip to an agent.

Any device already described in the cluster through DRA can also become a substrate. The physis-dra-bridge reads ResourceSlice objects and turns every device it recognizes into a Substrate. DRA has no cost model, so a driver can add one through its own attributes, and anything the driver leaves out comes from the reference model for that physics and is marked as an assumption.

![A device from a ResourceSlice becomes a substrate, an agent takes it over, and a problem goes to it](ov-dra.gif)

## Receipts, mandates and signatures

If the system decides for itself where and on what to compute, people need a way to check what it did. So on first start, each agent creates an Ed25519 key and publishes its public half in its substrate's status. The agent attaches a receipt to every piece of completed work, and the receipt records everything needed to check it: who asked and under which mandate, the hash of the problem instance, the algorithm, the effort, the agent build and the random seed, the physics and whether it was emulated, the hash and quality of the result, the time, the energy, the grid intensity and the emissions. The receipt is signed and contains the hash of the same agent's previous receipt, so no one can change or delete it without it showing: a change breaks the signature, and a deletion breaks the next link in the chain. On top of that, the Receipt object itself is immutable at the API level.

![The receipt for a completed problem is verified outside the cluster, and a tampered copy is rejected](ov-receipt.gif)

A mandate solves the opposite problem: it limits what the system may do on a person's behalf. In it, the person signs a namespace, a daily budget, zones, an expiry and an autonomy level, which can require approval of every plan, approval of expensive plans only, or let agents act on their own within the budget. The mandate also lists the keys of the agents the person trusts to submit work in their name. A problem signed with such a key gets its own identity that leads back to the person through the mandate, and from a single receipt, without access to the system, you can tell which key asked for the result and who trusted that key.

## Agents as the main users

I'm convinced that in the coming years the main users of infrastructure won't be people but programs, agents, so we designed the physis API for them first. An agent differs from a person not only in calling the API a thousand times where a person would call it once. It retries requests, because a timeout tells it nothing about whether its work was accepted. And it doesn't read the answer; it picks the next step from it in code, so an answer only a person can understand is no answer at all.

That's why a physis problem has a `requestID` field, and resending with the same ID doesn't start the work a second time but returns a reference to the first attempt. Refusals come with stable codes, which an agent can use to decide whether to raise the budget, move the deadline or relax the quality requirement. And to keep its main user from flooding the scheduler with options to evaluate, physis limits the rate of new problems from a single namespace.

So that an agent doesn't have to deal with CRDs and kubeconfig, physis-mcp runs alongside, a Model Context Protocol server with five tools. Through them, an agent can look at substrates and their models, get a plan with alternatives without running anything, submit a problem, check its state and verify the chain of receipts. The server has no authority of its own, and mandates, budgets and the rate limit apply to it just as they do to any other client.

![Through MCP, an agent asks for a price without running anything, submits a problem with a request ID, gets the same problem on retry, and an impossible request is rejected with a code](ov-mcp.gif)

## A network where the address is a key

physis finds network participants by key, not by IP address. A substrate's address is `physis:` followed by the base32 of its public key, so the address proves itself, and on every connection both sides prove they own their keys. On that foundation we built content-addressed data transfer as a separate step of the plan, a mailbox in the API server for substrates that can't be reached, links that work on a schedule, a choice of transport among TCP, Multipath TCP, QUIC and Homa, verification of where a substrate really is from the latency of its answers, and a pod network without kube-proxy. The networking part grew so large that I moved it into a separate article.

## Where physis runs

You can install physis on any Kubernetes cluster. There's a Helm chart and a `hack/deploy.sh` script for that, and then the scheduler and agents run as ordinary pods. But physis is most interesting on kuberoot, our Kubernetes distribution with its own kernel and installer, which I wrote about in the [series "Kubernetes as the Linux kernel"](https://aenix.io/blog/2026/10/kubernetes-as-the-linux-kernel/). On kuberoot, physis installs as a single kubepkg package.

We also built two special distributions for kuberoot. The first does without containers entirely, and its node runs only OS services: kine instead of etcd for storage, the API server, the controller manager, the kuberoot node API, the physis scheduler and the substrate agents, with no kubelet and no containerd on the node. `kubectl get nodes` and `kubectl get pods -A` return nothing on such a cluster, because it has no Node objects and no pods, and the physis test suite still passes in full. The second distribution, physis-net, boots without a pod network of its own, and physis-netd takes over that role.

![A kuberoot node without containers: only OS services, empty lists of nodes and pods, twenty substrates and a solved problem](ov-containerless.gif)

The substrate's agent doesn't have to be a container, or even a Linux process. Computation and signing live in physis-device, which builds for WebAssembly and runs in a wasmtime sandbox with no network and no sockets, while the agent around it only talks to the API and never sees the key itself. The same protocol of JSON lines works for a microcontroller on a serial port, so a device with neither a network nor an operating system can become a substrate.

![The device core in a wasmtime sandbox creates a key, computes and signs, and the receipts are verified with the key from the sandbox](ov-wasi.gif)

## How we check that physis works

Kubernetes has its own conformance suite, which checks whether a cluster implements the API the same way the reference does. We cared about a different question, whether the system behaves the way its principles require, so we wrote our own suite of seventeen tests. It talks only to the API, judges the system by its behavior and so works for any implementation of these objects, not just physis. The tests check that work runs without Node objects, that budget, zones and jurisdictions are hard constraints, that an unreachable outcome is rejected and never runs, that every result has a signed receipt and a forgery is detected, that the work of a substrate that went silent goes back to the pool, that a substrate cut off from the API finishes its work, and that data doesn't travel over paths through forbidden jurisdictions.

physis passes all seventeen tests on five stands: an API server without a single node, a single-node kuberoot, kuberoot on two virtual machines, a four-node kuberoot cluster on servers and a kuberoot node without containers. To make sure the tests check something real, we ran them on the same API server with the same CRDs but without the scheduler and agents, which is roughly what ordinary Kubernetes gives you. The result was zero out of seventeen, and this control run also found a bug in one of the tests, which checked nothing when there were no substrates and counted as passed.

![A run of the test suite ending at 17 out of 17](ov-conformance.gif)

## How to run physis yourself

The fastest way is to bring up an API server without nodes on your own machine. All you need is Go and the etcd and kube-apiserver binaries; the script does the rest:

```bash
git clone https://github.com/kuberoot-dev/physis && cd physis
go run ./cmd/physis-data -from 2026-07-01 -to 2026-10-01 -out data/grid/2026q3
go run ./cmd/physis-calibrate -seeds 12 -out out/calibration
hack/run-local.sh up      # etcd, kube-apiserver, the scheduler and 14 agents
kubectl --kubeconfig out/stand/kubeconfig get substrates
go run ./cmd/physis-conformance -kubeconfig out/stand/kubeconfig
hack/run-local.sh down
```

To install physis on an existing cluster, run `hack/deploy.sh <kubeconfig> <image>`; on kuberoot, use the package from `deploy/kubepkg/physis`. Scenarios for a multi-node cluster, the containerless distribution and the physis-net network live in `hack/`, and a detailed description of every component is in `docs/`.

I'd love to hear your questions, criticism and pull requests. If you have access to unusual hardware, be it an Ising machine, a photonic accelerator or a neuromorphic chip, and you'd like to connect it to physis as a substrate, get in touch: that's the most interesting next step for the project.
