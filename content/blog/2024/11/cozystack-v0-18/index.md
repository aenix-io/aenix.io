---
title: "Cozystack v0.18: Public API Server, Metrics and Logs from Tenant Clusters"
seo_title: "Cozystack v0.18: public API server and tenant logs"
description: "Cozystack v0.18 adds its own Kubernetes API server for granular user access, metrics and log collection from tenant clusters, and Talos Linux v1.8.2."
date: "2024-11-07"
author: "Timur Tukaev"
type: "announcement"
topics: ["Kubernetes", "Cozystack", "Talos", "Multi-tenancy", "Observability"]
language: "en"
cover_image: "/img/blog/medium/cozystack-v0-18/cover.jpg"
source_url: "https://medium.com/@tym83/cozystack-v0-18-d724cd6d2fa1"
companion_landing: "/products/cozystack-enterprise-support/"
companion_label: "Need SLA-backed support for Cozystack? See enterprise support →"
primary_topic: "platform-operations"
blog_topics: ["platform-operations"]
cover_title: "Cozystack v0.18: Public API Server and Tenant Logs"
# The cover_image is a screenshot/diagram/scan, kept in the body; until the
# cover is redrawn the card shows the generated Figma-template cover.jpg.
cover_placeholder: true
# dateModified as before the 2026 redesign (front-matter-only edits on
# 2026-12-03 are not content changes).
lastmod: "2026-10-09T11:45:28+05:00"
---



## Public API for Cozystack

This is the biggest and most anticipated update for us. Cozystack now includes its own Kubernetes API server, which automatically translates all requests to custom resources into HelmReleases.

This means that platform administrators can now provide users with granular access to specific resources (Kuberneteses, VirtualMachines, Postgresses, etc.). Additionally, the API server can be easily extended with additional components by simply listing them in a ConfigMap — no recompilation required.

However, note that the dashboard still interacts with HelmReleases directly, so it’s not recommended to give end-users access to it just yet.

A demo of the API server and a guide on how to work with it can be found in the recording of the latest Cozystack community meeting (use the timestamps in the video description as a guide): [Watch on YouTube](https://www.youtube.com/watch?v=yn1ryGRtTGE).

![Cozystack v0.18 public API server](/img/blog/medium/cozystack-v0-18/cover.jpg)

## Configuring Metrics and Logs Collection from Tenant Clusters

In the Kubernetes configuration for tenant clusters, there’s now an option to enable the monitoring agents addon. When enabled, all metrics and logs are automatically redirected to the monitoring system deployed within the user’s tenant space.

## Other Changes

- Database operators have been made optional components in the distro-full and distro-hosted editions.
- Talos Linux has been updated to version v1.8.2.
- Fixed the webhook in Alerta for managing alerts via Telegram.
- Removed redundant alerts.
- Added basic e2e tests to verify the deployment of each application.

For more details, check out the project on [GitHub](https://github.com/aenix-io/cozystack/releases/tag/v0.18.0).

Feel free to join our community spaces:
- [Telegram](https://t.me/cozystack)
- [Slack](https://kubernetes.slack.com/archives/C06L3CPRVN1)
- [Community Meeting Calendar](https://calendar.google.com/calendar?cid=ZTQzZDIxZTVjOWI0NWE5NWYyOGM1ZDY0OWMyY2IxZTFmNDMzZTJlNjUzYjU2ZGJiZGE3NGNhMzA2ZjBkMGY2OEBncm91cC5jYWxlbmRhci5nb29nbGUuY29t)

By [Timur Tukaev](https://medium.com/@tym83) on [November 7, 2024](https://medium.com/p/d724cd6d2fa1).

[Canonical link](https://medium.com/@tym83/cozystack-v0-18-d724cd6d2fa1)

Exported from [Medium](https://medium.com) on May 11, 2026.
