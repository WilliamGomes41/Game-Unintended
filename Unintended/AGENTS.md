# Werkafspraken voor Unintended

## Werkwijze

- Werk vanuit Unintended/ met Node.js 24 en npm. Lees de README en de afgesproken taak voordat je wijzigt.
- Beperk elke wijziging tot de gevraagde oplevering. De technische basis bevat alleen een startscherm. Voeg spelgedrag pas toe bij een afzonderlijke bouwopdracht.
- Houd de repository openbaar geschikt. Commit geen persoonsgegevens, interne documenten, testgegevens van echte spelers, tokens of lokale configuratie.
- Gebruik een aparte branch en beschrijf in de pull request wat is getest en wat nog openstaat.

## Spelontwerp

Lees bij spelwijzigingen de [ontwerpprincipes](docs/architecture/09-design-principles.md) en de relevante hoofdstukken uit de [leesroute](docs/architecture/01-game-vision.md). Ostrom bepaalt het bestuurlijke kader. Raadpleeg ook de [theoriearchitectuur](docs/architecture/05-theory-framework.md) voor verklaringen van gedrag en systeemeffecten. Behandel voorbeelden en uitgestelde modellen niet als bouwopdracht.

## Code

- Schrijf strikte TypeScript met kleine functies, expliciete domeintypen en beschrijvende namen. Gebruik Nederlandse teksten voor spelers.
- Houd React in src/interface en src/main.tsx. De simulatie mag geen React, browseropslag of DOM nodig hebben.
- Bewaar toekomstige scenariowaarden in src/scenarios. Houd beslisrechten van partijen in src/actors en voorwaarden voor gedeelde inzet in src/agreements.
- Laat de interface alleen keuzes doorgeven en de berekende uitkomst tonen. Gebruik reproduceerbare invoer voor tijd en toeval.
- Houd externe afhankelijkheden beperkt. Werk package-lock.json via npm bij en leg wijzigingen aan commando's in de README vast.

## Controle

Voeg bij gedragswijzigingen een gerichte Vitest-test toe of pas de relevante test aan. Voer npm run check uit. Test zichtbare wijzigingen ook in een smal en een breed browservenster. Rapporteer mislukkingen en onbeproefde aannames.

## Voor de eerste wijziging van src of tests

- Lees de [pilotprocedure](docs/agent-pilot.md). Gebruik de gecontroleerde versie van main. Stop bij ontbrekende GO, onduidelijkheid of een mislukte controle.
- De bouwagent zet de Agentopdracht klaar met het sjabloon en het label ready-for-agent. Alleen de eigenaar draait `npm run intake -- <nummer>` en plaatst `GO <vingerafdruk>`. Een STOP-commentaar trekt de GO in.
- Na een geldige GO en groene intake mag een cloud coding agent schrijven op `agent/<nummer>`, uitsluitend op de paden uit de opdracht. Keur nooit zelf een opdracht of tegenproef goed.
- De bouwagent controleert de PR: `npm run check` groen, alleen toegestane paden, harde regels gehouden, en in de PR staat wat getest is en wat openstaat. Alleen de eigenaar merget.
- Beperk een product-PR tot de vastgelegde bestanden op agent/<nummer>. Wijzig controlecode, CI, toegangsbeleid en afhankelijkheden uitsluitend via aparte beheeropdrachten.
- Controleer bij een fout de grondoorzaak, andere getroffen plaatsen en de gemiste controle. Leg een regressieproef vast en bewijs dat de oorspronkelijke fout wordt herkend.
