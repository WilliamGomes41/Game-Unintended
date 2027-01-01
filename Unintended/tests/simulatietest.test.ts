import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { beoordeelMissie2, voerProefUit, type Missie2Scenario } from '../src/simulation/missie2'
import {
  STANDAARD_TIJDSBUDGET,
  bouwGevallen,
  ligtOnderStreefwaarde,
  vergelijkGokkenMetOnderzoek,
  voerSimulatietestUit,
} from '../src/simulation/simulatietest'

/**
 * VOORBEELD — verzonnen scenario.
 * Alle waarden hieronder zijn fictief en horen alleen bij deze tests.
 * Dit is geen echte scenario-inhoud.
 */
const voorbeeldScenario: Missie2Scenario = {
  versie: 'voorbeeld-simulatietest-1',
  tijdstippen: {
    eersteVerzending: 40,
    wijzigingNaGesprek: 4,
    opnieuwVersturen: 70,
    schermVerversen: 75,
    waarneming: 80,
    aankomstDirect: 55,
    aankomstVertraagd: 95,
    dienstwissel: 85,
    taakWaarneming: 90,
  },
  gesprekken: [
    { id: 'voorbeeld-gesprek-vroeg', tijdstip: 20 },
    { id: 'voorbeeld-gesprek-laat', tijdstip: 50 },
  ],
  acties: ['geen', 'opnieuw', 'verversen'],
  inhoud: {
    voorWijziging: 'VOORBEELD-SIM-OUD',
    naWijziging: 'VOORBEELD-SIM-NIEUW',
  },
  bestemming: {
    verzender: 'bron-sim-voorbeeld',
    ontvanger: 'doel-sim-voorbeeld',
    scherm: 'scherm-sim-voorbeeld',
  },
  roosters: [
    { id: 'voorbeeld-rooster-wissel', teamVoorWissel: 'team-voorbeeld-a', teamNaWissel: 'team-voorbeeld-b' },
    { id: 'voorbeeld-rooster-vast', teamVoorWissel: 'team-voorbeeld-a', teamNaWissel: 'team-voorbeeld-a' },
  ],
  werelden: [
    {
      id: 'voorbeeld-wereld-stil',
      mechanismen: {
        correctieVertrektNiet: true,
        oudBerichtOverschrijft: false,
        taakBlijftBijVorigTeam: false,
        correctieVertraagd: false,
      },
    },
    {
      id: 'voorbeeld-wereld-traag',
      mechanismen: {
        correctieVertrektNiet: false,
        oudBerichtOverschrijft: false,
        taakBlijftBijVorigTeam: true,
        correctieVertraagd: true,
      },
    },
    {
      id: 'voorbeeld-wereld-vast',
      mechanismen: {
        correctieVertrektNiet: false,
        oudBerichtOverschrijft: true,
        taakBlijftBijVorigTeam: false,
        correctieVertraagd: false,
      },
    },
  ],
}

/**
 * VOORBEELD — extra fictieve wereld zonder mechanismen.
 * Alleen gebruikt om een onoplosbaar geval te tonen.
 */
const onoplosbareWereld = {
  id: 'voorbeeld-wereld-leeg',
  mechanismen: {
    correctieVertrektNiet: false,
    oudBerichtOverschrijft: false,
    taakBlijftBijVorigTeam: false,
    correctieVertraagd: false,
  },
}

const gemengdScenario: Missie2Scenario = {
  ...voorbeeldScenario,
  versie: 'voorbeeld-simulatietest-gemengd-1',
  werelden: [...voorbeeldScenario.werelden, onoplosbareWereld],
}

const TIJDSBUDGET = 8
const SEED = 11
const AANTAL_RUNS = 12

function scoreVan(
  rapport: ReturnType<typeof voerSimulatietestUit>,
  strategie: 'willekeurig' | 'vaste-route' | 'onderzoek',
) {
  const score = rapport.perStrategie.find(item => item.strategie === strategie)
  if (!score) throw new Error('Strategiescore ontbreekt')
  return score
}

function proef(
  scenario: Missie2Scenario,
  wereldId: string,
  gesprekId: string,
  actie: 'geen' | 'opnieuw' | 'verversen',
  roosterId: string,
  id: string,
) {
  return voerProefUit(scenario, {
    id,
    tijdstip: 1,
    wereldId,
    gesprekId,
    actie,
    roosterId,
  })
}

function kanAfrondenMetVoorbeeldzetten(
  scenario: Missie2Scenario,
  wereldId: string,
  roosterId: string,
): boolean {
  const eerste = proef(scenario, wereldId, 'voorbeeld-gesprek-laat', 'geen', roosterId, wereldId + '-a')
  const herhaling = proef(scenario, wereldId, 'voorbeeld-gesprek-laat', 'geen', roosterId, wereldId + '-b')
  const opnieuw = proef(scenario, wereldId, 'voorbeeld-gesprek-laat', 'opnieuw', roosterId, wereldId + '-c')
  const verversen = proef(scenario, wereldId, 'voorbeeld-gesprek-laat', 'verversen', roosterId, wereldId + '-d')
  return beoordeelMissie2([eerste, herhaling]).afgerond
    || beoordeelMissie2([eerste, herhaling, opnieuw]).afgerond
    || beoordeelMissie2([eerste, herhaling, verversen]).afgerond
}

test('AC1 gebruikt drie mechanismen met wisselende roosters', () => {
  const rapport = voerSimulatietestUit({
    scenario: voorbeeldScenario,
    tijdsbudget: TIJDSBUDGET,
    seed: SEED,
    aantalRuns: 3,
  })

  expect(rapport.gebruikteMechanismen).toEqual(expect.arrayContaining([
    'correctieVertrektNiet',
    'taakBlijftBijVorigTeam+correctieVertraagd',
    'oudBerichtOverschrijft',
  ]))
  expect(rapport.gebruikteMechanismen).toHaveLength(3)
  expect(rapport.gebruikteRoosters.length).toBeGreaterThan(1)
  expect(new Set(rapport.runs.map(item => item.roosterId)).size).toBeGreaterThan(1)

  const gebruikteWerelden = new Set(rapport.runs.flatMap(item => item.zetten.map(zet => zet.wereldId)))
  expect(gebruikteWerelden.has('voorbeeld-wereld-stil')).toBe(true)
  expect(gebruikteWerelden.has('voorbeeld-wereld-traag')).toBe(true)
  expect(gebruikteWerelden.has('voorbeeld-wereld-vast')).toBe(true)

  for (const run of rapport.runs) {
    expect(run.proeven.length).toBe(run.zetten.length)
    for (const proef of run.proeven) {
      expect(proef.beginstand.wereldId).toBe(run.zetten[0]?.wereldId)
      expect(voerProefUit(voorbeeldScenario, {
        id: proef.id,
        tijdstip: proef.tijdstip,
        wereldId: proef.omstandigheden.wereldId,
        gesprekId: proef.omstandigheden.gesprekId,
        actie: proef.omstandigheden.actie,
        roosterId: proef.omstandigheden.roosterId,
        seed: proef.seed ?? undefined,
      }).uitkomst).toEqual(proef.uitkomst)
      expect(run.geslaagd).toBe(beoordeelMissie2(run.proeven).afgerond)
    }
  }
})

test('AC2 vergelijkt drie strategieën met hetzelfde tijdsbudget', () => {
  const rapport = voerSimulatietestUit({
    scenario: voorbeeldScenario,
    tijdsbudget: TIJDSBUDGET,
    seed: SEED,
    aantalRuns: AANTAL_RUNS,
  })

  expect(rapport.tijdsbudget).toBe(TIJDSBUDGET)
  expect(rapport.perStrategie.map(item => item.strategie)).toEqual([
    'willekeurig',
    'vaste-route',
    'onderzoek',
  ])

  const oplosbaar = new Set(rapport.oplosbareGevallen)
  expect(oplosbaar.size).toBeGreaterThan(0)
  for (const strategie of ['willekeurig', 'vaste-route', 'onderzoek'] as const) {
    const runs = rapport.runs.filter(item => item.strategie === strategie && item.oplosbaar)
    expect(new Set(runs.map(item => item.gevalId))).toEqual(oplosbaar)
    expect(scoreVan(rapport, strategie).maxGebruikteZetten).toBeLessThanOrEqual(TIJDSBUDGET)
    for (const run of runs) {
      expect(run.zetten.length).toBeLessThanOrEqual(TIJDSBUDGET)
      expect(run.proeven.length).toBe(run.zetten.length)
    }
  }

  const krap = voerSimulatietestUit({
    scenario: voorbeeldScenario,
    tijdsbudget: 3,
    seed: SEED,
    aantalRuns: 2,
  })
  for (const run of krap.runs) {
    expect(run.zetten.length).toBeLessThanOrEqual(3)
  }
})

test('AC3 rapporteert succes zonder onoplosbare gevallen', () => {
  const gevallen = bouwGevallen(gemengdScenario)
  const oplosbaarVooraf = gevallen.filter(geval =>
    kanAfrondenMetVoorbeeldzetten(gemengdScenario, geval.wereldId, geval.roosterId))
  const onoplosbaarVooraf = gevallen.filter(geval =>
    !kanAfrondenMetVoorbeeldzetten(gemengdScenario, geval.wereldId, geval.roosterId))

  expect(oplosbaarVooraf).toHaveLength(6)
  expect(onoplosbaarVooraf).toHaveLength(2)
  expect(onoplosbaarVooraf.map(geval => geval.id).sort()).toEqual([
    'voorbeeld-wereld-leeg:voorbeeld-rooster-vast',
    'voorbeeld-wereld-leeg:voorbeeld-rooster-wissel',
  ])

  for (const geval of onoplosbaarVooraf) {
    const uitkomsten = gemengdScenario.gesprekken.flatMap(gesprek =>
      gemengdScenario.acties.map(actie =>
        proef(gemengdScenario, geval.wereldId, gesprek.id, actie, geval.roosterId, geval.id + gesprek.id + actie)))
    expect(uitkomsten.every(item => item.uitkomst.fout === false)).toBe(true)
    expect(beoordeelMissie2(uitkomsten).afgerond).toBe(false)
  }

  const rapport = voerSimulatietestUit({
    scenario: gemengdScenario,
    tijdsbudget: TIJDSBUDGET,
    seed: SEED,
    aantalRuns: AANTAL_RUNS,
    gevallen,
  })

  expect(rapport.onoplosbareGevallen.sort()).toEqual([
    'voorbeeld-wereld-leeg:voorbeeld-rooster-vast',
    'voorbeeld-wereld-leeg:voorbeeld-rooster-wissel',
  ])
  expect(rapport.oplosbareGevallen).toHaveLength(6)

  const onderzoekStil = rapport.perMechanisme.find(item =>
    item.mechanisme === 'correctieVertrektNiet' && item.strategie === 'onderzoek')
  const onderzoekTraag = rapport.perMechanisme.find(item =>
    item.mechanisme === 'taakBlijftBijVorigTeam+correctieVertraagd' && item.strategie === 'onderzoek')
  const onderzoekVast = rapport.perMechanisme.find(item =>
    item.mechanisme === 'oudBerichtOverschrijft' && item.strategie === 'onderzoek')
  const onderzoekLeeg = rapport.perMechanisme.find(item =>
    item.mechanisme === 'geen' && item.strategie === 'onderzoek')

  expect(onderzoekStil?.aandeelSucces).toBe(1)
  expect(onderzoekTraag?.aandeelSucces).toBe(1)
  expect(onderzoekVast?.aandeelSucces).toBe(1)
  expect(onderzoekLeeg?.aantalOplosbaar).toBe(0)
  expect(onderzoekLeeg?.aandeelSucces).toBe(0)

  for (const run of rapport.runs.filter(item => item.strategie === 'onderzoek' && item.oplosbaar)) {
    expect(beoordeelMissie2(run.proeven).afgerond).toBe(true)
  }
  for (const run of rapport.runs.filter(item => !item.oplosbaar)) {
    expect(beoordeelMissie2(run.proeven).afgerond).toBe(false)
  }

  const zonderOnoplosbaar = voerSimulatietestUit({
    scenario: gemengdScenario,
    tijdsbudget: TIJDSBUDGET,
    seed: SEED,
    aantalRuns: AANTAL_RUNS,
    gevallen: oplosbaarVooraf,
  })
  expect(zonderOnoplosbaar.onoplosbareGevallen).toEqual([])
  expect(scoreVan(zonderOnoplosbaar, 'onderzoek').aandeelSucces).toBe(1)
  expect(scoreVan(zonderOnoplosbaar, 'willekeurig').aandeelSucces)
    .toBe(scoreVan(rapport, 'willekeurig').aandeelSucces)
  expect(scoreVan(zonderOnoplosbaar, 'vaste-route').aandeelSucces)
    .toBe(scoreVan(rapport, 'vaste-route').aandeelSucces)

  expect(scoreVan(rapport, 'onderzoek').aantalOplosbaar).toBe(72)
  expect(scoreVan(rapport, 'onderzoek').aantalSucces).toBe(72)
  expect(scoreVan(rapport, 'onderzoek').aandeelSucces).toBe(1)
})

test('AC4 toetst willekeurig succes aan minder dan 10 procent', () => {
  expect(ligtOnderStreefwaarde(0.09)).toBe(true)
  expect(ligtOnderStreefwaarde(0.1)).toBe(false)
  expect(ligtOnderStreefwaarde(0.11)).toBe(false)

  const rapport = voerSimulatietestUit({
    scenario: voorbeeldScenario,
    tijdsbudget: 4,
    seed: SEED,
    aantalRuns: 20,
  })
  expect(rapport.willekeurigAandeel).toBe(scoreVan(rapport, 'willekeurig').aandeelSucces)
  expect(rapport.onderStreefwaarde).toBe(ligtOnderStreefwaarde(rapport.willekeurigAandeel))
  expect(rapport.onderStreefwaarde).toBe(rapport.willekeurigAandeel < 0.1)

  const zonderOplosbaar = voerSimulatietestUit({
    scenario: voorbeeldScenario,
    tijdsbudget: 1,
    seed: SEED,
    aantalRuns: 4,
  })
  expect(zonderOplosbaar.oplosbareGevallen).toEqual([])
  expect(zonderOplosbaar.willekeurigAandeel).toBe(0)
  expect(zonderOplosbaar.onderStreefwaarde).toBe(false)
})

test('AC5 meldt wanneer gokken even goed werkt als onderzoek', () => {
  const gelijk = vergelijkGokkenMetOnderzoek(0.25, 0.25)
  expect(gelijk.evenGoed).toBe(true)
  expect(gelijk.melding).toMatch(/onderzocht/)
  expect(gelijk.melding).toMatch(/demo/)

  const beter = vergelijkGokkenMetOnderzoek(0.1, 0.8)
  expect(beter.evenGoed).toBe(false)
  expect(beter.melding).toBeNull()

  const rapport = voerSimulatietestUit({
    scenario: voorbeeldScenario,
    tijdsbudget: TIJDSBUDGET,
    seed: SEED,
    aantalRuns: AANTAL_RUNS,
  })
  const vergelijking = vergelijkGokkenMetOnderzoek(
    rapport.willekeurigAandeel,
    rapport.onderzoekAandeel,
  )
  expect(rapport.gokkenEvenGoedAlsOnderzoek).toBe(vergelijking.evenGoed)
  expect(rapport.melding).toBe(vergelijking.melding)
  if (rapport.willekeurigAandeel === rapport.onderzoekAandeel) {
    expect(rapport.melding).toMatch(/onderzocht/)
  } else {
    expect(rapport.onderzoekAandeel).toBeGreaterThan(rapport.willekeurigAandeel)
    expect(rapport.melding).toBeNull()
  }
})

test('AC6 is reproduceerbaar met een expliciete seed', () => {
  const invoer = {
    scenario: voorbeeldScenario,
    tijdsbudget: TIJDSBUDGET,
    seed: 21,
    aantalRuns: 5,
  }
  const eerste = voerSimulatietestUit(invoer)
  const tweede = voerSimulatietestUit(invoer)
  expect(tweede).toEqual(eerste)

  const andere = voerSimulatietestUit({ ...invoer, seed: 22 })
  const zettenA = eerste.runs
    .filter(item => item.strategie === 'willekeurig')
    .map(item => item.zetten)
  const zettenB = andere.runs
    .filter(item => item.strategie === 'willekeurig')
    .map(item => item.zetten)
  expect(zettenB).not.toEqual(zettenA)

  for (const run of eerste.runs.filter(item => item.strategie === 'willekeurig')) {
    expect(run.proeven.every(proef => proef.seed === run.seed)).toBe(true)
  }

  const bron = readFileSync(new URL('../src/simulation/simulatietest.ts', import.meta.url), 'utf8')
  expect(bron).not.toMatch(/Math\.random|Date\.now|new Date|localStorage|sessionStorage|fetch\(|document\.|window\.|from ['"]react/)
})

test('AC4 meet en rapporteert willekeurig spelen met standaardbudget 3', () => {
  expect(STANDAARD_TIJDSBUDGET).toBe(3)

  const standaard = voerSimulatietestUit({
    scenario: voorbeeldScenario,
    seed: SEED,
    aantalRuns: 8,
  })
  expect(standaard.tijdsbudget).toBe(3)
  expect(standaard.perStrategie.map(item => item.strategie)).toEqual([
    'willekeurig',
    'vaste-route',
    'onderzoek',
  ])
  expect(standaard.perMechanisme.length).toBeGreaterThan(0)
  expect(standaard.perMechanisme.some(item => item.strategie === 'willekeurig')).toBe(true)
  expect(typeof standaard.willekeurigAandeel).toBe('number')

  for (const score of standaard.perStrategie) {
    expect(score.maxGebruikteZetten).toBeLessThanOrEqual(3)
    expect(score.aandeelSucces).toBeGreaterThanOrEqual(0)
    expect(score.aandeelSucces).toBeLessThanOrEqual(1)
  }
  for (const score of standaard.perMechanisme) {
    expect(score.aandeelSucces).toBeGreaterThanOrEqual(0)
    expect(score.aandeelSucces).toBeLessThanOrEqual(1)
  }
  for (const run of standaard.runs) {
    expect(run.zetten.length).toBeLessThanOrEqual(3)
    expect(run.proeven.length).toBe(run.zetten.length)
  }

  const anderBudget = voerSimulatietestUit({
    scenario: voorbeeldScenario,
    tijdsbudget: 5,
    seed: SEED,
    aantalRuns: 2,
  })
  expect(anderBudget.tijdsbudget).toBe(5)
  for (const score of anderBudget.perStrategie) {
    expect(score.maxGebruikteZetten).toBeLessThanOrEqual(5)
  }
  for (const run of anderBudget.runs) {
    expect(run.zetten.length).toBeLessThanOrEqual(5)
  }
})

test('AC5 meldt wanneer gokken even goed of beter scoort dan onderzoek', () => {
  const beter = vergelijkGokkenMetOnderzoek(0.8, 0.2)
  expect(beter.evenGoed).toBe(false)
  expect(beter.melding).toMatch(/beter/)
  expect(beter.melding).toMatch(/onderzocht/)
  expect(beter.melding).toMatch(/demo/)

  const gelijk = vergelijkGokkenMetOnderzoek(0.4, 0.4)
  expect(gelijk.evenGoed).toBe(true)
  expect(gelijk.melding).toMatch(/even goed/)
  expect(gelijk.melding).toMatch(/onderzocht/)
  expect(gelijk.melding).toMatch(/demo/)

  const onderzoekBeter = vergelijkGokkenMetOnderzoek(0.1, 0.9)
  expect(onderzoekBeter.evenGoed).toBe(false)
  expect(onderzoekBeter.melding).toBeNull()

  const rapport = voerSimulatietestUit({
    scenario: voorbeeldScenario,
    seed: SEED,
    aantalRuns: AANTAL_RUNS,
  })
  const vergelijking = vergelijkGokkenMetOnderzoek(
    rapport.willekeurigAandeel,
    rapport.onderzoekAandeel,
  )
  expect(rapport.melding).toBe(vergelijking.melding)
  if (rapport.willekeurigAandeel >= rapport.onderzoekAandeel) {
    expect(rapport.melding).toMatch(/onderzocht/)
    expect(rapport.melding).toMatch(/demo/)
  } else {
    expect(rapport.melding).toBeNull()
  }
})

test('AC6 blijft deterministisch na de strengere oplossingsregel', () => {
  const fout1 = proef(
    voorbeeldScenario,
    'voorbeeld-wereld-traag',
    'voorbeeld-gesprek-laat',
    'geen',
    'voorbeeld-rooster-wissel',
    'ac6-fout-1',
  )
  const fout2 = proef(
    voorbeeldScenario,
    'voorbeeld-wereld-traag',
    'voorbeeld-gesprek-laat',
    'geen',
    'voorbeeld-rooster-wissel',
    'ac6-fout-2',
  )
  const vergelijking = proef(
    voorbeeldScenario,
    'voorbeeld-wereld-traag',
    'voorbeeld-gesprek-laat',
    'opnieuw',
    'voorbeeld-rooster-wissel',
    'ac6-vergelijk',
  )
  const eersteOordeel = beoordeelMissie2([fout1, fout2, vergelijking])
  const tweedeOordeel = beoordeelMissie2([fout1, fout2, vergelijking])
  expect(tweedeOordeel).toEqual(eersteOordeel)

  const invoer = {
    scenario: voorbeeldScenario,
    seed: 21,
    aantalRuns: 5,
  }
  const eerste = voerSimulatietestUit(invoer)
  const tweede = voerSimulatietestUit(invoer)
  expect(tweede).toEqual(eerste)
  expect(eerste.tijdsbudget).toBe(STANDAARD_TIJDSBUDGET)

  const bronMissie = readFileSync(new URL('../src/simulation/missie2.ts', import.meta.url), 'utf8')
  const bronSimulatie = readFileSync(new URL('../src/simulation/simulatietest.ts', import.meta.url), 'utf8')
  const verboden = /Math\.random|Date\.now|new Date|localStorage|sessionStorage|fetch\(|document\.|window\.|from ['"]react/
  expect(bronMissie).not.toMatch(verboden)
  expect(bronSimulatie).not.toMatch(verboden)
})

test('AC7 voorbeeldscenario blijft fictief en invoergebonden', () => {
  expect(voorbeeldScenario.versie.startsWith('voorbeeld-')).toBe(true)
  expect(voorbeeldScenario.inhoud.voorWijziging.startsWith('VOORBEELD-')).toBe(true)
  const rapport = voerSimulatietestUit({
    scenario: voorbeeldScenario,
    tijdsbudget: TIJDSBUDGET,
    seed: SEED,
    aantalRuns: 2,
  })
  const andereInhoud: Missie2Scenario = {
    ...voorbeeldScenario,
    versie: 'voorbeeld-simulatietest-2',
    inhoud: {
      voorWijziging: 'VOORBEELD-SIM-OUD-B',
      naWijziging: 'VOORBEELD-SIM-NIEUW-B',
    },
  }
  const anderRapport = voerSimulatietestUit({
    scenario: andereInhoud,
    tijdsbudget: TIJDSBUDGET,
    seed: SEED,
    aantalRuns: 2,
  })
  expect(anderRapport.runs[0]?.proeven[0]?.uitkomst.scherm)
    .not.toBe(rapport.runs[0]?.proeven[0]?.uitkomst.scherm)
})
