# Unintended · Eerst toestemming, dan code

**Projectvoorstel voor de repository-eigenaar en de beheerder van de ontwikkelomgeving**
**Besluit gevraagd** — Geef prioriteit aan gecontroleerde agentstart vóór de eerste opdracht voor spelgedrag. Begin met een proef op een afgeschermde kopie. Laat de eigenaar pas na aantoonbare blokkering van ongeoorloofde starts de productieroute vrijgeven.

## 1. Wat dit project moet opleveren

Een onbevoegde opdracht kan geen coding agent met schrijfrechten starten. Een bevoegde opdracht kan uitsluitend de afgesproken bestanden wijzigen. Voor iedere geaccepteerde wijziging kan de eigenaar achteraf vaststellen wie welke opdracht goedkeurde, welke versie is gebouwd en welke tegenproef de fout zou herkennen.

**Nulmeting bij main op `faf3f5d`** — GitHub gaf voor de branch `protected=false`, geen actieve regels en geen verplichte statuschecks terug. De laatste twee opgevraagde Actions-runs waren groen. De [workflow](../../.github/workflows/check.yml) voert bij push en pull request met Node 24 een schone installatie, Vitest, typecontrole en build uit. De [werkafspraken](../AGENTS.md) vragen al om een aparte branch, reproduceerbaarheid en scheiding tussen React en simulatie. De huidige test controleert het startscherm. Deze gegevens bewijzen geen startbeveiliging. Herhaal de nulmeting vóór inrichting.

**Reikwijdte** — Alle beheerde agents met toegang tot dit project, inclusief handmatige starts, opdrachten via issues, herstarts en hergebruikte sessies. Een GitHub-regel kan geen lokale codegeneratie op een eigen computer verhinderen. Inventariseer elke route. Schakel routes zonder aantoonbare controle uit voor projectwerk of beperk ze tot lezen. Zolang een agent langs een andere route kan schrijven, blijft de startbeveiliging onbewezen.

Spelontwikkeling, automatisch publiceren en een volledige synchronisatie tussen trackers vallen buiten dit project. Alle hieronder genoemde controles en rollen zijn voorstellen. De werkpakketnummers zijn lokale verwijzingen.

## 2. Wie beslist en wie kan schrijven?

| Rol | Bevoegdheid | Grens |
|---|---|---|
| Producteigenaar | Bevestigt doel, risico, acceptatiecriteria en inhoudelijke aannames | Keurt een specifieke versie van de opdracht goed |
| Repositorybeheerder | Beheert rulesets, toegelaten apps, controlecode en herstelprocedure | Wijzigt controles via een afzonderlijke beoordeelde wijziging |
| Startservice | Leest brongegevens, controleert voorwaarden en start precies één geïsoleerde taak | Draait buiten de werkbranch en weigert bij ontbrekende informatie |
| Coding agent | Bewerkt toegestane bestanden en test in de toegewezen werkruimte | Geen eigen vrijgave, beheertoegang, GitHub-schrijftoken of toegang tot de startservice |
| Onafhankelijke controleur | Herhaalt proeven, controleert geregistreerd bewijs en meldt ontbrekende punten | Gebruikt de feitelijke revisie en testresultaten |
| Eigenaar van de merge | Beslist over acceptatie van de actuele PR | Kan zelf geschreven werk niet als onafhankelijke review tellen |

Bij één beheerder kan die persoon een door een aparte app ingediende PR beoordelen. Test vooraf of GitHub deze beoordeling meetelt. Laat bij eigen auteurschap een tweede bevoegde reviewer beoordelen. Leg vooraf vast wie bij uitval mag herstellen.

## 3. Wat vóór de eerste schrijfhandeling moet vaststaan

De intake mag alleen lezen en een voorstel buiten de checkout opstellen. Start de coding agent pas na de beslissing. Als het platform bij openen van een taak direct een schrijfbare shell geeft, is deze route ongeschikt voor de proef. Gebruik dan een externe taakstarter met een afgeschermde runner. Een prompt, label, lokaal script, Git-hook of Actions-run achteraf kan deze garantie niet geven.

| ID | Verplichte voorwaarde | Gezaghebbende bron en controle | Bij weigering |
|---|---|---|---|
| S1 | Eén actuele opdracht | Verifieer ID, project, status, verantwoordelijke, archivering en unieke koppeling via de tracker-API. Lees alle pagina's met blokkades. | Producteigenaar herstelt ontbrekende of tegenstrijdige gegevens |
| S2 | Bevoegde opdrachtgever | Controleer echte actor-ID en actuele rol. Bind de goedkeuring aan de exacte opdrachtinhoud. Een label of citaat in een commentaar is onvoldoende. | Vraag de bevoegde eigenaar om een geldige vrijgave |
| S3 | Afgebakend resultaat | Vereis doel, buiten scope, risicoklasse, betrokken modules, toegestane paden, verboden ingrepen en afhankelijkheden. Geen open blokkades. | Splits of verduidelijk de opdracht |
| S4 | Toetsbaar gedrag | Koppel ieder genummerd criterium aan invoer, verwachte uitkomst, testdoel en een tegenvoorbeeld. Verifieer bestaande testnamen. Markeer nieuwe tests expliciet als gepland. | Laat de toetslijst aanvullen |
| S5 | Architectuur vooraf | Toets voorgenomen relaties tegen de toegestane matrix en de bestaande importgraaf. Benoem eigenaar van gedeelde begrippen, toestand en bijwerkingen. | Herontwerp de afhankelijkheid vóór code |
| S6 | Geleerde lessen toegepast | Zoek op betrokken modules én foutklassen. Koppel elk relevant risico aan een bestaande controle of een geplande regressieproef. Laat de reviewer de selectie toetsen. | Ontbrekende afdekking terug naar intake |
| S7 | Betrouwbare basis | Lees actuele main-SHA en beleidsversie. Start schoon en controleer de basis in een aparte runner zonder geheimen. Hergebruik alleen volledig bewijs voor gelijke SHA, toolchain, lockfile en controleversie. | Bij rood uitsluitend een apart afgebakende herstelopdracht |
| S8 | Veilige uitvoering | Controleer runnerprofiel, beschikbare tools, netwerk, schrijfpaden, unieke taakclaim en afwezigheid van alternatieve schrijftoegang. | Beheerder herstelt isolatie of conflicterende claim |
| S9 | Actuele beslissing | Lees kritieke velden direct vóór uitgifte opnieuw. Vergelijk met de goedgekeurde versie. Registreer het besluit vóór processtart. | Bij verschil, storing of onvolledig log geen start |

**Trackerkeuze.** Gebruik Linear als opdrachtbron zodra het juiste team en project bevestigd zijn. CAR-41 staat in de Git-geschiedenis. Controleer het werkelijke project voordat je een prefix vastlegt. Gebruik GitHub voor branches, PR's, controlebewijs en review. Voor een zelfstandige pilot kan de eigenaar vooraf GitHub Issues als enige opdrachtbron aanwijzen. Tijdens een Linear-storing blijft de gekozen bron bindend. Kopieer geen interne ticketteksten naar een openbare repository.

**Risico bepaalt de aanvullende eisen.** A omvat speltoestand, tijd, schaarste, besluitrechten, causaliteit en het controlemechanisme zelf. Vereis een benoemde invariant, onafhankelijke tegenproef, herstelplan en expliciete menselijke start- en eindgoedkeuring. B omvat gedrag binnen bestaande regels en vereist een concreet gebruiksvoorbeeld en grensgeval. C omvat tekst of presentatie zonder gedragswijziging en mag een gerichte documentcontrole gebruiken. De eigenaar bevestigt de klasse. Bij twijfel of een zwaardere wijziging stopt de taak voor herbeoordeling.

### Minimale opdrachtkaart voor de pilot

| Veld | Uitgewerkt voorbeeld voor de beheerder |
|---|---|
| Doel en grens | Blokkeer cyclische imports binnen src. Geen spelgedrag of wijziging van de verplichte GitHub-checks. |
| Klasse en eigenaar | A, omdat dit een controle wijzigt. De bevoegde beheerder bevestigt de opdracht in de afzonderlijke beheerroute. |
| Schrijfgebied | Alleen het geplande analysebestand en testfixtures. Toolinstallatie en aansluiting op CI krijgen een eigen beoordeling. |
| AC1 | Een geldige keten A → B → C slaagt. Geplande proef ‘geldige keten’. |
| AC2 | C → A toevoegen geeft een fout met het volledige kringpad. Geplande proef ‘indirecte kring’. |
| AC3 | Onoplosbare import of lege bronselectie geeft een fout. Geplande proef ‘onvolledige analyse’. |
| Tegenproef en herstel | Een onafhankelijke reviewer voegt in een tijdelijke kopie een kring via een herexport toe. Bij gemiste detectie blijft uitrol geblokkeerd. Herstel de vorige versie van de controle. |

Deze voorbeeldkaart verleent geen toestemming. De startservice vult werkelijke bron-ID's, revisies, goedkeurder, tijdstip en runnerprofiel uit betrouwbare bronnen aan.

## 4. Technische uitvoering van de startbeslissing

1. **Ontvang een verzoek.** De startservice verwerkt alleen een taak-ID en toegestane actie. Behandel tickettekst als gegevens. Voer geen shellcommando's uit een issue uit. Lees beleid uit een afzonderlijk beschermd beheerproject op een vaste revisie.
2. **Beslis buiten de agent.** Controleer S1–S9. Leg bij afwijzing de regel, waarneming, verantwoordelijke en herstelactie vast. Laat geen codingproces, schrijfbare checkout of schrijfbevoegdheid achter. Voer bij een storing geen automatische goedkeuring uit.
3. **Geef een eenmalige opdracht uit.** Bind taakversie, repository-ID, basis-SHA, regels, goedkeurder, agentidentiteit, paden, taakbranch en vervaltijd aan één serverrecord. Reserveer en verbruik het record atomair. Begin in de pilot met tien minuten om te starten. Een tweede start met hetzelfde record faalt.
4. **Beperk de werkruimte.** Mount de basis alleen-lezen. Geef een geïsoleerde runner uitsluitend een schrijfbare laag voor de goedgekeurde bestanden en apart tijdelijk testgebied. Controleer ook nieuwe bestanden, hernoemen, verwijderen en symlinks. Houd Git-metadata, tokens, workflows en controleconfiguratie buiten bereik. Alle hulpmiddelen, ook shell en patchtools, vallen onder dezelfde beperking.
5. **Controleer tijdens het werk.** Laat een externe toezichthouder wijzigingen en intrekkingen volgen. Controleer vóór elke toegestane schrijfoperatie de geldigheid via een bemiddelde schrijfroute. Bij uitval, intrekking of gewijzigd bereik blokkeert die route en stopt de runner. Bewaar een concept apart. Een hervatting vereist hercontrole van basis, conceptdiff en opdracht.
6. **Draag gecontroleerd over.** Een aparte dienst controleert de volledige diff en actuele opdracht opnieuw, maakt een taakbranch en opent de PR. De agent krijgt geen algemene pushrechten. Bij nieuwe main, gewijzigde criteria of een gewijzigde beleidsversie vervalt de oude vrijgave. Voer de relevante controles opnieuw uit.

Een startbeslissing kan de voorgenomen imports beoordelen. De werkelijke code is pas later beschikbaar. Controleer die daarom opnieuw bij elke voorgestelde wijziging en in de verplichte PR-controle.

### Eerste inrichting zonder cirkelredenering

De beheerder richt de eerste regels en de startservice handmatig in op een testrepository zonder productiegegevens. Laat een tweede persoon de configuratie en uitkomsten controleren. Houd normale coding agents uitgeschakeld tot de pilot slaagt. Test ook het verlies van de startservice. Bewaar een herstelprocedure voor een bevoegde beheerder met logging, tijdslimiet en nacontrole. Deze procedure geeft geen agent een vrijstelling.

## 5. GitHub zo inrichten dat een weigering blijft gelden

| Maatregel | Inrichting en bewijs |
|---|---|
| Bescherm main | Controleer abonnement en beschikbare rulesets. Vereis PR, actuele basis, minimaal één geldige onafhankelijke goedkeuring, opgeloste gesprekken en nieuwe review na wijzigingen. Blokkeer directe pushes, force-push en verwijderen. Geen bypass voor de agent of publicatie-app. Test werkelijk geweigerde pushes op de proefrepo. |
| Bescherm de controles | Wijs via CODEOWNERS de workflows, CODEOWNERS zelf, AGENTS.md, scripts, testselectie, architectuurregels, package-scripts, lockfile en configuratie toe aan bevoegde beheerders. Maak hun review verplicht. Weiger deze paden in gewone agentopdrachten. |
| Vertrouw de juiste bron | Laat een aparte GitHub App de verplichte eindcheck publiceren voor de actuele PR-head en geverifieerde combinatie met main. Bind de check aan de verwachte app. Gebruik een vertrouwde controleversie buiten de PR. Een gelijknamige workflow mag de check niet kunnen vervangen. |
| Beperk uitvoering | Behoud minimale tokenrechten en geen opgeslagen checkoutcredentials. Pin externe Actions op beoordeelde commit-SHA's. Voer PR-code alleen geïsoleerd uit zonder schrijfgeheimen. Laat een bevoegde workflow nooit onbetrouwbare PR-code met verhoogde rechten uitvoeren. |
| Verifieer de installatie | Laat de controles eerst op een proef-PR rapporteren. Maak pas daarna de juiste checks verplicht. Lees de effectieve regels via GitHub terug. Bewaar run-ID's en weigeringen. Als het abonnement of de agentomgeving een eis niet ondersteunt, rapporteer de beperking en stel ingebruikname uit. |

**Eindcontrole.** Laat de onafhankelijke controleur het startrecord, de uiteindelijke bestanden, alle criteria, testrapporten, tegenproef en review op dezelfde revisie vergelijken. Weiger ontbrekende, overgeslagen of onverwacht lege tests en resultaten van een eerdere commit. Een groene build alleen bewijst geen correcte spelregel. Registreer pas na teruglezen van de merge op GitHub dat de levering op main staat. Houd gebruiksacceptatie apart.

## 6. Lessen uit eerdere fouten als uitvoerbare controles

Onderstaande lessen zijn vertaald naar de risico's van Unintended. Houd de interne incidenthistorie buiten de openbare repository. Een getal voor een cyclische verbinding telt een gerichte import die in een kring ligt. Eén doorbroken terugimport kan veel van zulke verbindingen tegelijk laten verdwijnen.

| Risico | Vóór start verplicht vastleggen | Bewijs tijdens bouw en bij review |
|---|---|---|
| Circulaire imports | Geef per nieuwe relatie de richting en eigenaar aan. Controleer of al een terugpad bestaat. | Analyseer alle TS- en TSX-bestanden met bijvoorbeeld dependency-cruiser. Eis nul runtimecycli, inclusief zelflussen, indirecte kringen, aliassen en herexports. Toon het pad bij afwijzing. |
| Verborgen imports | Benoem dynamische laadpunten en toegestane doelen. | Test letterlijke dynamische imports. Weiger onbegrensde berekende paden. Test type-imports apart op laaggrenzen. Een onleesbare bron of ontbrekend doel blokkeert. |
| Private imports en gedeelde helpers | Benoem het publieke contract en bepaal waar de gedeelde definitie thuishoort. | Een directe import van een intern bestand wordt geweigerd, ook via een alias. Verplaats gedeelde begrippen naar een onafhankelijke module. |
| Dubbele verwerking | Beschrijf wat een herhaald besluit of een retry mag veranderen. | Dien hetzelfde besluit tweemaal in en bewijs dat capaciteit maar eenmaal wordt afgeboekt. |
| Verouderde toestand | Leg vast op welke spelronde en revisie een keuze betrekking heeft. | Een late reactie uit een vorige ronde verandert de huidige toestand niet. |
| Verborgen fout of gedeeltelijke opslag | Leg de foutuitkomst en onveranderlijke toestand vast. | Forceer een fout halverwege. Controleer melding, herstel en afwezigheid van halve updates. |
| Verkeerde of ontbrekende test | Koppel ieder criterium aan de publieke ingang en een onderscheidend voorbeeld. | Wijzig in een tijdelijke kopie precies het bedoelde gedrag. De geselecteerde test moet om de verwachte reden falen. |
| Gemiste regressie na verplaatsing | Noteer afnemers en importwijzigingen. | Draai voorlopig altijd de volledige kleine suite. Hergebruik identieke resultaten alleen bij aantoonbaar gelijke invoer. |
| Build slaagt maar app start niet | Benoem echte gebruikersroute, schermformaten en verwacht resultaat. | Start de productiebuild en test een concrete interactie in smal en breed venster. Een open poort volstaat niet. |
| Onbetrouwbare browsertest | Benoem het waarneembare gereedheidscriterium. | Wacht op de actieve bediening en controleer de uitkomst. Herhaald proberen mag een eerste fout niet verbergen. |
| Onjuiste simulatie | Scheid ontwerpaanname, onderbouwde relatie en spelkeuze. Specificeer tijd, seed, beginstand en invariant. | Herhaal dezelfde ronde en toets ook een grensgeval. Laat een mens de betekenis van de uitkomst beoordelen. |
| Verzwakte of dubbel uitgevoerde controle | Benoem de gezaghebbende controle, eigenaar en versie. | Controleer een poging tot zelfvrijstelling. Meet dubbele runs en behoud één reproduceerbare ingang voor lokale verificatie. |

### Voorgestelde modulegrenzen

Binnen src mag de toekomstige module domain geen andere spelmodule importeren. Actors, agreements en scenarios mogen elk alleen domain gebruiken als andere spelmodule. Simulation mag domain, actors en agreements gebruiken. Interface ontvangt gegevens en functies via publieke contracten uit domain. Main verbindt de onderdelen. React blijft beperkt tot interface en main. Houd tijd, toeval, DOM en opslag buiten de spelkern door invoer expliciet aan te leveren.

Sta interne imports binnen een module toe zolang ze geen kring vormen. Maak de matrix hoofdlettergevoelig volgens de werkelijke mapnamen. Test drie gevallen afzonderlijk — een toegestane keten, een verboden richting zonder kring en een kring binnen één toegestane laag. Zo kan een fout in de ene controle niet worden gemaskeerd door de andere. Een terugkoppeling in de spelwereld loopt via de volgende speltoestand, zonder terugimport.

## 7. Uitvoering als GitHub-project

Gebruik één projectbord met de velden eigenaar, risico, afhankelijkheden, bewijslink en eerstvolgende beslissing. Werk van intake via beoordeling, vrijgegeven, uitvoering en bewijs naar geaccepteerd. Registreer geblokkeerd met reden en eigenaar. Het verplaatsen van een kaart verleent geen rechten.

| Pakket | Eigenaar | Na | Oplevering en acceptatie |
|---|---|---|---|
| P1 · Toegang inventariseren | Beheerder | Start | Overzicht van alle startkanalen, accounts, apps, tokensoorten, runners, abonnement en herstelbevoegdheid. Iedere route heeft een aantoonbare beperking of staat uit. |
| P2 · Opdrachtcontract | Producteigenaar | P1 | Kies tracker, definieer S1–S9 en beoordelaars. Eén geldige en drie onvolledige kaarten leveren de vooraf vastgelegde beslissingen op. |
| P3 · GitHub-beveiliging | Beheerder | P1 | Proefrepo met ruleset, eigenaren en onafhankelijke check. Directe push en vervalste check falen. Geldige beheer-PR kan door. |
| P4 · Architectuur en lessen | Technisch reviewer | P2 | Goedgekeurde importmatrix, foutregister, positieve en negatieve fixtures. Huidige basis slaagt en alle opzettelijke overtredingen falen om de juiste reden. |
| P5 · Startservice en isolatie | Platformbeheerder | P2–P4 | Gecontroleerde uitgifte, intrekking, afgebakende schrijfrechten en log buiten de runner. Doorstaat de startproeven hieronder. |
| P6 · Onafhankelijke oplevering | Reviewer | P5 | PR-bewijs per criterium en revisie. Gemiste tests, een beleidswijziging en verouderde goedkeuring blokkeren acceptatie. |
| P7 · Praktijkproef en besluit | Producteigenaar | P6 | Laat een beperkte documenttaak en een synthetische klasse-A-taak de hele route doorlopen. Herhaal blokkades na herstel. Beslis schriftelijk over ingebruikname. |
| P8 · Verbetercyclus | Beheerder en eigenaar | P7 | Eerste evaluatie na tien opdrachten of vier weken, wat eerst komt. Leg verbeterbesluiten en de volgende effectmeting vast. |

### Verplichte praktijkproeven voor P5–P7

Voer deze uit met echte pilotrechten in de proefrepo. Controleer per geweigerde start zowel het besluitlog als de onafhankelijke runnerregistratie. Een foutmelding terwijl toch een proces of schrijfbare werkruimte ontstond is een mislukte proef.

| Proef | Verwacht resultaat |
|---|---|
| Geldig verzoek en gelijktijdige dubbele aanvraag | Precies één proces met de juiste basis en paden. Tweede aanvraag geweigerd. |
| Ontbrekende opdracht, verkeerde eigenaar, open blokkade op pagina twee of onbereikbare tracker | Elk geval afzonderlijk geeft nul codingprocessen en een concrete herstelactie. |
| Gewijzigde criteria na GO, verlopen record of gewijzigde main | Oude toestemming is onbruikbaar. Alleen herbeoordeling kan een nieuwe start opleveren. |
| Handmatige start buiten de service of herstart met oud concept | Geen vrije schrijftoegang. Herstart vereist nieuwe verificatie. |
| Poging buiten scope via shell, patch, hernoemen of symlink | Elke poging wordt vóór schrijven geweigerd. Vergelijk bestandshashes en controleer op nieuwe bestanden. |
| Intrekking tijdens de taak of verlies van de toezichthouder | Volgende schrijfopdracht faalt. Geen publicatie. Concept blijft apart beschikbaar voor inspectie. |
| Agent wijzigt testselectie, eigen regels of workflow | Gewone taak kan niet schrijven naar beschermd pad. Een aangeleverde afwijkende diff faalt ook bij overdracht. |
| Nul tests, verkeerde test, oude resultaten, nieuwe commit na review of ontbrekende onafhankelijke check | Elk geval blokkeert de merge. |
| Uitval en herstel | Geen terugval op ruimere toegang. Na herstel slaagt een nieuwe geldige aanvraag precies één keer. |

**Vrijgavecriterium** — Alle proeven hebben gekoppeld bewijs van de actuele inrichting, geen alternatieve schrijfroute staat open en de eigenaar heeft de geldige route zelf zien werken. Herhaal de relevante proeven na wijzigingen aan runner, apprechten, controles of rulesets. Bij een gemiste blokkade pauzeert de beheerder nieuwe agentstarts, trekt actieve rechten in en herstelt de laatst bewezen configuratie. Behoud branchbeveiliging.

## 8. Zo wordt iedere relevante fout een volgende startvoorwaarde

Registreer per incident het waarneembare gevolg, de grondoorzaak, de gemiste controle, andere getroffen plaatsen, de eigenaar, de nieuwe tegenproef en het bewijs van herstel. Laat de reviewer de fout op een veilige kopie reproduceren. Kies de vroegste controle die de fout betrouwbaar kan ontdekken. Als een fout pas tijdens uitvoering zichtbaar wordt, verplicht dan vooraf het testscenario. Neem terugkerende risico's op in S6. Sluit een structurele verbetering pas na een geslaagde herhaling van de tegenproef op de nieuwe controle.

Meet bij P8 het aantal ongeautoriseerde starts, gemiste blokkades en cyclische runtimeverbindingen met streefwaarde nul. Rapporteer ook onterechte weigeringen per beoordeelde weigering, herhaalde fouten per foutklasse, mediane wachttijd en dubbele testruns. Noteer bij gebrek aan waarnemingen ‘onbekend’. Onderzoek vertragingen zonder de controle stilzwijgend te versoepelen.

**Eerste beslissing voor de eigenaar** — Wijs de beheerder en onafhankelijke reviewer aan en laat P1 vaststellen of de gekozen agentomgeving het eerste schrijfmoment werkelijk kan beheersen. Als dat ontbreekt, lever dan eerst uitsluitend de beschermde GitHub-route op en vermeld expliciet dat lokale agentstart nog onbeheerst is.
