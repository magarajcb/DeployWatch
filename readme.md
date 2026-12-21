# DeployWatch
### Real-Time Service Monitoring, Incident Detection & Deployment Correlation

**DeployWatch** is a MERN-stack application designed to help development teams monitor service availability, automatically detect outages, track incidents, and identify deployments that may be associated with failures.

Instead of simply reporting that a service is down, DeployWatch aims to answer four important questions:

- **What failed?** — Identify the affected service and HTTP error.
- **When did it fail?** — Record the first observed failure and incident detection time.
- **What changed before the failure?** — Identify a potentially related deployment or commit.
- **When did it recover?** — Track recovery events and incident duration.

> **Important:** DeployWatch identifies temporal correlations between deployments and incidents. It does not prove that a deployment caused an outage.

## 1. Problem Statement

Modern applications depend on APIs and services that must remain available. However, small development teams may lack dedicated monitoring and incident management infrastructure.

When a service fails, developers often need to manually investigate:

- Whether the service is currently available.
- When the failure first occurred.
- What HTTP errors were returned.
- Whether a recent deployment preceded the failure.
- How long the service remained unavailable.

This process can delay incident detection and recovery.

**DeployWatch addresses this problem by combining service health monitoring, automatic incident detection, deployment tracking, and recovery timelines in a single application.**

## 2. Project Objectives

1. Monitor registered HTTP services automatically.
2. Detect repeated health-check failures.
3. Create incidents without manual intervention.
4. Record deployment metadata and commit information.
5. Correlate incidents with recent deployments.
6. Maintain incident timelines and recovery information.
7. Present monitoring data