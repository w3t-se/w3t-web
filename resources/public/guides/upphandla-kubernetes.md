## Vad det här är, och vem det är för

Den här guiden är för dig som ska köpa in eller kravställa en Kubernetes-plattform: IT-chefer, IT-arkitekter, upphandlare och de plattformsteam som ska leva med resultatet. Den är skriven för att användas direkt — checklistorna och frågorna i bilagorna är tänkta att kopieras rakt in i era egna dokument.

Den är medvetet leverantörsneutral. Ingen produkt rekommenderas, och varje krav som föreslås här kan uppfyllas av flera leverantörer, stora som små. W3T publicerar den för att dåligt avgränsade plattformsupphandlingar är dyra för alla inblandade, oss själva inräknade. Där svensk upphandlingsrätt nämns är det som orientering — stäm av detaljerna med Upphandlingsmyndigheten eller er egen juristfunktion.

> **Det vanligaste misstaget**
> En Kubernetes-plattform klassificeras som en virtualiseringsplattform. Kraven skrivs då kring hypervisor-funktioner och utvärderingen jämför leverantörer som säljer hypervisorer. Resultatet blir en kravspecifikation som ingen kan svara bra på, köpt av den som redan fanns på plats. Avsnitt 1 handlar om hur ni undviker det.

## 1. Klassificeringsproblemet

Kubernetes är inte en virtualiseringsplattform. Att klassificera den som en är det beslut som tyst avgör vem som kan vinna, långt innan någon leverantör ser era dokument.

### Varför klassificeringen avgör utfallet

En virtualiseringsplattform kör virtuella maskiner. Dess krav handlar om hypervisorer, värdar, kluster av värdar, livemigrering och VM-backup. De leverantörer som svarar på den kravspecifikationen säljer hypervisorer.

En Kubernetes-plattform kör applikationer. Dess krav handlar om schemaläggning av arbetslaster, nätverk och ingress, leveranskedjor, telemetri, datatjänster och vem som driftar alltihop. Nästan inga av hypervisor-kraven är tillämpliga, och de som är det passar dåligt.

Om ni lägger ett Kubernetes-behov i en virtualiseringskategori händer tre saker. Kravmassan ärvs från en tidigare hypervisor-upphandling. Utvärderingskriterierna premierar hypervisor-egenskaper. Och de leverantörer som bäst kan möta ert faktiska behov får låga poäng eller lämnar inget anbud alls.

> **Om marknadsläget just nu**
> Många organisationer ser över sitt virtualiseringsbestånd efter omfattande licensförändringar på den marknaden. Det är ett legitimt skäl att titta på containerplattformar — men en containerplattform är **inte** en rak ersättare för en hypervisor. Om ni gör båda sakerna: driv dem som två avgränsningar med två kravspecifikationer. Slår ni ihop dem får ni ett dokument som ingen av leverantörstyperna kan svara på.

### Vad ni ska kalla det i stället

Beskriv behovet som en applikationsplattform och driften av den. I praktiken betyder det att klassificera under IT-tjänster snarare än programvaruprodukter — vilket också stämmer med hur pengarna faktiskt kommer att användas: i de flesta plattformsupphandlingar är licensen en mindre del av treårskostnaden.

| Om ni klassificerar som… | Då får ni |
| --- | --- |
| **Virtualiseringsplattform** | Hypervisor-leverantörer, ärvda krav, ett licensformat avtal och en driftmodell som ni fortfarande måste lösa separat. |
| **Programvara och licenser** (CPV 48xxx) | Produktleverantörer. Rimligt om ni genuint bara vill ha en licens och tänker drifta allt själva. |
| **IT-tjänster, support och drift** (CPV 72xxx) | Leverantörer som levererar och driftar en plattform. Oftast rätt kategori, och den där specialiserade leverantörer kan konkurrera på sakliga meriter. |

Stäm av klassificeringen med er upphandlingsfunktion innan kravarbetet börjar. Att ändra den i efterhand är dyrt; att ändra den från början kostar ingenting.

## 2. Plattformens sex lager

"Kubernetes" i en kravspecifikation betyder oftast bara lager ett. Kostnaden, risken och diskussionerna finns i lager fyra till sex — och det är de lager som oftast utelämnas helt.

| Lager | Vad det omfattar |
| --- | --- |
| **L1 · Klustrets livscykel** | Installation, nodhantering, versionsuppgraderingar, certifikatsrotation, kapacitet. Kubernetes släpper ungefär tre versioner om året med cirka fjorton månaders patchstöd, så uppgraderingar är löpande arbete, inte ett projekt. |
| **L2 · Nätverk och ingress** | CNI, eventuellt service mesh, ingress eller Gateway API, DNS, TLS-certifikat, lastbalansering och anslutningar mellan kluster och till resten av IT-miljön. |
| **L3 · Observerbarhet** | Mätvärden, loggar, spår, dashboards, larm och lagringstider — samt vem som skriver och underhåller dem. Se avsnitt 5. |
| **L4 · Leverans och leveranskedja** | Bygge, containerregister, imagesignering, SBOM, sårbarhetsskanning, deploymekanism och GitOps. Antas ofta vara "redan löst", och är det ofta inte. |
| **L5 · Middleware och datatjänster** | Databaser, meddelandeköer, cachar, objektlagring, de operatorer som kör dem, och säkerhetskopiering och återläsning för var och en. Se avsnitt 6. |
| **L6 · Plattformsdrift** | Vem som har beredskap, svarstider, patchning, incidenthantering, genomförande av uppgraderingar, och servicenivåerna kring allt detta. |

### Bestäm ansvaret, lager för lager

För varje lager måste exakt en part äga ansvaret. Skriv ner svaret innan ni skriver krav. "Delat ansvar" utan en uppdelning rad för rad är den säkraste källan till tvist efter tilldelning.

| Lager | Vi äger | Leverantören äger | Delat — definiera exakt hur |
| --- | --- | --- | --- |
| L1 Klustrets livscykel | ☐ | ☐ | ☐ |
| L2 Nätverk, ingress | ☐ | ☐ | ☐ |
| L3 Observerbarhet | ☐ | ☐ | ☐ |
| L4 Leverans, leveranskedja | ☐ | ☐ | ☐ |
| L5 Middleware, data | ☐ | ☐ | ☐ |
| L6 Drift, beredskap | ☐ | ☐ | ☐ |

> **Ett användbart test**
> Fråga för varje lager: klockan 03:00 en söndag — vem väcks, och vad är den personen avtalsmässigt skyldig att göra? Kan kravspecifikationen inte svara på det för ett lager är det lagret inte kravställt ännu.

## 3. Åtta beslut innan ni skriver krav

Vart och ett av dem förändrar kravspecifikationen i grunden. Att avgöra dem först gör kravskrivandet till en kort övning; att lämna dem öppna ger ett långt dokument som inte går att utvärdera.

| # | Beslut | Varför det spelar roll |
| --- | --- | --- |
| 1 | **Var den körs** | Bare metal, er egen virtualisering, en svensk eller europeisk leverantör, eller en hyperscaler. Styr kostnad, suveränitet, latens och vilka leverantörer som är relevanta. |
| 2 | **Vem som driftar den** | Ert team med stöd från leverantören, leverantören helt, eller uppdelat per lager. Avgör om ni köper en produkt, en tjänst, eller båda. |
| 3 | **Vem som har beredskap** | Bemanningstider, svars- och åtgärdstider, och eskalering. Ett pris utan detta säger ingenting. |
| 4 | **Vilka lager som ingår** | Använd L1–L6-tabellen. Allt som utelämnas blir en obudgeterad intern kostnad. |
| 5 | **Datalagring och jurisdiktion** | Var applikationsdata, telemetri, säkerhetskopior och supportåtkomst finns — och under vilken lag. Telemetri förbises ofta och lämnar ofta landet. |
| 6 | **Uppgraderingstakt och ansvar** | Vem som genomför uppgraderingar, inom vilket fönster efter release, med vilken återgång och vilken testmiljö. |
| 7 | **Avvecklingsplan** | Vad ni behåller, vad ni kan exportera, hur leverantörens komponenter tas bort, och vem som betalar. Se avsnitt 10. |
| 8 | **Vad som räknas som framgång** | Formulera servicemål för applikationerna på plattformen, inte en procentsats för plattformen i sig. Ett kluster kan vara fullkomligt friskt medan ingenting går att driftsätta. |

> **Om tillgänglighetssiffror**
> En tillgänglighetsprocent för "plattformen" är lätt att skriva och nästan omöjlig att använda. En leverantör kan klara 99,9 % medan driftsättningar misslyckas hela veckan. Välj hellre mål som beskriver vad plattformen är till för: tid att driftsätta en ändring, tid att återställa en namnrymd, tid att sätta upp en ny miljö, tid från larm till kvittens.

## 4. Krav som skiljer leverantörer åt

Ett bra krav skiljer leverantörer åt efter hur väl de skulle tjäna er. Ett dåligt skiljer dem åt efter storlek. Båda krymper fältet — bara det ena förbättrar utfallet.

**Säger er något**

- Visa en uppgradering mellan minorversioner i ett testkluster, med återgång
- Visa revisionsspåret för allt er programvara gjorde i ett kluster förra månaden
- Ta fram en SBOM för varje komponent ni installerar
- Återläs en utpekad arbetslast från säkerhetskopia, tidtaget, inför oss
- Gå igenom er senaste kundincident: upptäckt, orsak, åtgärd, förebyggande
- Genomför den dokumenterade avinstallationen och visa klustret efteråt
- Namnge de personer som skulle ha beredskap och deras eskaleringsväg

**Krymper bara fältet**

- Minsta omsättning eller antal anställda utan koppling till leveransrisk
- Referenskunder över en godtyckligt satt storlek
- Namngivna produkter i stället för den förmåga de ger
- Certifieringar som anges utan det omfång de täcker
- "Marknadsledande", "enterprise-klass" och liknande okontrollerbara omdömen
- Antal år i branschen som mått på kompetens
- Funktionslistor avskrivna från en enskild leverantörs produktblad

> **Begär en demonstration, inte en beskrivning**
> Det starkaste krav ni kan skriva är ett som leverantören måste utföra snarare än beskriva. En manusstyrd tvåtimmarsövning i en engångsmiljö skiljer leverantörer åt långt bättre än fyrtio sidor text, är lika öppen för alla anbudsgivare, och är billig att utvärdera eftersom ni tittar i stället för att läsa. Håll den identisk för varje leverantör, ge samma förberedelsetid, och poängsätt mot kriterier som publicerats i förväg.

### Beskriv förmågor, inte produkter

| I stället för | Skriv |
| --- | --- |
| "Ska använda *[namngiven ingress-produkt]*" | "Ska exponera HTTP-tjänster via en standardbaserad ingress som fortsätter fungera om leverantörens komponenter tas bort" |
| "Ska innehålla *[namngiven övervakningssvit]*" | "Ska tillhandahålla mätvärden, loggar och spår med definierade lagringstider, och tillåta export av all telemetri i ett öppet format" |
| "Ska stödja *[namngiven CI-produkt]*" | "Ska bygga och driftsätta från våra Git-repositorier utan att uppgifter till våra molnkonton lämnar vår kontroll" |

## 5. Observerbarhet

Observerbarhet är där plattformsbudgetar oftast spricker, eftersom kostnaden drivs av datavolym — som ingen uppskattar innan avtalet skrivs under.

| # | Punkt | Vad ni ska ange |
| --- | --- | --- |
| 1 | **Lagringstid för mätvärden** | Hur länge, i vilken upplösning, och om äldre data glesas ut eller raderas. |
| 2 | **Kardinalitetsgränser** | Den praktiska gränsen för antal distinkta tidsserier, och vad som händer när den nås. Detta är den vanligaste orsaken till oväntad kostnad och till avbrott i själva övervakningssystemet. |
| 3 | **Loggars lagringstid och nivåer** | Sökbar period, arkivperiod, och tiden att hämta tillbaka från arkiv. |
| 4 | **Spår** | Om de krävs, samplingsgrad och lagringstid. |
| 5 | **Vem som skriver dashboards och larm** | Vad leverantören levererar som grund, vad ert team lägger till, och vem som underhåller vad över tid. |
| 6 | **Ägarskap och export av telemetri** | Kan ni exportera allt, i öppet format, när som helst, utan kostnad? Om inte är ni inlåsta via era data, oavsett vad licensen säger. |
| 7 | **Kostnadsmodell** | Per värd, per inmatad GB, per tidsserie, eller fast. Begär kostnaden vid er nuvarande volym *och* vid tre gånger den volymen. |

> **Frågan som de flesta upphandlingar glömmer**
> När en driftsättning gör något sämre — hur visar plattformen det för oss? Dashboards visar att ett mätvärde ändrades. De kopplar sällan en förändring till en release. Be varje leverantör demonstrera, på verkliga eller realistiska data, hur de skulle fastställa om en viss utrullning orsakade en viss försämring — och hur säkert det svaret är.

### Jurisdiktion

Telemetri är data. Loggar innehåller rutinmässigt identifierare, anropsvägar, user agents och ibland personuppgifter. Om plattformens krav på datalagring är Sverige eller EU gäller det kravet även telemetri och säkerhetskopior — och i många molnbaserade övervakningsprodukter är det just den delen som lämnar landet. Fråga uttryckligen var mätvärden, loggar och spår lagras och behandlas, och under vilken jurisdiktion den lagrande parten står.

## 6. Middleware och datatjänster

Databaser, köer och cachar är där "det löser vi sedan" blir ett driftavbrott. Bestäm modellen före tilldelning.

| Modell | Vad den innebär | Överväg när |
| --- | --- | --- |
| **I klustret, operatorstyrd** | Databasen körs som arbetslaster i Kubernetes, hanterad av en operator. | Ni vill ha en driftmodell och full kontroll över placering. Kräver verklig kompetens i just den operatorn. |
| **Extern hanterad tjänst** | Leverantören kör den; plattformen ansluter till den. | Ni vill bli av med driftbördan och accepterar leverantörens jurisdiktion och prissättning. |
| **Externt i egen drift** | Befintligt databasbestånd, oförändrat, utanför plattformen. | Ni har redan DBA:er och ett fungerande bestånd. Ofta den startpunkt som bär lägst risk. |

### Krav värda att ange uttryckligen

- [ ] För varje datatjänst: vilken modell, och vem som äger den enligt L1–L6-tabellen
- [ ] Frekvens och lagringstid för säkerhetskopior, och var de lagras geografiskt
- [ ] **En återläsning som faktiskt har genomförts och tidtagits** — fråga efter datumet för den senast testade återläsningen, inte efter policyn
- [ ] Mål för återställningspunkt och återställningstid, per tjänst, inte för plattformen som helhet
- [ ] Ansvar för versionsuppgradering av varje datatjänst
- [ ] Beteende vid nodtömning och klusteruppgradering för tillståndsbärande arbetslaster
- [ ] Om operatorn är öppen källkod, och vad som händer om leverantören slutar stödja den

> **Tillståndsbärande arbetslaster förtjänar ett eget stycke**
> De flesta kravspecifikationer behandlar alla arbetslaster lika. Tillståndsbärande är inte lika: de begränsar uppgraderingar, försvårar nodunderhåll, och är skälet till att de flesta plattformsmigreringar tar längre tid än planerat. Namnge dem, räkna dem, och ange policy för var och en.

## 7. Säkerhet, suveränitet och spårbarhet

Varje leverantör som installerar programvara i ert kluster begär en nivå av åtkomst som är värd att kravställa exakt. Frågorna nedan kan besvaras av varje kompetent leverantör, och svaren skiljer sig skarpt åt.

### Vad leverantörens programvara får göra i ert kluster

- [ ] Vilka Kubernetes-behörigheter har den, och går det att välja en mer begränsad behörighetsprofil vid installation?
- [ ] Skapar eller ändrar den RBAC-regler, custom resource definitions eller admission webhooks? En komponent som skriver admission webhooks kan läsa allt som appliceras i klustret.
- [ ] Rör den systemnamnrymder?
- [ ] Finns det en notering, läsbar för oss inne i vårt eget kluster, över varje åtgärd leverantörens kontrollplan har utfört?
- [ ] Tar komponenten emot inkommande anslutningar, eller upprättar den bara utgående? Enbart utgående innebär att inga portar behöver öppnas i er perimeter.
- [ ] Vilka uppgifter till våra miljöer innehar leverantören, och kan arkitekturen undvika att inneha några alls?
- [ ] Finns en dokumenterad och testad avinstallation, och vad återstår efteråt?

### Leveranskedja

- [ ] SBOM per komponent, i ett standardformat
- [ ] Signerade containerimages och en dokumenterad verifieringsmetod
- [ ] Angiven tid till patch för kritiska sårbarheter, med en aviseringsväg
- [ ] Ursprung för basimages och hur ofta de uppdateras

### Suveränitet

Om data måste stanna i Sverige eller EU: ange det en gång och tillämpa det konsekvent på applikationsdata, telemetri, säkerhetskopior och **supportåtkomst**. Supportåtkomst är den som oftast missas: en plattform som i sin helhet driftas i Sverige, men supportas av ingenjörer på annat håll som kan läsa produktionsdata, uppfyller kanske inte det krav ni trodde att ni skrivit.

> **Begär svaret skriftligt, per komponent**
> En leverantör som inte kan ta fram ett kort och konkret dokument som beskriver exakt vad deras programvara gör inne i ert kluster berättar något användbart. En leverantör som kan ta fram det på en dag berättar också något användbart.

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
> Klassificeringsproblemet i avsnitt 1 uppstår nästan alltid under förberedelsen, genom att en tidigare kravspecifikation ärvs. En RFI kostar några timmar och är den billigaste försäkringen mot att skriva en kravmassa som er faktiska marknad inte kan svara på. Bilaga B är en frågeuppsättning ni kan skicka som den är.

## 9. Utvärderingsmodell

Vikta det ni kan verifiera. Att vikta det ni bara kan läsa belönar den som skriver bäst anbud, vilket inte är samma sak som den som driftar bäst plattform.

| Kriterium | Vikt | Verifieras genom |
| --- | --- | --- |
| **Demonstrerad förmåga** | 30 % | Den manusstyrda övningen i avsnitt 4 |
| **Driftmodell och servicenivåer** | 20 % | Namngivna roller, bemanningstider, svarstider, eskalering |
| **Total treårskostnad** | 20 % | Kostnadsmallen i avsnitt 11 |
| **Säkerhet och spårbarhet** | 15 % | Skriftliga svar per komponent, avsnitt 7 |
| **Avveckling och kontinuitet** | 10 % | Genomförd avinstallation, avsnitt 10 |
| **Referenser** | 5 % | Samtal med namngivna ingenjörer, inte logotyper |

Justera balansen efter er situation, men behåll demonstrerad förmåga som den enskilt största delen. Det är det enda kriteriet som är svårt att överdriva i skrift.

### Referenstagning som ger något

Be att få tala med en ingenjör som driftar plattformen dagligen, inte med chefen som skrev under avtalet. Tre frågor gör det mesta av arbetet:

- Vad gick sönder, och hur fick ni reda på det?
- Vad tog längre tid än leverantören sa att det skulle ta?
- Om ni skulle köpa igen — vad skulle ni kravställa annorlunda?

> **Anpassa processen till köpet**
> En pilot inom direktupphandlingsgränsen behöver ingen hundrasidig kravspecifikation och ingen sexmånaders utvärdering. En sida omfattning, L1–L6-tabellen, en tvåtimmars demonstration och en kostnadsmall är en proportionerlig och försvarbar process — och den ger er drifterfarenhet, vilket är värt mer än ännu en runda dokumentgranskning.

## 10. Avveckling och kontinuitet

Kontinuitetsrisk är verklig, och den är inte begränsad till små leverantörer. Stora leverantörer lägger ned produkter, ändrar licensmodeller och blir uppköpta. Skyddet är detsamma i samtliga fall: gör avvecklingen till ett testat förfarande i stället för en avtalsklausul.

| # | Åtgärd | Vad ni ska kräva |
| --- | --- | --- |
| 1 | **Körs i er egen infrastruktur** | När plattformen körs på hårdvara eller konton ni kontrollerar blir en leverantörskonkurs ett supportproblem i stället för ett driftavbrott. |
| 2 | **Källkodsdeponering** | Deponering hos tredje part, som frisläpps vid definierade händelser — obestånd, nedläggning, ihållande avtalsbrott. Billigt, och det stänger kontinuitetsinvändningen skriftligt. |
| 3 | **Öppna standarder i botten** | Standardresurser i Kubernetes, så att konfigurationen förblir giltig om leverantörens komponenter tas bort. Proprietära resurstyper är den svåraste formen av inlåsning att ta sig ur. |
| 4 | **Dokumenterad avinstallation** | Ett skriftligt förfarande för att ta bort varje leverantörskomponent, och en redogörelse för vad som återstår efteråt. |
| 5 | **Dataexport** | All konfiguration, telemetri och applikationsdata exporterbar i öppna format, när som helst, utan extra kostnad. |
| 6 | **Avveckling testad under avtalstiden** | Kräv den en gång i en testmiljö under avtalstiden, inte vid slutet. Ett förfarande som aldrig genomförts är en hypotes. |

> **Så här utvärderar ni också en specialist rättvist**
> Upphandling använder ofta leverantörens storlek som mått på kontinuitetsrisk. Det är ett dåligt mått, och det utesluter de leverantörer som sannolikt har djupast kompetens inom ett smalt område. De sex åtgärderna ovan mäter risken direkt i stället — och en liten leverantör vars produkt körs i er infrastruktur, på öppna standarder, med deponering och en testad avinstallation, kan innebära lägre kontinuitetsrisk än en stor vars molntjänst ni inte kan drifta utan.

## 11. Kostnad över tre år

Begär kostnaden i samma form av varje leverantör, annars går de inte att jämföra. Den här mallen räcker oftast.

| Kostnadspost | År 1 | År 2 | År 3 | Totalt |
| --- | --- | --- | --- | --- |
| Licens eller prenumeration | | | | |
| Drift och support | | | | |
| Infrastruktur (om leverantören tillhandahåller) | | | | |
| Observerbarhet — vid nuvarande volym | | | | |
| Observerbarhet — vid 3× volym | | | | |
| Datautflöde och överföring | | | | |
| Migrering och införande | | | | |
| Utbildning | | | | |
| Avveckling och datauttag | | | | |
| **Egen intern arbetsinsats (era egna årsarbetskrafter)** | | | | |
| **Total ägandekostnad** | | | | |

### Tre frågor att bifoga

- **Vad är prissättningens enhet, och vad händer när vi dubblar?** Per kärna, per socket, per nod, per GB och per kluster beter sig mycket olika när ni växer. Förändrade prismodeller på angränsande marknader har gett vissa kunder ökningar i storleksordningar.
- **Vad ingår inte?** Begär undantagslistan uttryckligen. Den är oftast mer upplysande än listan över vad som ingår.
- **Hur fungerar förlängningen?** Sätt tak för höjningar, annars har ni avtalat ett pris för år ett och en okänd siffra från år fyra.

> **Räkna med er egen insats**
> Sista raden spelar roll. En billigare plattform som förbrukar två av era ingenjörer är dyrare än en dyrare som inte förbrukar någon. De flesta jämförelser utelämnar intern kostnad helt, vilket systematiskt gynnar det alternativ som skjuter tillbaka arbete på er.

## Bilaga A — kravchecklista

Kopiera in i er kravspecifikation och stryk det som inte är tillämpligt. Formulerad som förmågor, så att flera leverantörer kan svara.

### Omfattning och ansvar

- [ ] Ansvar angivet för vart och ett av lagren L1–L6
- [ ] Bemanningstider för drift, svars- och åtgärdstider, eskaleringsväg
- [ ] Servicemål uttryckta som utfall (tid att driftsätta, tid att återställa), inte enbart plattformens upptid
- [ ] Namngivna miljöer som ingår, med sitt syfte

### Plattform

- [ ] Vilka Kubernetes-versioner som stöds och uppgraderingsfönster efter uppströms release
- [ ] Uppgraderingsförfarande, inklusive återgång och testmiljö
- [ ] Ingress via standardbaserade resurser som förblir giltiga utan leverantörens komponenter
- [ ] Anslutning mellan kluster, om det krävs, med krypteringsmodellen angiven
- [ ] Ansvar för nodhantering och kapacitetsplanering

### Leverans

- [ ] Bygge och driftsättning från våra Git-repositorier
- [ ] Var byggarbetslaster körs, och vilka uppgifter som lämnar vår kontroll
- [ ] Containerregister, imagesignering och verifiering
- [ ] SBOM per komponent i ett standardformat

### Observerbarhet

- [ ] Lagringstid och upplösning för mätvärden; kardinalitetsgräns och beteende vid överskridande
- [ ] Loggars lagringstid, sökbar och arkiverad nivå, hämtningstid från arkiv
- [ ] Spår: krävs eller inte, sampling, lagringstid
- [ ] Vilka dashboards och larm som levereras som grund, och underhållsansvar
- [ ] Fullständig export av telemetri i öppna format, när som helst, utan kostnad
- [ ] Demonstrerad metod för att koppla en driftsättning till en förändring i tjänstens beteende
- [ ] Lagrings- och behandlingsplats för all telemetri

### Datatjänster

- [ ] Vald modell per tjänst: i klustret, extern hanterad, externt i egen drift
- [ ] Frekvens, lagringstid och geografisk placering för säkerhetskopior
- [ ] Datum för den senast testade återläsningen
- [ ] Mål för återställningspunkt och återställningstid per tjänst
- [ ] Tillståndsbärande arbetslasters beteende vid nodtömning och klusteruppgradering

### Säkerhet och spårbarhet

- [ ] Behörigheter för varje leverantörskomponent; begränsad profil valbar vid installation
- [ ] Redogörelse för skapande eller ändring av RBAC, CRD:er och admission webhooks
- [ ] Revisionsspår över leverantörens kontrollplansåtgärder, läsbart inne i vårt kluster
- [ ] Om inkommande anslutningar krävs, eller enbart utgående
- [ ] Vilka uppgifter till våra miljöer leverantören innehar
- [ ] Tid till patch för kritiska sårbarheter, och aviseringsväg
- [ ] Krav på datalagring tillämpat på applikationsdata, telemetri, säkerhetskopior och supportåtkomst

### Kontinuitet och avveckling

- [ ] Källkodsdeponering med definierade frisläppningshändelser
- [ ] Dokumenterad avinstallation och vad som återstår
- [ ] Avveckling genomförd en gång i testmiljö under avtalstiden
- [ ] Dataexport i öppna format utan extra kostnad
- [ ] Treårskostnad enligt mallen i avsnitt 11, inklusive vår egen interna insats

## Bilaga B — frågor för RFI

Skicka innan ni skriver krav. Be om korta svar — två sidor totalt räcker, och en begränsning förbättrar svaren.

1. Givet den beskrivna omfattningen, hur skulle ni dela upp ansvaret över klustrets livscykel, nätverk, observerbarhet, leverans, datatjänster och drift? Vilken uppdelning rekommenderar ni, och varför?
2. Vilka delar av det här behovet anser ni passar dåligt på en containerplattform, och vad skulle ni göra med dem i stället?
3. Vad skulle ni uppskatta att det här kostar över tre år, översiktligt, och vilken faktor driver kostnaden mest?
4. Hur ser er uppgraderingsmodell ut? Hur lång tid efter en uppströms Kubernetes-release skulle vi vara uppgraderade, och vem genomför den?
5. Vad gör er programvara inne i vårt kluster — behörigheter, resurstyper som skapas, systemnamnrymder som berörs, inkommande anslutningar som krävs?
6. Hur lagras telemetri, var, och hur skulle vi exportera allt om vi lämnade?
7. Hur skulle ni demonstrera om en viss driftsättning orsakade en viss förändring i tjänstens beteende?
8. Beskriv er avinstallation och vad som återstår i klustret efteråt.
9. Vilket kontinuitetsskydd erbjuder ni — deponering, tillgång till källkod, möjlighet att drifta utan er?
10. Vad skulle ni behöva av oss för att lyckas, och vad går oftast fel i projekt som det här?
11. Vilket krav skulle, om vi skrev det, i onödan utestänga kompetenta leverantörer från att lämna anbud?

> **Fråga 11 är den viktiga**
> Den kostar ingenting, och den är det snabbaste sättet att upptäcka att ett krav som ärvts från en tidigare kravspecifikation tyst har eliminerat större delen av er marknad.
