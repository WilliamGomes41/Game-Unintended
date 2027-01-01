# Beheer van de pilot

[Voortgang en open beslissingen](https://github.com/WilliamGomes41/Game-Unintended/issues/2)

Deze pilot gebruikt GitHub Issues en product-PR's. De bouwagent zet een Agentopdracht klaar. Alleen de eigenaar plaatst een GO. Na een geldige GO en groene intake mag een cloud coding agent schrijven op `agent/<nummer>`, uitsluitend op de paden uit de opdracht. Gebruik voor beheerwijzigingen een aparte beheerbranch. De PR-intake gebruikt de code van main.

## Opdracht voorbereiden

De workflow **Opdrachtcontrole** draait op main bij het label ready-for-agent, bij relevante issuewijzigingen en bij reacties van de eigenaar. Je kunt hem ook vanuit Actions starten met het issuenummer. Open de run voor de vingerafdruk en de uitslag. Een ontbrekende GO geeft bewust een rode controle. Deze workflow heeft uitsluitend leesrechten en start geen agent. Herhaal de controle na wijzigingen aan gekoppelde blokkades.

1. Werk met Node 24, Git en een geauthenticeerde GitHub CLI met leesrechten voor inhoud, checks en issues. Gebruik een schone, actuele checkout van main. Draai in Unintended eerst `npm ci` en `npm run check`.
2. De bouwagent maakt een GitHub-issue met het sjabloon Agentopdracht. Bewaar uitsluitend geldige JSON in de beschrijving. Benoem precies één verantwoordelijke en registreer blokkades ook via de GitHub-relatie. Voeg het label ready-for-agent toe voor de intake. Gebruik geen interne gegevens.
3. Vul base met de volledige SHA van main. Gebruik A voor spelregels en B voor overig gedrag. Noteer concrete bestandspaden relatief aan Unintended, bijvoorbeeld `src/interface/App.tsx`. Geef nieuwe relaties als paren op, bijvoorbeeld `[["src/actors/team.ts","src/domain/team.ts"]]`. Gebruik lege lijsten als er geen nieuwe relaties of blokkades zijn. Benoem bij ieder criterium het testdoel en de tegenproef. Vermeld of de test nog gepland is.
4. De eigenaar draait `npm run intake -- 123` met het werkelijke nummer. De eerste uitvoering zonder goedkeuring toont na lokale kaartcontrole een vingerafdruk en stopt. De eigenaar beoordeelt de kaart en berekent de vingerafdruk zelf op de vertrouwde basis. Alleen de eigenaar plaatst een nieuw commentaar met exact `GO <vingerafdruk>`. Plaats een nieuwe `STOP` om in te trekken. Bewerk of verwijder geen beslissingen.
5. Herhaal de intake. De controle leest de GitHub-blokkades, de laatste beslissing van het eigenaarsaccount, de basischeck en de actuele opdracht opnieuw. Gewijzigde inhoud vereist nieuwe goedkeuring. Nieuwe main vereist een bijgewerkte opdracht.
6. Na een geldige GO en groene intake mag een cloud coding agent starten op `agent/123`, uitsluitend op de paden uit de opdracht. De PR-controle vergelijkt alle paden met de opdracht. De bouwagent controleert de PR: `npm run check` groen, alleen toegestane paden, harde regels gehouden, en in de PR staat wat getest is en wat openstaat. Alleen de eigenaar merget. Verandert een issue na een groene PR, dan moet de beheerder vóór merge de intake opnieuw laten uitvoeren. Issuewijzigingen trekken een groene GitHub-check niet automatisch in.

## Technische dekking

- `npm run architecture` controleert de volledige TS/TSX-boom in src met de TypeScript-parser. Gebruik relatieve imports en expliciet `import type` of `export type` voor typeafhankelijkheden. Aliassen, CommonJS, import.meta en berekende importpaden worden geweigerd. CSS is alleen toegestaan vanuit de interface of main. Nieuwe bibliotheken vereisen een beoordeelde uitbreiding van het beleid.
- `npm run check` voert de Node-proeven, architectuurcontrole, Vitest, typecontrole en build uit. De proeven maken alleen tijdelijke fixtures. De analyse is statisch en biedt geen procesisolatie.
- De intake controleert de vorm van de criteria, lessen en relaties. Een reviewer controleert de volledigheid, inhoud, testnamen en daadwerkelijke uitvoering. Wijzigingen buiten src en tests op beheerbranches vereisen aparte review. Let ook op index.html, package-scripts en workflows die gedrag kunnen wijzigen.
- Harde regels voor de simulatie blijven gelden. Commit geen persoonsgegevens of interne stukken. Scenario-inhoud blijft buiten de repo. Wijzig CI, scripts, afhankelijkheden en toegang alleen via een aparte beheeropdracht.

## Branchbeveiliging voor de beheerder

Bescherming van main is een aanbevolen vangnet. De eigenaar stelt die apart in: pull request verplicht en de checks check en intake groen. De [ruleset](../../.github/ruleset.json) vereist een PR, actuele basis, opgeloste gesprekken en de checks check en intake van GitHub Actions. De pilot gebruikt nul verplichte reviews omdat momenteel alleen de eigenaar als medewerker zichtbaar is. CODEOWNERS wijst die eigenaar aan. Dit is geen onafhankelijke review. Verhoog na een geslaagde proef met een andere bevoegde auteur en reviewer de reviewtelling naar één en verplicht code-eigenaars. Voor een onafhankelijk afgedwongen eindcontrole blijft een aparte vertrouwde app nodig.

Test eerst op een proefbranch zonder productiegegevens met dezelfde workflow. Gebruik een beheeraccount met Administration write in de repositoryroot. Controleer bestaande regels vóór toevoegen. Maak de proefbranch eerst aan op de beoordeelde revisie. Gebruik een aparte oefen-PR tegen de proefbranch voor een geweigerde directe push, rode check en geldige merge. De intake vergelijkt de basis met main, dus begin na installatie op dezelfde SHA als main.

```bash
repo=repos/WilliamGomes41/Game-Unintended
gh api "$repo/rulesets"
jq '.name += " pilot" | .conditions.ref_name.include = ["refs/heads/pilot/agent-gates"]' .github/ruleset.json |
  gh api "$repo/rulesets" --method POST --input -
gh api "$repo/rules/branches/pilot%2Fagent-gates"
```

Pas na succesvolle proef en het besluit van de eigenaar volgt activering op main. Controleer eerst of de statusnamen en de GitHub Actions-app overeenkomen. Voer de POST per regel slechts eenmaal uit.

```bash
gh api "$repo/rulesets" --method POST --input .github/ruleset.json
gh api "$repo/rules/branches/main"
```

Bewaar de regel-ID en de proefresultaten bij de beheerder. Bij uitval pauzeert de beheerder agentstarts en herstelt de laatst bewezen configuratie. Registreer per incident oorzaak, gemiste controle, andere getroffen plaatsen, eigenaar, tegenproef en bewijs van herstel. Evalueer na tien opdrachten of vier weken.
