## What this is, and who it is for

This guide is for people who have to buy or specify a Kubernetes platform: IT managers, enterprise architects, procurement officers and the platform teams who will live with the result. It is written to be used directly — the checklists and question sets in the annexes are meant to be copied into your own documents.

It is deliberately vendor-neutral. No product is recommended, and every requirement suggested here can be met by several suppliers, large and small. W3T publishes it because badly scoped platform procurements are expensive for everyone involved, including us. Where Swedish procurement law is mentioned, treat it as orientation and confirm the detail with Upphandlingsmyndigheten or your own legal function.

> **The single most common mistake**
> A Kubernetes platform is classified as a virtualisation platform, so the requirements get written around hypervisor features and the evaluation compares suppliers who sell hypervisors. The result is a specification that nobody can answer well, bought from whoever was already there. Section 1 covers how to avoid this.

## 1. The category problem

Kubernetes is not a virtualisation platform. Classifying it as one is the decision that quietly determines who can win, long before any supplier sees your documents.

### Why the classification decides the outcome

A virtualisation platform runs virtual machines. Its requirements are about hypervisors, hosts, clusters of hosts, live migration and VM backup. The suppliers who answer that specification sell hypervisors.

A Kubernetes platform runs applications. Its requirements are about workload scheduling, networking and ingress, delivery pipelines, telemetry, data services and who operates all of it. Almost none of the hypervisor requirements apply, and the ones that do apply badly.

If you put a Kubernetes need into a virtualisation category, three things happen. The requirement set is inherited from a previous hypervisor procurement. The evaluation criteria reward hypervisor capabilities. And the suppliers best placed to deliver your actual need either score poorly or do not bid at all.

> **A note on the current market**
> Many organisations are reconsidering their virtualisation estate after substantial licensing changes in that market. This is a legitimate reason to look at container platforms — but a container platform is **not** a drop-in replacement for a hypervisor. If you are doing both, run them as two scopes with two specifications. Combining them produces a document that neither type of supplier can answer.

### What to call it instead

Describe the need as an application platform and the operation of it. In practice this means classifying under IT services rather than software products, which also matches how the money will actually be spent: in most platform procurements, the licence is a minority of the three-year cost.

| If you classify as… | You will get |
| --- | --- |
| **Virtualisation platform** | Hypervisor vendors, inherited requirements, a licence-shaped contract and an operating model you still have to solve separately. |
| **Software and licences** (CPV 48xxx) | Product vendors. Suitable if you genuinely want only a licence and will operate everything yourself. |
| **IT services, support and operations** (CPV 72xxx) | Suppliers who deliver and run a platform. Usually the correct category, and the one where specialist suppliers can compete on merit. |

Confirm the classification with your procurement function before the requirement work begins. Changing it afterwards is expensive; changing it at the start costs nothing.

## 2. The six layers of a platform

"Kubernetes" in a specification usually means only layer one. The cost, the risk and the arguments live in layers four to six — and those are the layers most often left out entirely.

| Layer | What it covers |
| --- | --- |
| **L1 · Cluster lifecycle** | Installation, node provisioning, version upgrades, certificate rotation, capacity. Kubernetes publishes roughly three releases a year with about fourteen months of patch support, so upgrades are continuous work, not a project. |
| **L2 · Networking and ingress** | CNI, service mesh if any, ingress or Gateway API, DNS, TLS certificates, load balancing, and connectivity between clusters and to the rest of the estate. |
| **L3 · Observability** | Metrics, logs, traces, dashboards, alerting and retention — plus who writes and maintains them. See section 5. |
| **L4 · Delivery and supply chain** | Build, container registry, image signing, SBOM, vulnerability scanning, deployment mechanism and GitOps. Frequently assumed to be "already solved" and frequently not. |
| **L5 · Middleware and data services** | Databases, message queues, caches, object storage, the operators that run them, and backup and restore for each. See section 6. |
| **L6 · Platform operations** | Who is on call, response times, patching, incident handling, upgrade execution, and the service levels attached to all of it. |

### Decide the split, layer by layer

For each layer, exactly one party must own it. Write the answer down before you write requirements. "Shared responsibility" without a line-by-line split is the most reliable source of post-award dispute in platform contracts.

| Layer | Owned by us | Owned by supplier | Shared — define exactly how |
| --- | --- | --- | --- |
| L1 Cluster lifecycle | ☐ | ☐ | ☐ |
| L2 Networking, ingress | ☐ | ☐ | ☐ |
| L3 Observability | ☐ | ☐ | ☐ |
| L4 Delivery, supply chain | ☐ | ☐ | ☐ |
| L5 Middleware, data | ☐ | ☐ | ☐ |
| L6 Operations, on-call | ☐ | ☐ | ☐ |

> **A useful test**
> For every layer, ask: at 03:00 on a Sunday, who is woken up, and what are they contractually required to do? If the specification cannot answer that for a layer, that layer is not yet specified.

## 3. Eight decisions before you write requirements

Each of these changes the specification materially. Settling them first turns requirement-writing into a short exercise; leaving them open produces a long document that cannot be evaluated.

| # | Decision | Why it matters |
| --- | --- | --- |
| 1 | **Where it runs** | Bare metal, your own virtualisation, a Swedish or European provider, or a hyperscaler. This drives cost, sovereignty, latency and which suppliers are relevant. |
| 2 | **Who operates it** | Your team with supplier support, the supplier entirely, or a split per layer. Determines whether you are buying a product, a service, or both. |
| 3 | **Who is on call** | Hours of cover, response and resolution times, and escalation. Price without this is meaningless. |
| 4 | **Which layers are in scope** | Use the L1–L6 table. Anything left out becomes an unbudgeted internal cost. |
| 5 | **Data residency and jurisdiction** | Where workload data, telemetry, backups and support access sit — and under whose law. Telemetry is often overlooked and frequently leaves the country. |
| 6 | **Upgrade cadence and responsibility** | Who performs upgrades, within what window after release, with what rollback and what test environment. |
| 7 | **Exit plan** | What you keep, what you can export, how the supplier's components are removed, and who pays. See section 10. |
| 8 | **What success looks like** | Define service objectives for the applications on the platform, not a percentage for the platform in isolation. A cluster can be entirely healthy while nothing deploys. |

> **On availability figures**
> An availability percentage for "the platform" is easy to write and almost impossible to use. A supplier can meet 99.9 % while deployments fail all week. Prefer objectives that describe what the platform is for: time to deploy a change, time to restore a namespace, time to provision a new environment, time from alert to acknowledgement.

## 4. Requirements that discriminate

A good requirement separates suppliers by how well they would serve you. A bad one separates them by size. Both shrink the field — only one of them improves the outcome.

**Tells you something**

- Demonstrate a minor-version upgrade in a test cluster, with rollback
- Show the audit record of everything your software did in a cluster last month
- Produce an SBOM for each component you install
- Restore a named workload from backup, timed, in front of us
- Walk through your last customer incident: detection, cause, fix, prevention
- Execute the documented removal procedure and show the cluster afterwards
- Name the people who would be on call and their escalation path

**Only shrinks the field**

- Minimum turnover or employee count unrelated to delivery risk
- Reference customers above an arbitrary size
- Named products rather than the capability they provide
- Certifications quoted without the scope they cover
- "Market-leading", "enterprise-grade" or similar unverifiable adjectives
- Years in business as a proxy for competence
- Feature lists transcribed from one vendor's datasheet

> **Ask for a demonstration, not a description**
> The strongest requirement you can write is one the supplier must perform rather than describe. A scripted two-hour exercise in a throwaway environment distinguishes suppliers far better than forty pages of prose, is equally open to all bidders, and is cheap to evaluate because you watch rather than read. Keep it identical for every supplier, give the same preparation time, and score against criteria published in advance.

### Describe capabilities, not products

| Instead of | Write |
| --- | --- |
| "Must use *[named ingress product]*" | "Must expose HTTP services through a standards-based ingress that remains functional if the supplier's components are removed" |
| "Must include *[named monitoring suite]*" | "Must provide metrics, logs and traces with defined retention, and allow export of all telemetry in an open format" |
| "Must support *[named CI product]*" | "Must build and deploy from our Git repositories without credentials to our cloud accounts leaving our control" |

## 5. Observability

Observability is where platform budgets most often overrun, because the cost is driven by data volume, which nobody estimates before signing.

| # | Item | What to state |
| --- | --- | --- |
| 1 | **Metric retention** | How long, at what resolution, and whether older data is downsampled or deleted. |
| 2 | **Cardinality limits** | The practical limit on distinct time series, and what happens when it is reached. This is the most common cause of unexpected cost and of outages in the monitoring system itself. |
| 3 | **Log retention and tiers** | Hot searchable period, cold archive period, and the time to retrieve from cold. |
| 4 | **Traces** | Whether required, sampling rate, and retention. |
| 5 | **Who authors dashboards and alerts** | Supplier-provided baseline, your team's additions, and who maintains each over time. |
| 6 | **Telemetry ownership and export** | Can you export all of it, in an open format, at any time, without charge? If not, you are locked in through your data regardless of what the licence says. |
| 7 | **Cost model** | Per host, per GB ingested, per series, or flat. Ask for the cost at your current volume *and* at three times that volume. |

> **The question most observability procurements forget**
> When a deployment makes something worse, how does the platform show us? Dashboards show that a metric changed. They rarely connect a change to a release. Ask each supplier to demonstrate, on real or realistic data, how they would establish whether a specific rollout caused a specific regression — and how confident that answer is.

### Jurisdiction

Telemetry is data. Logs routinely contain identifiers, request paths, user agents and sometimes personal data. If the platform's data residency requirement is Sweden or the EU, that requirement applies to telemetry and backups too — and in many hosted monitoring products, it is the part that leaves. Ask explicitly where metrics, logs and traces are stored and processed, and under which jurisdiction the storing entity sits.

## 6. Middleware and data services

Databases, queues and caches are where "we'll sort that out later" becomes an outage. Decide the model before award.

| Model | What it means | Consider when |
| --- | --- | --- |
| **In-cluster, operator-managed** | The database runs as workloads in Kubernetes, managed by an operator. | You want one operating model and full control of location. Requires real competence in that specific operator. |
| **External managed service** | The provider runs it; the platform connects to it. | You want the operational burden removed and accept the provider's jurisdiction and pricing. |
| **External self-run** | Existing database estate, unchanged, outside the platform. | You already have DBAs and a working estate. Often the lowest-risk starting point. |

### Requirements worth stating explicitly

- [ ] For each data service: which model, and who owns it from the L1–L6 table
- [ ] Backup frequency, retention, and where backups are stored geographically
- [ ] **A restore that has actually been performed and timed** — ask for the date of the last tested restore, not the policy
- [ ] Recovery point and recovery time objectives, per service, not platform-wide
- [ ] Version upgrade responsibility for each data service
- [ ] Behaviour during node drain and cluster upgrade for stateful workloads
- [ ] Whether the operator is open source, and what happens if the supplier stops supporting it

> **Stateful workloads deserve their own paragraph**
> Most platform specifications treat all workloads identically. Stateful ones are not identical: they constrain upgrades, complicate node maintenance, and are the reason most platform migrations take longer than planned. Name them, count them, and state the policy for each.

## 7. Security, sovereignty and auditability

Any supplier installing software in your cluster is asking for a level of access worth specifying precisely. These questions are answerable by any competent supplier, and the answers differ sharply.

### What the supplier's software may do in your cluster

- [ ] Which Kubernetes permissions does it hold, and can a reduced permission profile be chosen at installation?
- [ ] Does it create or modify RBAC rules, custom resource definitions or admission webhooks? A component that writes admission webhooks can intercept everything applied to the cluster.
- [ ] Does it touch system namespaces?
- [ ] Is there a record, readable by us inside our own cluster, of every action the supplier's control plane has taken?
- [ ] Does the component accept inbound connections, or does it establish outbound connections only? Outbound-only avoids opening ports in your perimeter.
- [ ] What credentials does the supplier hold for our environment, and can the architecture avoid holding any?
- [ ] Is there a documented, tested removal procedure, and what remains afterwards?

### Supply chain

- [ ] SBOM per component, in a standard format
- [ ] Signed container images and a documented verification method
- [ ] Stated time to patch for critical vulnerabilities, with a notification route
- [ ] Base image provenance and update cadence

### Sovereignty

If data must remain in Sweden or the EU, state it once and apply it consistently to workload data, telemetry, backups, and **support access**. Support access is the one usually missed: a platform hosted entirely in Sweden, supported by engineers elsewhere who can read production data, may not satisfy the requirement you thought you had written.

> **Ask for the answer in writing, per component**
> A supplier who cannot produce a short, specific document describing exactly what their software does inside your cluster is telling you something useful. A supplier who can produce it in a day is telling you something useful too.

## 8. Procurement routes in Sweden

Orientation only. Confirm thresholds and procedure with Upphandlingsmyndigheten or your legal function before relying on anything here — figures and interpretation change.

### Direct procurement

Under LOU the direct procurement threshold is **700 000 SEK excluding VAT** as of 2026, unchanged since 2022. Below it, no tender or advertisement is required. Purchases from 100 000 SEK must be documented, and the authority must have its own guidelines for direct procurement.

The point most often missed: **the value is calculated across the entire contract period, including options and extensions** — not per year.

| Contract shape | Total value | Within the threshold |
| --- | --- | --- |
| 3 years × 200 000 SEK | 600 000 SEK | Yes |
| 2 years × 300 000 SEK | 600 000 SEK | Yes |
| 3 years × 300 000 SEK | 900 000 SEK | No |
| 2 years × 250 000 SEK + 2-year option | 1 000 000 SEK | No — options count |

Splitting a single need into several small purchases to stay under the threshold is not permitted. Starting with a genuinely smaller scope — one team, one use case, a defined pilot — is an ordinary and legitimate way to buy.

### Framework agreements

Call-offs under existing framework agreements from Kammarkollegiet (state) or Adda (municipalities and regions) are the usual route above the threshold. A supplier not party to a framework agreement can often still deliver as a subcontractor to one that is — worth asking about, in both directions.

### Market dialogue and RFI

Swedish procurement law contains no specific rules governing dialogue before a procurement, and the procuring organisation decides the format. Sending an RFI before a procurement is common practice and is actively encouraged as a way to understand what the market can actually deliver.

On the conflict-of-interest question: where equal treatment is judged to have been breached, the authority *may*, but is not obliged to, exclude a supplier that participated in preparatory work. That supplier must be given the opportunity to show that competition was not distorted, and a competing supplier cannot force the exclusion through review proceedings. In practice, dialogue is normal and low-risk — provided the authority does not allow one supplier to author the specification it will then bid on.

> **Why dialogue matters here specifically**
> The classification problem in section 1 is almost always created during preparation, by inheriting a previous specification. An RFI costs a few hours and is the cheapest available insurance against writing a requirement set that your actual market cannot answer. Annex B is a question set you can send as it stands.

## 9. Evaluation model

Weight what you can verify. Weighting what you can only read rewards whoever writes the best proposals, which is not the same as whoever runs the best platform.

| Criterion | Weight | Verified by |
| --- | --- | --- |
| **Demonstrated capability** | 30 % | The scripted exercise in section 4 |
| **Operating model and service levels** | 20 % | Named roles, hours, response times, escalation |
| **Three-year total cost** | 20 % | The cost template in section 11 |
| **Security and auditability** | 15 % | Written answers per component, section 7 |
| **Exit and continuity** | 10 % | Executed removal procedure, section 10 |
| **References** | 5 % | Conversations with named engineers, not logos |

Adjust the balance to your situation, but keep demonstrated capability as the largest single component. It is the only criterion that is hard to overstate in writing.

### Reference checks worth doing

Ask to speak to an engineer who operates the platform daily, not the manager who signed the contract. Three questions do most of the work:

- What broke, and how did you find out?
- What took longer than the supplier said it would?
- If you were buying again, what would you specify differently?

> **Scale the process to the purchase**
> A pilot within the direct procurement threshold does not need a hundred-page specification or a six-month evaluation. One page of scope, the L1–L6 ownership table, a two-hour demonstration and a cost template is a proportionate and defensible process — and it gets you operating experience, which is worth more than another round of document review.

## 10. Exit and continuity

Continuity risk is real, and it is not confined to small suppliers. Large vendors discontinue products, change licensing models and are acquired. The protection is the same in every case: make the exit a tested procedure rather than a clause.

| # | Provision | What to require |
| --- | --- | --- |
| 1 | **Runs in your infrastructure** | Where the platform runs on hardware or accounts you control, supplier failure is a support problem rather than an outage. |
| 2 | **Source code escrow** | Deposit with a third party, released on defined events — insolvency, discontinuation, sustained breach. Inexpensive, and it closes the continuity objection in writing. |
| 3 | **Open standards underneath** | Standard Kubernetes resources, so that configuration remains valid if the supplier's components are removed. Proprietary resource types are the hardest form of lock-in to unwind. |
| 4 | **Documented removal** | A written procedure for removing every supplier component, and a statement of what remains afterwards. |
| 5 | **Data export** | All configuration, telemetry and application data exportable in open formats, at any time, without additional charge. |
| 6 | **Exit tested during the contract** | Require it once in a test environment during the term, not at the end. A procedure never executed is a hypothesis. |

> **This is also how you evaluate a specialist fairly**
> Procurement often treats supplier size as a proxy for continuity risk. It is a poor proxy, and it excludes the suppliers most likely to have deep competence in a narrow field. The six provisions above measure the risk directly instead — and a small supplier whose product runs in your infrastructure, on open standards, with escrow and a tested removal procedure, may represent less continuity risk than a large one whose hosted service you cannot operate without.

## 11. Cost over three years

Ask every supplier for cost in the same shape, or you cannot compare them. This template is usually enough.

| Cost line | Year 1 | Year 2 | Year 3 | Total |
| --- | --- | --- | --- | --- |
| Licence or subscription | | | | |
| Operations and support | | | | |
| Infrastructure (if supplier-provided) | | | | |
| Observability — at current volume | | | | |
| Observability — at 3× volume | | | | |
| Data egress and transfer | | | | |
| Migration and onboarding | | | | |
| Training and enablement | | | | |
| Exit and data extraction | | | | |
| **Internal effort (your own FTEs)** | | | | |
| **Total cost of ownership** | | | | |

### Three questions to attach to it

- **What is the unit of pricing, and what happens when we double?** Per core, per socket, per node, per GB and per cluster behave very differently as you grow. Pricing-model changes in adjacent markets have produced order-of-magnitude increases for some customers.
- **What is excluded?** Ask for the exclusions list explicitly. It is usually more informative than the inclusions list.
- **What is the renewal mechanism?** Cap increases, or you have agreed a price for year one and an unknown for years four onwards.

> **Include your own effort**
> The last row matters. A cheaper platform that consumes two of your engineers is more expensive than a dearer one that consumes none. Most procurement comparisons omit internal cost entirely, which systematically favours the option that pushes work back onto you.

## Annex A — requirement checklist

Copy into your specification and delete what does not apply. Phrased as capabilities, so that several suppliers can answer.

### Scope and ownership

- [ ] Ownership stated for each of layers L1–L6
- [ ] Hours of operational cover, response and resolution times, escalation path
- [ ] Service objectives expressed as outcomes (time to deploy, time to restore), not platform uptime alone
- [ ] Named environments in scope, with their purpose

### Platform

- [ ] Supported Kubernetes versions and upgrade window after upstream release
- [ ] Upgrade procedure, including rollback and test environment
- [ ] Ingress through standards-based resources that remain valid without supplier components
- [ ] Multi-cluster connectivity, if required, with the encryption model stated
- [ ] Node provisioning and capacity management responsibility

### Delivery

- [ ] Build and deployment from our Git repositories
- [ ] Where build workloads execute, and which credentials leave our control
- [ ] Container registry, image signing and verification
- [ ] SBOM per component in a standard format

### Observability

- [ ] Metric retention and resolution; cardinality limit and overflow behaviour
- [ ] Log retention, hot and cold tiers, retrieval time from cold
- [ ] Traces: required or not, sampling, retention
- [ ] Baseline dashboards and alerts provided, and maintenance responsibility
- [ ] Full telemetry export in open formats, at any time, without charge
- [ ] Demonstrated method for relating a deployment to a change in service behaviour
- [ ] Storage and processing location for all telemetry

### Data services

- [ ] Model chosen per service: in-cluster, external managed, external self-run
- [ ] Backup frequency, retention and geographic location
- [ ] Date of the most recent tested restore
- [ ] RPO and RTO per service
- [ ] Stateful workload behaviour during node drain and cluster upgrade

### Security and auditability

- [ ] Permissions held by each supplier component; reduced profile selectable at installation
- [ ] Statement on creation or modification of RBAC, CRDs and admission webhooks
- [ ] Audit record of supplier control-plane actions, readable within our cluster
- [ ] Inbound connections required, or outbound-only
- [ ] Credentials held by the supplier for our environments
- [ ] Time to patch for critical vulnerabilities, and notification route
- [ ] Data residency applied to workload data, telemetry, backups and support access

### Continuity and exit

- [ ] Source code escrow with defined release events
- [ ] Documented removal procedure and residual state
- [ ] Exit executed once in a test environment during the contract term
- [ ] Data export in open formats without additional charge
- [ ] Three-year cost in the template of section 11, including our internal effort

## Annex B — RFI question set

Send before writing requirements. Ask for short answers — two pages in total is enough, and a limit improves the responses.

1. Given the scope described, how would you divide responsibility across cluster lifecycle, networking, observability, delivery, data services and operations? Which split do you recommend, and why?
2. Which parts of this need do you consider poorly suited to a container platform, and what would you do with them instead?
3. What would you expect this to cost over three years, in broad terms, and which factor drives the cost most?
4. What is your upgrade model? How long after an upstream Kubernetes release would we be upgraded, and who performs it?
5. What does your software do inside our cluster — permissions, resource types created, system namespaces touched, inbound connections required?
6. How is telemetry stored, where, and how would we export all of it if we left?
7. How would you demonstrate whether a specific deployment caused a specific change in service behaviour?
8. Describe your removal procedure and what remains in the cluster afterwards.
9. What continuity protection do you offer — escrow, source availability, operability without you?
10. What would you need from us to succeed, and what most often goes wrong in projects like this?
11. Which requirement, if we wrote it, would unnecessarily exclude capable suppliers from bidding?

> **Question 11 is the important one**
> It costs nothing, and it is the fastest way to discover that a requirement inherited from a previous specification has quietly eliminated most of your market.
