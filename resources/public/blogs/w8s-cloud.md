Most companies we work with don't have one Kubernetes cluster. They have a production cluster in one place, a test cluster somewhere else, an OpenShift platform on premises and maybe a k3s box at a site. Each of them needs a way in for traffic, a way to reach the others, and a way to build and deploy. That usually means a VPN, open ports, load balancers per cloud and cloud credentials handed to some tool.

[w8s.cloud](https://w8s.cloud) is what we built to stop doing that by hand. It gives the clusters you already run one Mission Control: each keeps its own Kubernetes control plane, exactly as it is, and an agent you install adds routing, cross-cluster Services and builds on top. Nothing is merged and nothing is taken over.

## One Helm command per cluster

You install the w8s agent with Helm:

```bash
helm upgrade --install w8s-agent oci://oci.w8s.cloud/charts/w8s-agent \
  --set joinToken.value=<token>
```

The agent dials out to the w8s hub. Nothing dials in, so no inbound port is opened and the cluster can sit behind NAT. A managed cluster, k3s on a VPS and kind on a laptop all work the same way. w8s never asks for credentials to your cloud account.

## A standard HTTPRoute becomes a public hostname

There is no custom resource to learn. You write a normal Gateway API `HTTPRoute`, attach it to the agent's Gateway and mark it as managed:

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: web
  annotations:
    w8s.cloud/managed: "true"
spec:
  parentRefs:
    - { name: w8s-agent-gateway, namespace: w8s-system }
  rules:
    - backendRefs:
        - { name: web, port: 80 }
```

The hub gives the route a hostname and a Cloudflare tunnel, and the hostname serves your Service over HTTPS. Because the route is a standard `HTTPRoute`, the same manifest still works without w8s.

## Services across clusters, builds in your own cluster

A `ServiceExport` in one cluster makes that Service reachable by name from your other clusters. The traffic goes between your own clusters' relays, encrypted end to end; when a direct path can't be made, the w8s relay forwards packets it cannot read.

Pipelines run inside your cluster, not on our machines. A pipeline is a directory of plain script files in `.w8s/pipeline/`, run in file-name order, and an `image.yaml` says how the image is assembled. No Dockerfile and no code embedded in YAML. This website is built and deployed that way: two steps, `10-build.sh` and `20-deploy.sh`, and one `image.yaml`.

## What it is allowed to do

Installing something in a cluster you care about should come with straight answers. The agent runs with the permission profile you choose at install, from `connect` (routes and exports only) up to `admin`. Whatever the profile, it never writes RBAC, CRDs or webhooks and never touches `kube-system`. Every request the hub makes of the agent is recorded in a ConfigMap in your cluster that you can read at any time. [How it works](https://docs.w8s.cloud/how-it-works/) answers what runs in your cluster, what leaves it and how to remove everything.

## Try it

The Tadpole plan is free: two clusters, two members, public routes, CI and GitOps. Hopper and Leapfrog add more clusters, custom domains, cross-cluster Services and, on Leapfrog, an agent, relay and network on the hub for your organization alone. The [plans page](https://docs.w8s.cloud/reference/plans/) has the details.

Start at [w8s.cloud](https://w8s.cloud) or read the [docs](https://docs.w8s.cloud). If you want help moving your own clusters onto it, [book a call](/book) with us.
