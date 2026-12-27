# 02 · Domeinarchitectuur

Een organisatie kan personeel beschikbaar hebben zonder bevoegd te zijn het elders in te zetten. Houd daarom drie vragen uit elkaar. Wat is beschikbaar? Wie mag erover beslissen? Wat gebeurt er na dat besluit?

| Verantwoordelijkheid | Plaats in de beoogde architectuur |
| --- | --- |
| Belangen, bevoegdheden en handelingsruimte van een organisatie | `src/actors/` |
| Voorwaarden voor gezamenlijke besluiten en gebruik van middelen | `src/agreements/` |
| Uitgangssituatie, missie en lokale omstandigheden | `src/scenarios/` |
| Verwerking van keuzes, tijd en gevolgen voor de speltoestand | `src/simulation/` |
| Keuzes aanbieden en berekende uitkomsten zichtbaar maken | `src/interface/` |

Een missie beschrijft wat spelers willen bereiken. Een indicator maakt één aspect daarvan waarneembaar. In het voorbeeld uit de [spelvisie](01-game-vision.md) kan de wachttijd vóór intake dalen terwijl de totale wachttijd gelijk blijft.

## Grenzen in de code

De simulatie verwerkt de wisselwerking tussen actoren en afspraken. Een reactie van een organisatie kan via de volgende speltoestand doorwerken op een eerdere keuze. Daarvoor hoeven modules elkaar niet terug te importeren.

De [importcontrole](../../scripts/architecture.mjs) staat een gedeelde laag `domain` toe voor onafhankelijke begrippen. Introduceer zo'n begrip pas als meerdere onderdelen dezelfde betekenis nodig hebben. Houd scenariowaarden uit de rekenregels en laat het scherm geen tweede versie van een berekening uitvoeren.
