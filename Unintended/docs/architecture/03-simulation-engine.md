# 03 · Simulatiemotor

**Ontwerpdoel** — Een speler moet kunnen reconstrueren hoe een keuze doorwerkt in de tijd. Een ontwikkelaar moet dezelfde situatie kunnen herhalen.

Beschrijf voor een spelregel de beginstand, het bevoegde besluit, de betrokken middelen, de reactie van andere partijen en het moment waarop een gevolg zichtbaar kan worden. Onderscheid wat direct verandert van wat pas later valt waar te nemen. Maak expliciet welke relaties aannames zijn.

## Gedachteproef met twee uitkomsten

Vergelijk twee situaties waarin de intake evenveel versnelt en alle overige omstandigheden op één punt na gelijk zijn.

| Beschikbaarheid van vervolgzorg | Te onderzoeken uitkomst |
| --- | --- |
| Er is ruimte voor extra instroom | Mensen kunnen eerder aan vervolgzorg beginnen. |
| Alle vervolgplekken zijn bezet | De wachtrij kan naar de volgende stap verschuiven. |

Het verschil toetst de verklaring. Wanneer de uitkomst in beide situaties vooraf vaststaat, kan de speler niet ontdekken wanneer de beperking ertoe doet.

## Controle bij latere implementatie

- Herhaal een keuze met dezelfde scenarioversie, beginstand, tijdsinvoer en eventuele toevalsseed. Vergelijk ook de tussenstappen.
- Verklaar waar ingezette capaciteit vandaan komt en voorkom dat dezelfde inzet dubbel wordt verwerkt.
- Controleer bij een onverwacht effect of een andere beslissing, een externe gebeurtenis of een meetkeuze het verschil verklaart.

Zie [theoriearchitectuur](05-theory-framework.md) voor de interpretatie en [scenarioarchitectuur](08-scenario-architecture.md) voor de invoer.
