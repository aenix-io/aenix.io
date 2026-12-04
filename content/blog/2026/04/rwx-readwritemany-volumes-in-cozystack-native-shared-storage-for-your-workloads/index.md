---
title: "RWX (ReadWriteMany) volumes in Cozystack — native shared storage for your workloads"
seo_title: "RWX volumes in Cozystack: native shared storage"
description: "Since Cozystack v1.0, ReadWriteMany (RWX) volumes work out of the box: several pods and VMs can mount the same volume at once, without external NFS."
date: "2026-04-07"
author: "Timur Tukaev"
type: "article"
topics: ["Platform Engineering", "CNCF", "Storage", "DevOps", "Kubernetes", "Cozystack"]
language: "en"
cover_image: "/img/blog/medium/rwx-readwritemany-volumes-in-cozystack-native-shared-storage-for-your-workloads/cover.jpg"
hide_body_cover: true
source_url: "https://blog.aenix.io/rwx-readwritemany-volumes-in-cozystack-native-shared-storage-for-your-workloads-485de0775faa"
quiz:
  title: "Test yourself: RWX volumes in Cozystack"
  questions:
    - q: "Starting from which Cozystack version are RWX (ReadWriteMany) volumes supported out of the box?"
      options:
        - { text: "v1.0", correct: true }
        - { text: "v0.20", correct: false }
        - { text: "v2.0", correct: false }
      explanation: "Starting with Cozystack v1.0, you can use ReadWriteMany (RWX) persistent volumes out of the box. Multiple pods and VMs can mount the same volume simultaneously."
    - q: "What technology stack powers RWX under the hood?"
      options:
        - { text: "One shared NFSv4 server per cluster, run on a control-plane node and exported to every tenant namespace", correct: false }
        - { text: "iSCSI exports with multipath over a shared LVM pool, with volumes fenced per tenant at the target", correct: false }
        - { text: "One NFS server provisioned per RWX PVC on replicated block storage, isolated by CiliumNetworkPolicy", correct: true }
      explanation: "The kubevirt-csi-driver provisions a dedicated NFS server for each RWX PVC, backed by DRBD-replicated (LINSTOR) block storage. CiliumNetworkPolicy handles traffic isolation between tenants."
    - q: "How does a tenant request an RWX volume?"
      options:
        - { text: "Create a standard PVC with ReadWriteMany and storageClassName nfs", correct: true }
        - { text: "File a platform-team ticket so an operator can provision the share", correct: false }
        - { text: "Use a proprietary admin-only CRD shipped with the operator", correct: false }
      explanation: "Tenants create a standard PVC with accessModes: [ReadWriteMany] and storageClassName: nfs. No external NFS infrastructure needed — everything runs inside Cozystack."
    - q: "Which use case is NOT named as unlocked by RWX?"
      options:
        - { text: "Multi-replica deployments sharing persistent state", correct: false }
        - { text: "GPU live migration between physical hosts", correct: true }
        - { text: "Shared data across multiple VMs in tenant K8s clusters", correct: false }
        - { text: "Volume snapshots, expansion, and cloning per volume", correct: false }
      explanation: "RWX unlocks: multi-replica deployments sharing persistent state; shared data across multiple VMs in tenant K8s clusters; volume snapshots, expansion, and cloning per volume; no external NFS infrastructure needed. GPU live migration is an unrelated industry-wide limitation."
    - q: "How does the article describe what Cozystack is, in this announcement?"
      options:
        - { text: "A licensed commercial-only orchestration product", correct: false }
        - { text: "A managed AWS frontend with hosted control plane", correct: false }
        - { text: "A free and open-source PaaS framework for building clouds", correct: true }
      explanation: "The boilerplate: Cozystack is a free and open-source PaaS platform and framework for building clouds. Runs full-featured cloud on bare metal with managed Kubernetes, VMs, databases, and storage — powered by proven CNCF technologies (Talos, KubeVirt, Flux CD, LINSTOR)."
primary_topic: "networking-storage"
blog_topics: ["networking-storage"]
cover_title: "RWX (ReadWriteMany) volumes in Cozystack"
# dateModified as before the 2026 redesign (front-matter-only edits on
# 2026-12-03 are not content changes).
lastmod: "2026-10-08T10:49:50+05:00"
---

Starting with Cozystack v1.0, you can use ReadWriteMany (RWX) persistent volumes out of the box. This means multiple pods and VMs can mount the same volume simultaneously — a capability essential for shared filesystems, multi-replica applications, and cross-VM data sharing.

![ReadWriteMany volumes in Cozystack](/img/blog/medium/rwx-readwritemany-volumes-in-cozystack-native-shared-storage-for-your-workloads/cover.jpg)

Under the hood, the kubevirt-csi-driver provisions a dedicated NFS server for each RWX PVC, backed by DRBD-replicated (LINSTOR) block storage, with CiliumNetworkPolicy handling traffic isolation. For tenants, it’s as simple as creating a standard PVC with accessModes: [ReadWriteMany] and storageClassName: nfs.

*Update (September 2026, Cozystack v1.6):* on the management cluster, RWX volumes must sit on a DRBD-backed LINSTOR StorageClass — linstor-csi rejects RWX on non-DRBD classes. Mounting an existing external NFS export instead is handled by the optional `cozystack.nfs-driver` package (csi-driver-nfs). See the current [storage documentation](https://cozystack.io/docs/v1.6/storage/).

What this unlocks:
→ Multi-replica deployments sharing persistent state
→ Shared data across multiple VMs in tenant Kubernetes clusters
→ Volume snapshots, expansion, and cloning — all supported per volume
→ No external NFS infrastructure needed — everything runs inside Cozystack

What is Cozystack? Cozystack is a free and open-source PaaS platform and framework for building clouds. It enables you to run a full-featured cloud platform on bare metal with managed Kubernetes, VMs, databases, and storage — all powered by proven CNCF technologies like Talos Linux, KubeVirt, Flux CD, and LINSTOR.

Documentation: [https://cozystack.io/docs/v1.6/storage/nfs/](https://cozystack.io/docs/v1.6/storage/nfs/)
Feature PR: [https://github.com/cozystack/cozystack/pull/2042](https://github.com/cozystack/cozystack/pull/2042)

— -
Website: [https://cozystack.io](https://cozystack.io)
GitHub: [https://github.com/cozystack/cozystack](https://github.com/cozystack/cozystack)

---

[RWX (ReadWriteMany) volumes in Cozystack — native shared storage for your workloads](https://blog.aenix.io/rwx-readwritemany-volumes-in-cozystack-native-shared-storage-for-your-workloads-485de0775faa) was originally published in [Ænix](https://blog.aenix.io) on Medium, where people are continuing the conversation by highlighting and responding to this story.
