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

- Lees de [pilotprocedure](docs/agent-pilot.md). Gebruik de gecontroleerde versie van main en voer vanuit Unintended `npm run intake -- <nummer>` uit. Stop bij ontbrekende goedkeuring, onduidelijkheid of een mislukte controle.
- Intake alleen geeft geen schrijfrechten. Vereis ook een onafhankelijke, actuele vrijgave voor de afgebakende werkruimte. Meld een ontbrekende startservice. Keur nooit zelf een opdracht of tegenproef goed.
- Beperk een product-PR tot de vastgelegde bestanden op agent/<nummer>. Wijzig controlecode, CI, toegangsbeleid en afhankelijkheden uitsluitend via aparte beheeropdrachten.
- Controleer bij een fout de grondoorzaak, andere getroffen plaatsen en de gemiste controle. Leg een regressieproef vast en bewijs dat de oorspronkelijke fout wordt herkend.
