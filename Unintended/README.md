# Unintended · Ontwikkelhandleiding

**Unintended** is de werknaam van het [simulatiespel over zorg in Middenwaard](../README.md). De applicatie toont voorlopig alleen het startscherm. De beschrijvingen hieronder geven aan waarvoor de lege spelmappen bedoeld zijn.

## Spelarchitectuur

Begin bij de [spelvisie en leesroute](docs/architecture/01-game-vision.md). De [theoriearchitectuur](docs/architecture/05-theory-framework.md) beschrijft de rol van de denkmodellen. De [ontwerpprincipes](docs/architecture/09-design-principles.md) helpen om een concrete opdracht te beoordelen.

## Mappenstructuur

```text
Unintended/
├── src/
│   ├── simulation/     Spelregels en berekeningen
│   ├── actors/         Organisaties en belangen
│   ├── agreements/     Afspraken volgens Ostrom
│   ├── scenarios/      Middenwaard
│   └── interface/      Speelscherm
├── tests/
├── AGENTS.md
└── README.md
```

## Lokaal ontwikkelen

Gebruik Node.js 24 en npm. Voer deze commando's in de map Unintended/ uit. Met nvm kun je hier eerst `nvm use` uitvoeren.

| Commando | Functie |
| --- | --- |
| `npm ci` | Installeert de versies uit het lockbestand |
| `npm run dev` | Start Vite op het lokale adres in de terminal |
| `npm test` | Draait de Vitest-tests eenmaal |
| `npm run typecheck` | Controleert TypeScript |
| `npm run build` | Controleert de types en maakt dist/ |
| `npm run preview` | Toont de laatst gemaakte productiebuild lokaal |
| `npm run check` | Draait de tests, typecontrole en productiebuild |

Stop de lokale server met Ctrl+C. Er zijn geen sleutels of externe diensten nodig. De mappen voor het spel zijn gereserveerd voor latere ontwikkeling. Het huidige startscherm bevat geen spelregels.

GitHub Actions voert bij een push naar main of een pull request een schone installatie en `npm run check` uit. Zie [de workflow](../.github/workflows/check.yml) en [werkafspraken](AGENTS.md).

## Ontwikkelproces

Zie de [pilotprocedure](docs/agent-pilot.md) voor de opdrachtcontrole, architectuurregels en resterende beheerstappen. `npm run check` voert ook de tegenproeven en de importcontrole uit. GitHub Actions draait op een pull request en op een push naar main.
