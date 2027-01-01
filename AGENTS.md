# Unintended

Lees [de werkafspraken](Unintended/AGENTS.md) vóór wijzigingen. Werk op een aparte branch en voer de controles uit vanuit Unintended met Node 24.

- Lees voor spelinhoud de [spelvisie en leesroute](Unintended/docs/architecture/01-game-vision.md). Houd de uitvoering binnen de goedgekeurde opdracht.
- Voor src en tests geldt de [opdrachtcontrole](Unintended/docs/agent-pilot.md). Gebruik de versie van main. Stop bij ontbrekende GO, mislukte intake of onbereikbare bronnen.
- Na een geldige GO van de eigenaar en een groene intake mag een cloud coding agent schrijven op `agent/<nummer>`, uitsluitend op de paden uit de opdracht. Publiceer nooit namens de eigenaar een GO voor eigen werk.
- Houd beheerwijzigingen aan workflows, scripts, configuratie en bevoegdheden gescheiden van productwijzigingen. Verander branchbescherming uitsluitend op expliciet verzoek van de eigenaar.
- Leg bij iedere structurele fout een tegenproef vast. Meld overgeslagen en mislukte controles in de PR.
