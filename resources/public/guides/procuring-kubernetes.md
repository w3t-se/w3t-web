## What this is, and who it is for

A short guide for IT managers, architects and procurement officers who are about to buy a Kubernetes platform, or suspect they are about to buy one by accident.

It covers how to classify the purchase, what to decide before writing a single requirement, and — mostly — what you are actually buying, which is rarely the thing named in the title.

W3T builds **w8s**, a Kubernetes platform that runs on your own servers or in a European cloud. This guide is written from how we would want to be procured, so read it with that in mind. Every component we name is open source and every requirement here can be met by more than one supplier, including by your own team. That is deliberate: a guide that only we could answer would not be worth your time.

## 1. The category problem

Kubernetes is not a virtualisation platform. Classifying it as one is the decision that quietly determines who can win, long before any supplier sees your documents.

A virtualisation platform runs virtual machines. Its requirements are about hypervisors, hosts, live migration and VM backup. The suppliers who answer that specification sell hypervisors.

A Kubernetes platform runs applications. Its requirements are about scheduling, networking, delivery, telemetry and who operates all of it. Almost none of the hypervisor requirements apply, and the ones that do apply badly.

Put a Kubernetes need into a virtualisation category and three things happen. The requirement set is inherited from a previous hypervisor procurement. The evaluation criteria reward hypervisor capabilities. And the suppliers best placed to deliver your actual need either score poorly or do not bid at all.

| If you classify as… | You will get |
| --- | --- |
| **Virtualisation platform** | Hypervisor vendors, inherited requirements, and an operating model you still have to solve separately. |
| **Software and licences** (CPV 48xxx) | Product vendors. Suitable if you genuinely want only a licence and will operate everything yourself. |
| **IT services, support and operations** (CPV 72xxx) | Suppliers who deliver and run a platform. Usually the correct category. |

Most platform purchases are honestly **both**: a subscription (48xxx) plus implementation and migration (72xxx). Confirm the classification with your procurement function before the requirement work begins. Changing it afterwards is expensive; changing it at the start costs nothing.

> **If you are leaving VMware**
> A container platform is not a drop-in hypervisor replacement, but you do not have to rewrite everything first: Kubernetes can run virtual machines alongside containers, so you can move one VM at a time. Describe the need as an application platform that also runs VMs — not as a new hypervisor. If you are genuinely doing both, run two scopes with two specifications. Combining them produces a document neither type of supplier can answer.

## 2. The cluster is the first question, not the only one

**Creating** a Kubernetes cluster is a solved problem. **Running** one is not, and the gap between those two sentences is where platform procurements go wrong.

Kubernetes publishes roughly three minor releases a year with about fourteen months of patch support, so upgrading is continuous work rather than a project. Add certificate rotation, node lifecycle, operating system patching, capacity planning and the occasional version skew that breaks something downstream. None of it is exotic. All of it is somebody's job, every month, indefinitely.

That job is worth buying, and it is bought exactly like everything else in this guide: at a level you choose. A subscription that keeps the cluster and the operating system under it current. An engagement that installs, integrates and hands over. A cluster somebody else operates entirely. Section 4 is about that choice, and it applies here first — before any question about what runs on top.

Then, the morning after the cluster is running well, somebody asks a reasonable question:

- How does a developer log in to the test cluster without a VPN?
- Where do I look when the thing is slow — and is that the same place for all four clusters?
- How does code get from a merge to production, and who approved it?
- This service in cluster A needs that database in cluster B. Now what?
- Who is scanning these images, and who reads the results?

A healthy cluster answers none of those. They are **platform** questions, and each one is answered by a further component you install on top, configure, integrate, upgrade and eventually get paged about.

So there are two things to specify, not one: **the cluster and its lifecycle**, and **the platform that sits on it**. A specification covering only the first leaves the larger half to chance. One covering only the second quietly assumes the cluster maintains itself.

> **The dashboard test**
> Count the separate web interfaces your team signs into on an ordinary Tuesday. Count the ones that have their own user accounts. Then ask which of them anybody would notice was broken at the weekend. That number is your actual platform, and it is almost never in the procurement document.

## 3. The nine jobs behind a platform

Strip away the product names and a platform team is doing nine jobs. Only the first of them usually appears in a specification. Each has excellent open-source answers, listed here so you can weigh assembling it yourself against buying it assembled.

| The job | What you end up running | The real cost |
| --- | --- | --- |
| **Keeping the cluster current** — Kubernetes itself, and the operating system under it | Talos Linux or another Kubernetes-only OS, kubeadm or a distribution, Cluster API | Three releases a year, indefinitely |
| **Getting people in** — access to every cluster with your own SSO, without a VPN | Keycloak or Dex, an identity-aware proxy, certificate plumbing | Every new cluster and every leaver |
| **Seeing what is going on** — metrics, logs and a shell, across all clusters | Prometheus, Grafana, Loki, Headlamp or k9s | Storage growth, and dashboards nobody owns |
| **Building** — CI that runs in your own clusters | Tekton, Jenkins or Argo Workflows, plus a registry such as Harbor | Runner capacity and upgrade weekends |
| **Deploying** — changes as pull requests, not as console clicks | Argo CD or Flux | Drift, and who may approve what |
| **Keeping it safe** — image scanning and policy enforcement | Trivy, Falco, Kyverno or OPA Gatekeeper | Findings that need someone to read them |
| **Publishing** — a hostname, TLS and load balancing for a service | Gateway API, cert-manager, ExternalDNS, MetalLB | Certificate expiry at the worst moment |
| **Joining clusters** — services that reach across clusters without one flat network | Cilium Cluster Mesh, Submariner or Istio | The one that gets postponed forever |
| **Keeping the data** — storage for stateful workloads, and backups that actually restore | Rook/Ceph or Longhorn, Velero | The restore nobody has tested |

Add virtual machines if you are migrating them (KubeVirt), and the shape is clear.


<svg viewBox="0 0 760 196" role="img" aria-label="Nine jobs: keeping the cluster current, and eight platform jobs on top of it" style="width:100%;height:auto">
<g font-size="12.5" font-family="inherit">
<text x="25" y="12" fill="#f9a31a" font-weight="700" font-size="11" letter-spacing="1.2">NINE JOBS SOMEONE MUST RUN</text>
<rect x="25" y="22" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="39" y="42" fill="currentColor" font-weight="700">Access</text><text x="39" y="57" fill="currentColor" fill-opacity=".62" font-size="11.5">SSO, no VPN</text>
<rect x="205" y="22" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="219" y="42" fill="currentColor" font-weight="700">Visibility</text><text x="219" y="57" fill="currentColor" fill-opacity=".62" font-size="11.5">metrics, logs, shell</text>
<rect x="385" y="22" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="399" y="42" fill="currentColor" font-weight="700">Build</text><text x="399" y="57" fill="currentColor" fill-opacity=".62" font-size="11.5">CI in your clusters</text>
<rect x="565" y="22" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="579" y="42" fill="currentColor" font-weight="700">Delivery</text><text x="579" y="57" fill="currentColor" fill-opacity=".62" font-size="11.5">GitOps</text>
<rect x="25" y="78" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="39" y="98" fill="currentColor" font-weight="700">Policy</text><text x="39" y="113" fill="currentColor" fill-opacity=".62" font-size="11.5">scanning, admission</text>
<rect x="205" y="78" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="219" y="98" fill="currentColor" font-weight="700">Publishing</text><text x="219" y="113" fill="currentColor" fill-opacity=".62" font-size="11.5">names, TLS, balancing</text>
<rect x="385" y="78" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="399" y="98" fill="currentColor" font-weight="700">Cross-cluster</text><text x="399" y="113" fill="currentColor" fill-opacity=".62" font-size="11.5">services between them</text>
<rect x="565" y="78" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="579" y="98" fill="currentColor" font-weight="700">Data</text><text x="579" y="113" fill="currentColor" fill-opacity=".62" font-size="11.5">storage, backup</text>
<rect x="25" y="140" width="710" height="46" rx="6" fill="#f9a31a" fill-opacity=".07" stroke="#f9a31a" stroke-opacity=".65"/>
<text x="43" y="162" fill="currentColor" font-weight="700">Keeping the cluster current — Kubernetes, and the OS under it</text>
<text x="43" y="178" fill="currentColor" fill-opacity=".62">Three releases a year, certificates, nodes, patching — a job in its own right</text>
</g>
</svg>

Every component above is free to download. **None of them is free to run.** The cost is not the licence; it is the integration, the upgrade treadmill across a dozen independent release cadences, and the fact that each one is somebody's Sunday.

So the useful procurement question is not *"which ingress controller?"*. It is:

> **Which of these nine jobs are we keeping, and which are we buying — and from how many different suppliers?**

That question has a budget attached. *"Which ingress controller"* does not.

## 4. The decision that decides everything else

If you take one thing from this guide, take this. Before the category, before the requirements, before any supplier sees a document, answer **two separate questions**:

1. **Where does the platform run?**
2. **How much of it do you want to run yourselves?**

Almost everyone collapses these into one. The assumption is that *cloud* means somebody else operates it and *on premises* means you do. Neither is true, and believing it is how organisations end up buying an operating model they did not choose.

### Where it runs

| Option | What it is for |
| --- | --- |
| **Your own servers** — your datacentre or colocation | Control, predictable cost, data that never leaves your walls |
| **Your existing virtualisation** | Reusing what you have; often a staging post during a VMware exit |
| **Dedicated machines in a European cloud** | No hardware to buy, and a jurisdiction you can name in a contract |
| **A hyperscaler** | Convenience and elasticity, with a jurisdiction question you will have to answer anyway |

### How much you run

| Level | The supplier provides | You provide | Woken at 03:00 |
| --- | --- | --- | --- |
| **1 · Subscription** | Software, updates, security fixes, support, documentation | All operation | You |
| **2 · Deploy and hand over** | The above, plus installation, integration with your identity, network and storage, and training your team | Operation, from handover onwards | You |
| **3 · Co-managed** | The above, plus upgrades and patching of the platform layer | Your applications | Shared — define it per layer |
| **4 · Fully operated** | The above, plus running the platform and responding to its incidents | Your applications | Supplier |


<svg viewBox="0 0 760 248" role="img" aria-label="Every combination of where the platform runs and how much you run is purchasable" style="width:100%;height:auto">
<g font-family="inherit">
<text x="186" y="14" fill="#f9a31a" font-size="10.5" font-weight="700" letter-spacing="1.2">HOW MUCH YOU RUN &#8594;</text>
<text x="14" y="14" fill="#f9a31a" font-size="10.5" font-weight="700" letter-spacing="1.2">WHERE &#8595;</text>
<text x="196" y="34" fill="currentColor" fill-opacity=".75" font-size="11.5" font-weight="600">1 Subscription</text>
<text x="336" y="34" fill="currentColor" fill-opacity=".75" font-size="11.5" font-weight="600">2 Deploy &amp; hand over</text>
<text x="476" y="34" fill="currentColor" fill-opacity=".75" font-size="11.5" font-weight="600">3 Co-managed</text>
<text x="616" y="34" fill="currentColor" fill-opacity=".75" font-size="11.5" font-weight="600">4 Fully operated</text>
<text x="14" y="72" fill="currentColor" font-weight="600" font-size="12">Your own servers</text>
<line x1="14" y1="82" x2="746" y2="82" stroke="currentColor" stroke-opacity=".12"/>
<circle cx="226" cy="67" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="366" cy="67" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="506" cy="67" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="646" cy="67" r="3.4" fill="currentColor" fill-opacity=".42"/>
<text x="14" y="116" fill="currentColor" font-weight="600" font-size="12">Your virtualisation</text>
<line x1="14" y1="126" x2="746" y2="126" stroke="currentColor" stroke-opacity=".12"/>
<circle cx="226" cy="111" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="366" cy="111" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="506" cy="111" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="646" cy="111" r="3.4" fill="currentColor" fill-opacity=".42"/>
<text x="14" y="160" fill="currentColor" font-weight="600" font-size="12">European cloud</text>
<line x1="14" y1="170" x2="746" y2="170" stroke="currentColor" stroke-opacity=".12"/>
<circle cx="226" cy="155" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="366" cy="155" r="11" fill="#f9a31a" fill-opacity=".18" stroke="#f9a31a"/>
<circle cx="366" cy="155" r="3.4" fill="#f9a31a"/>
<circle cx="506" cy="155" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="646" cy="155" r="3.4" fill="currentColor" fill-opacity=".42"/>
<text x="14" y="204" fill="currentColor" font-weight="600" font-size="12">Hyperscaler</text>
<line x1="14" y1="214" x2="746" y2="214" stroke="currentColor" stroke-opacity=".12"/>
<circle cx="226" cy="199" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="366" cy="199" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="506" cy="199" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="646" cy="199" r="3.4" fill="currentColor" fill-opacity=".42"/>
<text x="14" y="240" fill="currentColor" fill-opacity=".62" font-size="11.5">Every dot is purchasable. The ring is the worked example: level 2, in a European cloud.</text>
</g>
</svg>

**These two axes are independent.** Level 1 on your own hardware, level 4 in a European cloud, level 2 on a hyperscaler — all of them are ordinary, and any combination is purchasable. A supplier who implies otherwise is describing their own product, not your options.

> **Write this sentence before anything else**
> *"We want level 2, on dedicated machines in a European cloud, moving to level 1 once our team is trained."*
>
> That one sentence settles the CPV category, the requirement set, the evaluation weights and the shape of the contract. Without it, four bidders answer four different questions and no scoring model can compare them fairly.

The level you choose also sets how hard it is to leave. Level 1 and 2 keep the knowledge inside your organisation, so exit is mostly commercial. Level 4 moves the knowledge to the supplier, which is a legitimate choice — but price the exit at the start, not in year three. See section 10.

For disclosure: we work mostly at levels 1 and 2, and we judge a delivery by whether your own operations team can run the platform without us. That bias will show in places below — weigh it accordingly.

## 5. Five open layers

A platform that can be bought and left behind looks like this, bottom to top:

| Layer | What it is |
| --- | --- |
| **Your apps** | In containers. Virtual machines that must remain run alongside them. |
| **The platform layer** | The seven jobs above: access, visibility, CI, delivery, policy, publishing, cross-cluster. |
| **Kubernetes** | The standard release, with networking and storage in place. |
| **Operating system** | An OS built only for Kubernetes — no SSH, upgraded as a whole — such as Talos Linux. |
| **Servers** | Yours, or dedicated machines in a European cloud. |


<svg viewBox="0 0 760 282" role="img" aria-label="Five layers, from servers at the bottom to your apps at the top" style="width:100%;height:auto">
<g font-size="12.5" font-family="inherit">
<rect x="20" y="10" width="720" height="44" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/><text x="38" y="30" fill="currentColor" font-weight="700">Your apps</text><text x="38" y="45" fill="currentColor" fill-opacity=".62" font-size="11.5">In containers. The VMs that must remain run alongside them.</text>
<rect x="20" y="62" width="720" height="44" rx="6" fill="#f9a31a" fill-opacity=".07" stroke="#f9a31a" stroke-opacity=".75"/><text x="38" y="82" fill="currentColor" font-weight="700">The platform layer</text><text x="38" y="97" fill="currentColor" fill-opacity=".62" font-size="11.5">Eight of the nine jobs above: access, visibility, build, delivery, policy, publishing, cross-cluster, data.</text>
<rect x="20" y="114" width="720" height="44" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/><text x="38" y="134" fill="currentColor" font-weight="700">Kubernetes</text><text x="38" y="149" fill="currentColor" fill-opacity=".62" font-size="11.5">The standard release, with networking and storage in place.</text>
<rect x="20" y="166" width="720" height="44" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/><text x="38" y="186" fill="currentColor" font-weight="700">Operating system</text><text x="38" y="201" fill="currentColor" fill-opacity=".62" font-size="11.5">Built only for Kubernetes — no SSH, upgraded as a whole.</text>
<rect x="20" y="218" width="720" height="44" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/><text x="38" y="238" fill="currentColor" font-weight="700">Servers</text><text x="38" y="253" fill="currentColor" fill-opacity=".62" font-size="11.5">Yours, or dedicated machines in a European cloud.</text>
</g>
</svg>

The test that matters is **replaceability**. If four of those five layers are open source and standard, then changing supplier means changing one layer, not rebuilding the estate. Ask every bidder, in writing:

1. Which of these layers is proprietary to you?
2. If we leave in year three, which layers do we keep, and which do we have to replace?
3. Does your platform layer work on a standard conformant cluster, or only on yours?

A supplier who is comfortable being replaceable will answer these quickly. That is itself a useful signal.

## 6. Decide the split before you write requirements

For each job, exactly one party must own it. Write the answer down **before** writing requirements. "Shared responsibility" without a line-by-line split is the most reliable source of post-award dispute in platform contracts.

| Job | Ours | Supplier's | Shared — define exactly how |
| --- | --- | --- | --- |
| Cluster lifecycle and upgrades | ☐ | ☐ | ☐ |
| Access and identity | ☐ | ☐ | ☐ |
| Observability | ☐ | ☐ | ☐ |
| Build and delivery | ☐ | ☐ | ☐ |
| Security scanning and policy | ☐ | ☐ | ☐ |
| Publishing and networking | ☐ | ☐ | ☐ |
| Data services and backup | ☐ | ☐ | ☐ |
| On-call and incident response | ☐ | ☐ | ☐ |

> **The 03:00 test**
> For every row, ask: at three in the morning on a Sunday, who is woken up, and what are they contractually required to do? If the specification cannot answer that for a row, that row is not yet specified.

Section 4 has already set most of this: the level you chose decides who owns the majority of these rows. What remains is **where the management plane runs** (the supplier's, dedicated to you in your jurisdiction, or your own datacentre), **what leaves your network** and to whom, and **what happens on exit** — see section 10.

## 7. Requirements that discriminate

A requirement that every bidder can answer "yes" to does not help you choose. These do.

**Describe capabilities, not products.** Write *"the platform must publish a service on a DNS name with automatically renewed TLS, without manual steps"*, not *"must use nginx-ingress"*. The second rules out better answers and ages badly.

Requirements worth stating explicitly, because they are usually assumed and frequently absent:

- The platform runs on a **standard conformant Kubernetes cluster**, and the supplier will state which version skew is supported.
- Standard Kubernetes manifests keep working **without the supplier's platform installed** — no proprietary resource type is required to deploy an ordinary application.
- Every action the supplier's software takes inside our clusters is **recorded where we can read it**, from inside our own cluster.
- The permission level the supplier's components run at is **chosen by us at install**, and documented.
- Upgrades of the platform layer are **decoupled** from upgrades of Kubernetes itself.
- Components are open source, or the source is escrowed — state which, per component.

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

Swedish procurement law contains no specific rules governing dialogue before a procurement, and the procuring organisation decides the format. Sending an RFI beforehand is common practice and is actively encouraged as a way to understand what the market can deliver.

Where equal treatment is judged to have been breached, the authority *may*, but is not obliged to, exclude a supplier that took part in preparatory work. That supplier must be given the opportunity to show competition was not distorted, and a competing supplier cannot force the exclusion through review. In practice dialogue is normal and low-risk — provided no single supplier authors the specification it will then bid on.

> **Why dialogue matters here specifically**
> The classification problem in section 1 is almost always created during preparation, by inheriting a previous specification. An RFI costs a few hours and is the cheapest insurance available against writing a requirement set your market cannot answer.

## 9. Evaluating what comes back

Three questions separate a real answer from a brochure.

**Ask for the upgrade story, not the install story.** Anyone can demonstrate an installation. Ask instead: what happened the last three times Kubernetes released a minor version? Who did the work, how long did it take, and what broke?

**Ask who has done it, at your size, in your sector.** Then ask those references one question: *what did you have to do yourselves that you expected the supplier to do?* The gap between expectation and contract is where platform relationships fail.

**Price the three-year total, not the licence.** Licence or subscription, implementation, migration, the internal time still required, and the exit. A cheap subscription attached to a job your team still does is not cheap.

## 10. Exit and continuity

Ask before signing, not in year three:

- If we stop paying, what keeps running? Clusters and workloads should continue; management features may stop. Get this in writing.
- What do we have to replace, and what is the realistic effort?
- Can our data and configuration be exported in a documented, non-proprietary format?
- Is there a defined handover period with the supplier's assistance?

A supplier whose answer is *"everything keeps running, you lose the control layer, here is the runbook"* is offering a genuinely different risk profile from one who cannot say.

## Annex — the one-page checklist

Take this into the meeting.

**Before anything else — the two axes**
- [ ] Where it runs decided: own servers · own virtualisation · European cloud · hyperscaler
- [ ] Level decided: 1 subscription · 2 deploy and hand over · 3 co-managed · 4 fully operated
- [ ] The sentence written down, and agreed with the people who will actually operate it
- [ ] If the level changes over time, the path and its trigger written into the contract

**Scope and ownership**
- [ ] Classified as services (72xxx), products (48xxx), or both — and agreed with procurement
- [ ] Each of the nine jobs assigned to exactly one owner
- [ ] The 03:00 test answered for every row
- [ ] Where the platform runs, and where its management plane runs, both decided

**Platform**
- [ ] Runs on a standard conformant cluster; supported version skew stated
- [ ] Ordinary manifests work without the supplier's layer installed
- [ ] Platform upgrades decoupled from Kubernetes upgrades
- [ ] Components open source, or source escrowed — stated per component

**Operations**
- [ ] On-call, response times and escalation defined, with named hours
- [ ] Upgrade execution: who does it, in what window, with what rollback
- [ ] Backup and restore tested, not merely configured

**Security and sovereignty**
- [ ] Supplier actions inside our clusters recorded and readable by us
- [ ] Permission level chosen by us at install and documented
- [ ] What leaves our network, to where, and under whose jurisdiction

**Exit**
- [ ] What keeps running if we stop paying — in writing
- [ ] Export formats documented and non-proprietary
- [ ] Handover period and assistance defined

## Talking to us

Everything above is usable without us, and we would rather you used it than bought something that does not fit.

If it helps to test a draft against someone who will answer plainly, we will read a requirement set and say which requirements narrow your field by accident, or answer an RFI in writing in whatever format you send it. No charge, and no expectation attached.

> **W3T AB** · org.nr 559324-8452  
> Kubernetes, DevOps and platform engineering · Sweden
>
> **Email** [info@w3t.se](mailto:info@w3t.se)  
> **Web** [w3t.se](https://w3t.se) · **Book a call** [w3t.se/book](https://w3t.se/book)  
> **LinkedIn** [linkedin.com/company/w3t](https://www.linkedin.com/company/w3t)

If you are comparing us with others, the three questions in section 5 are the ones we would want to be asked. Ask them of us too.
