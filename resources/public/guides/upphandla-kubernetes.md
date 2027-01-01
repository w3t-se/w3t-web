## Vad det här är, och vem den är för

En kort guide för IT-chefer, arkitekter och upphandlare som står inför att köpa en Kubernetes-plattform — eller misstänker att de är på väg att köpa en av misstag.

Den handlar om hur ni klassar köpet, vad ni ska bestämma innan ni skriver ett enda krav, och framför allt vad ni faktiskt köper, vilket sällan är det som står i rubriken.

W3T bygger **w8s**, en Kubernetes-plattform som körs på era egna servrar eller i europeisk molntjänst. Guiden är skriven utifrån hur vi själva vill bli upphandlade, så läs den med det i bakhuvudet. Varje komponent vi nämner är öppen källkod, och varje krav här kan mötas av fler än en leverantör — inklusive av ert eget team. Det är medvetet: en guide som bara vi kunde svara på vore inte värd er tid.

## 1. Klassningsproblemet

Kubernetes är inte en virtualiseringsplattform. Att klassa det som en är beslutet som i tysthet avgör vem som kan vinna, långt innan någon leverantör ser era dokument.

En virtualiseringsplattform kör virtuella maskiner. Kraven handlar om hypervisorer, värdar, live-migrering och VM-backup. De leverantörer som svarar på den kravbilden säljer hypervisorer.

En Kubernetes-plattform kör applikationer. Kraven handlar om schemaläggning, nätverk, leverans, telemetri och vem som driftar alltihop. Nästan inget av hypervisor-kraven är tillämpligt, och de som är det passar illa.

Lägger ni ett Kubernetes-behov i en virtualiseringskategori händer tre saker. Kravlistan ärvs från en tidigare hypervisor-upphandling. Utvärderingskriterierna belönar hypervisor-egenskaper. Och de leverantörer som bäst kan lösa ert faktiska behov får låga poäng eller lämnar inget anbud alls.

| Om ni klassar som… | Då får ni |
| --- | --- |
| **Virtualiseringsplattform** | Hypervisor-leverantörer, ärvda krav och en driftmodell ni ändå måste lösa separat. |
| **Programvara och licenser** (CPV 48xxx) | Produktleverantörer. Rätt om ni verkligen bara vill ha licensen och sköter allt själva. |
| **IT-tjänster, support och drift** (CPV 72xxx) | Leverantörer som levererar och driver en plattform. Oftast rätt kategori. |

De flesta plattformsköp är ärligt talat **båda**: en prenumeration (48xxx) plus införande och migrering (72xxx). Stäm av klassningen med er upphandlingsfunktion innan kravarbetet börjar. Att ändra den efteråt är dyrt; att ändra den från början kostar ingenting.

> **Om ni lämnar VMware**
> En containerplattform är inte en rak ersättare för en hypervisor, men ni behöver inte bygga om allt först: Kubernetes kan köra virtuella maskiner bredvid containrarna, så ni kan flytta en VM i taget. Beskriv ändå behovet som en applikationsplattform som också kör VM — inte som en ny hypervisor. Gör ni verkligen båda sakerna: kör två avgränsningar med två kravspecifikationer. Slår ni ihop dem får ni ett dokument som ingen av leverantörstyperna kan besvara.

## 2. Klustret är den första frågan, inte den enda

Att **skapa** ett Kubernetes-kluster är ett löst problem. Att **driva** ett är det inte, och glappet mellan de två meningarna är där plattformsupphandlingar går fel.

Kubernetes släpper ungefär tre delversioner om året med omkring fjorton månaders patchstöd, så uppgradering är löpande arbete snarare än ett projekt. Lägg till certifikatsrotation, nodernas livscykel, patchning av operativsystemet, kapacitetsplanering och den enstaka versionsspridning som råkar ta sönder något längre upp. Inget av det är exotiskt. Allt av det är någons jobb, varje månad, i all oändlighet.

Det jobbet är värt att köpa, och det köps precis som allt annat i den här guiden: på en nivå ni väljer. En prenumeration som håller klustret och operativsystemet under det aktuella. Ett uppdrag som installerar, integrerar och lämnar över. Ett kluster någon annan driver helt och hållet. Avsnitt 4 handlar om det valet, och det gäller här först — före varje fråga om vad som körs ovanpå.

Sedan, morgonen efter att klustret rullar fint, ställer någon en rimlig fråga:

- Hur loggar en utvecklare in i testklustret utan VPN?
- Var tittar jag när det är segt — och är det samma ställe för alla fyra klustren?
- Hur tar sig kod från en merge till produktion, och vem godkände den?
- Den här tjänsten i kluster A behöver databasen i kluster B. Hur nu?
- Vem skannar de här avbilderna, och vem läser resultatet?

Ett friskt kluster besvarar inget av det. Det är **plattformsfrågor**, och var och en besvaras av ytterligare en komponent som ni installerar ovanpå, konfigurerar, integrerar, uppgraderar och till slut blir uppringd om.

Det finns alltså två saker att kravställa, inte en: **klustret och dess livscykel**, och **plattformen som står på det**. En kravspecifikation som bara täcker det första lämnar den större halvan åt slumpen. En som bara täcker det andra förutsätter i tysthet att klustret sköter sig självt.

> **Instrumentpanelstestet**
> Räkna de separata webbgränssnitt ert team loggar in i en vanlig tisdag. Räkna hur många av dem som har egna användarkonton. Fråga sedan vilka av dem någon skulle märka var trasiga på en helg. Den siffran är er faktiska plattform, och den står nästan aldrig i upphandlingsdokumentet.

## 3. De nio uppgifterna bakom en plattform

Skala bort produktnamnen och ett plattformsteam utför nio uppgifter. Bara den första brukar dyka upp i en kravspecifikation. Varje uppgift har utmärkta svar i öppen källkod, listade här så att ni kan väga att bygga själva mot att köpa färdigt.

| Uppgiften | Det ni slutar med att köra | Den verkliga kostnaden |
| --- | --- | --- |
| **Hålla klustret aktuellt** — Kubernetes självt, och operativsystemet under det | Talos Linux eller annat Kubernetes-only OS, kubeadm eller en distribution, Cluster API | Tre släpp om året, i all oändlighet |
| **Släppa in folk** — åtkomst till alla kluster med er egen SSO, utan VPN | Keycloak eller Dex, en identitetsmedveten proxy, certifikatshantering | Varje nytt kluster och varje avslutad anställning |
| **Se vad som händer** — mätvärden, loggar och skal, i alla kluster | Prometheus, Grafana, Loki, Headlamp eller k9s | Lagringstillväxt, och instrumentpaneler ingen äger |
| **Bygga** — CI som körs i era egna kluster | Tekton, Jenkins eller Argo Workflows, plus ett register som Harbor | Byggkapacitet och uppgraderingshelger |
| **Leverera** — ändringar som pull requests, inte som klick i en konsol | Argo CD eller Flux | Drift mellan kod och verklighet, och vem som får godkänna vad |
| **Hålla det säkert** — avbildsskanning och policy | Trivy, Falco, Kyverno eller OPA Gatekeeper | Fynd som kräver att någon läser dem |
| **Publicera** — ett värdnamn, TLS och lastbalansering för en tjänst | Gateway API, cert-manager, ExternalDNS, MetalLB | Certifikat som går ut vid sämsta tänkbara tillfälle |
| **Koppla ihop kluster** — tjänster som når mellan kluster utan ett platt nät | Cilium Cluster Mesh, Submariner eller Istio | Den som skjuts upp i all evighet |
| **Ta hand om datan** — lagring för tillståndsfulla arbetslaster, och backuper som faktiskt återläses | Rook/Ceph eller Longhorn, Velero | Återläsningen ingen har testat |

Lägg till virtuella maskiner om ni migrerar sådana (KubeVirt), så är formen tydlig.


<svg viewBox="0 0 760 196" role="img" aria-label="Nio uppgifter: hålla klustret aktuellt, och åtta plattformsuppgifter ovanpå det" style="width:100%;height:auto">
<g font-size="12.5" font-family="inherit">
<text x="25" y="12" fill="#f9a31a" font-weight="700" font-size="11" letter-spacing="1.2">NIO JOBB NÅGON MÅSTE SKÖTA</text>
<rect x="25" y="22" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="39" y="42" fill="currentColor" font-weight="700">Åtkomst</text><text x="39" y="57" fill="currentColor" fill-opacity=".62" font-size="11.5">SSO, utan VPN</text>
<rect x="205" y="22" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="219" y="42" fill="currentColor" font-weight="700">Insyn</text><text x="219" y="57" fill="currentColor" fill-opacity=".62" font-size="11.5">mätvärden, loggar, skal</text>
<rect x="385" y="22" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="399" y="42" fill="currentColor" font-weight="700">Bygge</text><text x="399" y="57" fill="currentColor" fill-opacity=".62" font-size="11.5">CI i era kluster</text>
<rect x="565" y="22" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="579" y="42" fill="currentColor" font-weight="700">Leverans</text><text x="579" y="57" fill="currentColor" fill-opacity=".62" font-size="11.5">GitOps</text>
<rect x="25" y="78" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="39" y="98" fill="currentColor" font-weight="700">Policy</text><text x="39" y="113" fill="currentColor" fill-opacity=".62" font-size="11.5">skanning, admission</text>
<rect x="205" y="78" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="219" y="98" fill="currentColor" font-weight="700">Publicering</text><text x="219" y="113" fill="currentColor" fill-opacity=".62" font-size="11.5">namn, TLS, lastbalans</text>
<rect x="385" y="78" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="399" y="98" fill="currentColor" font-weight="700">Kluster emellan</text><text x="399" y="113" fill="currentColor" fill-opacity=".62" font-size="11.5">tjänster mellan dem</text>
<rect x="565" y="78" width="170" height="46" rx="6" fill="none" stroke="#f9a31a" stroke-opacity=".65"/><text x="579" y="98" fill="currentColor" font-weight="700">Data</text><text x="579" y="113" fill="currentColor" fill-opacity=".62" font-size="11.5">lagring, backup</text>
<rect x="25" y="140" width="710" height="46" rx="6" fill="#f9a31a" fill-opacity=".07" stroke="#f9a31a" stroke-opacity=".65"/>
<text x="43" y="162" fill="currentColor" font-weight="700">Hålla klustret aktuellt — Kubernetes, och OS:et under det</text>
<text x="43" y="178" fill="currentColor" fill-opacity=".62">Tre släpp om året, certifikat, noder, patchning — ett jobb i sig</text>
</g>
</svg>

Varje komponent ovan är gratis att ladda ner. **Ingen av dem är gratis att driva.** Kostnaden är inte licensen; det är integrationen, uppgraderingstrampkvarnen över ett dussin oberoende släppcykler, och att var och en av dem är någons söndag.

Den användbara upphandlingsfrågan är alltså inte *"vilken ingress-controller?"*. Den är:

> **Vilka av dessa nio uppgifter behåller vi, och vilka köper vi — och från hur många olika leverantörer?**

Den frågan har en budget kopplad till sig. *"Vilken ingress-controller"* har det inte.

## 4. Beslutet som avgör allt annat

Tar ni med er en enda sak från den här guiden, ta det här. Innan kategorin, innan kraven, innan någon leverantör ser ett dokument: besvara **två skilda frågor**:

1. **Var körs plattformen?**
2. **Hur mycket av den vill ni driva själva?**

Nästan alla slår ihop de här till en. Antagandet är att *moln* betyder att någon annan driftar den och *på egna servrar* betyder att ni gör det. Ingetdera stämmer, och att tro det är hur organisationer slutar med att köpa en driftmodell de inte valde.

### Var den körs

| Alternativ | Vad det är till för |
| --- | --- |
| **Era egna servrar** — ert datacenter eller colocation | Kontroll, förutsägbar kostnad, data som aldrig lämnar era väggar |
| **Er befintliga virtualisering** | Återanvända det ni har; ofta en mellanstation under en VMware-avveckling |
| **Dedikerade maskiner i europeisk molntjänst** | Ingen hårdvara att köpa, och en jurisdiktion ni kan skriva in i avtalet |
| **En hyperscaler** | Bekvämlighet och elasticitet, med en jurisdiktionsfråga ni ändå måste besvara |

### Hur mycket ni driver

| Nivå | Leverantören står för | Ni står för | Väcks 03:00 |
| --- | --- | --- | --- |
| **1 · Prenumeration** | Programvara, uppdateringar, säkerhetsfixar, support, dokumentation | All drift | Ni |
| **2 · Införande och överlämning** | Ovanstående, plus installation, integration med er identitet, nätverk och lagring, samt utbildning av ert team | Drift, från överlämningen och framåt | Ni |
| **3 · Samdriftad** | Ovanstående, plus uppgraderingar och patchning av plattformslagret | Era applikationer | Delat — definiera per lager |
| **4 · Helt driftad** | Ovanstående, plus drift av plattformen och hantering av dess incidenter | Era applikationer | Leverantören |


<svg viewBox="0 0 760 248" role="img" aria-label="Varje kombination av var plattformen körs och hur mycket ni driver går att köpa" style="width:100%;height:auto">
<g font-family="inherit">
<text x="186" y="14" fill="#f9a31a" font-size="10.5" font-weight="700" letter-spacing="1.2">HUR MYCKET NI DRIVER &#8594;</text>
<text x="14" y="14" fill="#f9a31a" font-size="10.5" font-weight="700" letter-spacing="1.2">VAR &#8595;</text>
<text x="196" y="34" fill="currentColor" fill-opacity=".75" font-size="11.5" font-weight="600">1 Prenumeration</text>
<text x="336" y="34" fill="currentColor" fill-opacity=".75" font-size="11.5" font-weight="600">2 Införande &amp; överlämning</text>
<text x="476" y="34" fill="currentColor" fill-opacity=".75" font-size="11.5" font-weight="600">3 Samdriftad</text>
<text x="616" y="34" fill="currentColor" fill-opacity=".75" font-size="11.5" font-weight="600">4 Helt driftad</text>
<text x="14" y="72" fill="currentColor" font-weight="600" font-size="12">Egna servrar</text>
<line x1="14" y1="82" x2="746" y2="82" stroke="currentColor" stroke-opacity=".12"/>
<circle cx="226" cy="67" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="366" cy="67" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="506" cy="67" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="646" cy="67" r="3.4" fill="currentColor" fill-opacity=".42"/>
<text x="14" y="116" fill="currentColor" font-weight="600" font-size="12">Er virtualisering</text>
<line x1="14" y1="126" x2="746" y2="126" stroke="currentColor" stroke-opacity=".12"/>
<circle cx="226" cy="111" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="366" cy="111" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="506" cy="111" r="3.4" fill="currentColor" fill-opacity=".42"/>
<circle cx="646" cy="111" r="3.4" fill="currentColor" fill-opacity=".42"/>
<text x="14" y="160" fill="currentColor" font-weight="600" font-size="12">Europeisk molntjänst</text>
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
<text x="14" y="240" fill="currentColor" fill-opacity=".62" font-size="11.5">Varje punkt går att köpa. Ringen är exemplet: nivå 2, i europeisk molntjänst.</text>
</g>
</svg>

**De två axlarna är oberoende av varandra.** Nivå 1 på er egen hårdvara, nivå 4 i europeisk molntjänst, nivå 2 hos en hyperscaler — alla är fullt normala, och varje kombination går att köpa. En leverantör som antyder något annat beskriver sin egen produkt, inte era alternativ.

> **Skriv den här meningen före allt annat**
> *"Vi vill ha nivå 2, på dedikerade maskiner i europeisk molntjänst, och gå över till nivå 1 när vårt team är utbildat."*
>
> Den enda meningen avgör CPV-kategorin, kravlistan, utvärderingsvikterna och avtalets form. Utan den svarar fyra anbudsgivare på fyra olika frågor, och ingen utvärderingsmodell kan jämföra dem rättvist.

Nivån ni väljer avgör också hur svårt det blir att lämna. Nivå 1 och 2 håller kunskapen inne i er organisation, så avvecklingen blir mest en kommersiell fråga. Nivå 4 flyttar kunskapen till leverantören, vilket är ett helt legitimt val — men prissätt avvecklingen i början, inte år tre. Se avsnitt 10.

För tydlighets skull: vi arbetar mest på nivå 1 och 2, och vi bedömer en leverans efter om er egen driftorganisation kan köra plattformen utan oss. Den slagsidan syns på sina ställen nedan — väg in den.

## 5. Fem öppna lager

En plattform som går att köpa och att lämna ser ut så här, nerifrån och upp:

| Lager | Vad det är |
| --- | --- |
| **Era appar** | I containrar. De virtuella maskiner som måste finnas kvar körs bredvid. |
| **Plattformslagret** | Åtta av de nio uppgifterna ovan: åtkomst, insyn, bygge, leverans, policy, publicering, kluster emellan, data. |
| **Kubernetes** | Standardversionen, med nätverk och lagring på plats. |
| **Operativsystem** | Ett OS enbart för Kubernetes — ingen SSH, hela systemet uppgraderas på en gång — som Talos Linux. |
| **Servrar** | Era egna, eller dedikerade maskiner i europeisk molntjänst. |


<svg viewBox="0 0 760 282" role="img" aria-label="Fem lager, från servrar längst ner till era appar högst upp" style="width:100%;height:auto">
<g font-size="12.5" font-family="inherit">
<rect x="20" y="10" width="720" height="44" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/><text x="38" y="30" fill="currentColor" font-weight="700">Era appar</text><text x="38" y="45" fill="currentColor" fill-opacity=".62" font-size="11.5">I containrar. De virtuella maskiner som måste finnas kvar körs bredvid.</text>
<rect x="20" y="62" width="720" height="44" rx="6" fill="#f9a31a" fill-opacity=".07" stroke="#f9a31a" stroke-opacity=".75"/><text x="38" y="82" fill="currentColor" font-weight="700">Plattformslagret</text><text x="38" y="97" fill="currentColor" fill-opacity=".62" font-size="11.5">Åtta av de nio uppgifterna ovan: åtkomst, insyn, bygge, leverans, policy, publicering, kluster emellan, data.</text>
<rect x="20" y="114" width="720" height="44" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/><text x="38" y="134" fill="currentColor" font-weight="700">Kubernetes</text><text x="38" y="149" fill="currentColor" fill-opacity=".62" font-size="11.5">Standardversionen, med nätverk och lagring på plats.</text>
<rect x="20" y="166" width="720" height="44" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/><text x="38" y="186" fill="currentColor" font-weight="700">Operativsystem</text><text x="38" y="201" fill="currentColor" fill-opacity=".62" font-size="11.5">Byggt enbart för Kubernetes — ingen SSH, uppgraderas i sin helhet.</text>
<rect x="20" y="218" width="720" height="44" rx="6" fill="none" stroke="currentColor" stroke-opacity=".35"/><text x="38" y="238" fill="currentColor" font-weight="700">Servrar</text><text x="38" y="253" fill="currentColor" fill-opacity=".62" font-size="11.5">Era egna, eller dedikerade maskiner i europeisk molntjänst.</text>
</g>
</svg>

Testet som betyder något är **utbytbarhet**. Är fyra av de fem lagren öppen källkod och standard innebär ett leverantörsbyte att ni byter ett lager, inte bygger om hela miljön. Fråga varje anbudsgivare, skriftligen:

1. Vilket av de här lagren är proprietärt hos er?
2. Om vi lämnar år tre — vilka lager behåller vi, och vilka måste vi ersätta?
3. Fungerar ert plattformslager på ett vanligt standardenligt kluster, eller bara på ert eget?

En leverantör som är bekväm med att vara utbytbar svarar snabbt på de här. Det är i sig en användbar signal.

## 6. Bestäm ansvarsfördelningen innan ni skriver krav

För varje uppgift måste exakt en part äga den. Skriv ner svaret **innan** ni skriver krav. "Delat ansvar" utan en rad-för-rad-uppdelning är den mest pålitliga källan till tvist efter tilldelning i plattformsavtal.

| Uppgift | Vi | Leverantören | Delat — definiera exakt hur |
| --- | --- | --- | --- |
| Klustrets livscykel och uppgraderingar | ☐ | ☐ | ☐ |
| Åtkomst och identitet | ☐ | ☐ | ☐ |
| Observerbarhet | ☐ | ☐ | ☐ |
| Bygge och leverans | ☐ | ☐ | ☐ |
| Säkerhetsskanning och policy | ☐ | ☐ | ☐ |
| Publicering och nätverk | ☐ | ☐ | ☐ |
| Lagring, datatjänster och backup | ☐ | ☐ | ☐ |
| Beredskap och incidenthantering | ☐ | ☐ | ☐ |

> **03:00-testet**
> Fråga för varje rad: klockan tre på natten en söndag — vem väcks, och vad är den personen avtalsmässigt skyldig att göra? Kan kravspecifikationen inte besvara det för en rad är den raden inte kravställd ännu.

Avsnitt 4 har redan avgjort det mesta av detta: nivån ni valde bestämmer vem som äger merparten av raderna. Kvar står **var hanteringsplanet körs** (leverantörens, dedikerat åt er i er jurisdiktion, eller ert eget datacenter), **vad som lämnar ert nät** och till vem, samt **vad som händer vid avveckling** — se avsnitt 10.

## 7. Krav som skiljer leverantörer åt

Ett krav som alla anbudsgivare kan svara "ja" på hjälper er inte att välja. De här gör det.

**Beskriv förmågor, inte produkter.** Skriv *"plattformen ska publicera en tjänst på ett DNS-namn med automatiskt förnyat TLS, utan manuella steg"*, inte *"ska använda nginx-ingress"*. Det senare utesluter bättre svar och åldras illa.

Krav värda att ange uttryckligen, eftersom de brukar förutsättas och ofta saknas:

- Plattformen körs på ett **standardenligt Kubernetes-kluster**, och leverantören anger vilken versionsspridning som stöds.
- Vanliga Kubernetes-manifest fungerar **utan leverantörens plattform installerad** — ingen proprietär resurstyp krävs för att driftsätta en vanlig applikation.
- Varje åtgärd leverantörens programvara utför i våra kluster **loggas där vi kan läsa den**, inifrån vårt eget kluster.
- Behörighetsnivån leverantörens komponenter kör med **väljs av oss vid installation**, och dokumenteras.
- Uppgraderingar av plattformslagret är **frikopplade** från uppgraderingar av Kubernetes självt.
- Komponenterna är öppen källkod, eller källkoden är deponerad — ange vilket, per komponent.
## 8. Upphandlingsvägar i Sverige

Endast som orientering. Stäm av tröskelvärden och förfarande med Upphandlingsmyndigheten eller er juristfunktion innan ni förlitar er på något här — belopp och tolkning förändras.

### Direktupphandling

Enligt LOU är direktupphandlingsgränsen **700 000 kronor exklusive moms** från 2026, oförändrad sedan 2022. Under den krävs ingen annonsering och inget anbudsförfarande. Köp från 100 000 kronor ska dokumenteras, och myndigheten ska ha egna riktlinjer för direktupphandling.

Det som oftast missas: **värdet beräknas för hela avtalstiden, inklusive optioner och förlängningar** — inte per år.

| Avtalets form | Totalt värde | Inom gränsen |
| --- | --- | --- |
| 3 år × 200 000 kr | 600 000 kr | Ja |
| 2 år × 300 000 kr | 600 000 kr | Ja |
| 3 år × 300 000 kr | 900 000 kr | Nej |
| 2 år × 250 000 kr + 2 års option | 1 000 000 kr | Nej — optioner räknas |

Att dela upp ett sammanhängande behov i flera små köp för att hamna under gränsen är inte tillåtet. Att börja med ett genuint mindre omfång — ett team, ett användningsfall, en avgränsad pilot — är ett helt vanligt och legitimt sätt att köpa.

### Ramavtal

Avrop från befintliga ramavtal hos Kammarkollegiet (staten) eller Adda (kommuner och regioner) är den vanliga vägen över gränsen. En leverantör som inte är part i ett ramavtal kan ofta ändå leverera som underleverantör till en som är — värt att fråga om, åt båda hållen.

### Marknadsdialog och RFI

Svensk upphandlingslagstiftning innehåller inga särskilda regler om dialog inför en upphandling, och den upphandlande myndigheten bestämmer själv formen. Att skicka ut en RFI före en upphandling är vanlig praxis och uppmuntras aktivt som ett sätt att förstå vad marknaden faktiskt kan leverera.

Om jävsfrågan: om likabehandlingsprincipen anses ha överträtts *får*, men måste inte, myndigheten utesluta en leverantör som deltagit i det förberedande arbetet. Leverantören ska då ges möjlighet att visa att konkurrensen inte snedvridits, och en konkurrerande leverantör kan inte framtvinga uteslutningen genom överprövning. I praktiken är dialog normalt och lågriskabelt — förutsatt att myndigheten inte låter en leverantör författa den kravspecifikation den sedan ska lämna anbud på.

> **Varför dialog spelar roll just här**
> Klassificeringsproblemet i avsnitt 1 uppstår nästan alltid under förberedelsen, genom att en tidigare kravspecifikation ärvs. En RFI kostar några timmar och är den billigaste försäkringen mot att skriva en kravmassa som er faktiska marknad inte kan svara på. De tre frågorna i avsnitt 5 går att skicka som de är.

## 9. Att utvärdera det som kommer in

Tre frågor skiljer ett verkligt svar från en broschyr.

**Be om uppgraderingshistorien, inte installationshistorien.** Vem som helst kan demonstrera en installation. Fråga i stället: vad hände de senaste tre gångerna Kubernetes släppte en delversion? Vem gjorde jobbet, hur lång tid tog det, och vad gick sönder?

**Fråga vem som gjort det, i er storlek, i er bransch.** Ställ sedan en enda fråga till referenserna: *vad fick ni göra själva som ni förväntade er att leverantören skulle göra?* Glappet mellan förväntan och avtal är där plattformsrelationer havererar.

**Prissätt treårssumman, inte licensen.** Licens eller prenumeration, införande, migrering, den interna tid som ändå krävs, och avvecklingen. En billig prenumeration kopplad till ett jobb ert team fortfarande gör är inte billig.

## 10. Avveckling och kontinuitet

Fråga innan ni skriver på, inte år tre:

- Om vi slutar betala — vad fortsätter att fungera? Kluster och arbetslaster bör fortsätta; hanteringsfunktioner kan sluta. Få det skriftligt.
- Vad måste vi ersätta, och vad är den realistiska arbetsinsatsen?
- Kan våra data och vår konfiguration exporteras i ett dokumenterat, icke-proprietärt format?
- Finns en definierad överlämningsperiod med leverantörens medverkan?

En leverantör vars svar är *"allt fortsätter att rulla, ni förlorar styrlagret, här är handboken"* erbjuder en genuint annan riskprofil än en som inte kan svara.

## Bilaga — checklistan på en sida

Ta med den här in i mötet.

**Före allt annat — de två axlarna**
- [ ] Var den körs är beslutat: egna servrar · egen virtualisering · europeisk molntjänst · hyperscaler
- [ ] Nivån är beslutad: 1 prenumeration · 2 införande och överlämning · 3 samdriftad · 4 helt driftad
- [ ] Meningen är nedskriven, och förankrad hos dem som faktiskt ska drifta
- [ ] Om nivån ska ändras över tid: vägen dit och vad som utlöser den står i avtalet

**Omfattning och ansvar**
- [ ] Klassat som tjänster (72xxx), produkter (48xxx) eller båda — och förankrat med upphandling
- [ ] Var och en av de nio uppgifterna har exakt en ägare
- [ ] 03:00-testet besvarat för varje rad
- [ ] Var hanteringsplanet körs är beslutat

**Plattform**
- [ ] Körs på ett standardenligt kluster; stödd versionsspridning angiven
- [ ] Vanliga manifest fungerar utan leverantörens lager installerat
- [ ] Plattformsuppgraderingar frikopplade från Kubernetes-uppgraderingar
- [ ] Komponenterna öppen källkod, eller källkod deponerad — angivet per komponent

**Drift**
- [ ] Beredskap, svarstider och eskalering definierade, med angivna tider
- [ ] Uppgraderingar: vem utför dem, i vilket fönster, med vilken återgång
- [ ] Backup och återläsning testade, inte bara konfigurerade

**Säkerhet och suveränitet**
- [ ] Leverantörens åtgärder i våra kluster loggade och läsbara för oss
- [ ] Behörighetsnivå vald av oss vid installation och dokumenterad
- [ ] Vad som lämnar vårt nät, vart, och under vems jurisdiktion

**Avveckling**
- [ ] Vad som fortsätter fungera om vi slutar betala — skriftligt
- [ ] Exportformat dokumenterade och icke-proprietära
- [ ] Överlämningsperiod och medverkan definierade

## Att prata med oss

Allt ovanstående går att använda utan oss, och vi ser hellre att ni gör det än att ni köper något som inte passar.

Hjälper det att testa ett utkast mot någon som svarar rakt, läser vi en kravlista och säger vilka krav som av misstag smalnar av ert fält, eller besvarar en RFI skriftligen i det format ni skickar den. Utan kostnad, och utan förväntan.

> **W3T AB** · org.nr 559324-8452  
> Kubernetes, DevOps och plattformsteknik · Sverige
>
> **E-post** [info@w3t.se](mailto:info@w3t.se)  
> **Webb** [w3t.se](https://w3t.se) · **Boka ett samtal** [w3t.se/book](https://w3t.se/book)  
> **LinkedIn** [linkedin.com/company/w3t](https://www.linkedin.com/company/w3t)

Jämför ni oss med andra: de tre frågorna i avsnitt 5 är de vi själva vill bli tillfrågade om. Ställ dem till oss också.
