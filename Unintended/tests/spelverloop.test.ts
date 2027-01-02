import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { bepaalAlleActorBeslissingen } from '../src/actors/instemming'
import { bepaalGezamenlijkeBeslissing } from '../src/agreements/instemming'
import {
  FACTOREN,
  type Factor,
  type InstemmingInvoer,
} from '../src/domain/instemming'
import {
  eoverdrachtMissie2,
  isOntbrekend,
  type ExtraActie,
  type LogkaartId,
  type SchermkaartId,
  type WereldId,
} from '../src/scenarios/eoverdracht-missie2'
import { berekenUitkomstcellen, voerProefUit, type Missie2Scenario } from '../src/simulation/missie2'
import {
  berekenVooruitblik,
  maakPlannerToestand,
  planWerkIn,
  voerPlanningUit as voerPlannerPlanningUit,
  type PlannerInvoer,
} from '../src/simulation/planner'
import {
  OPEN_PUNT_AFSPRAKEN_EN_TOEZICHT,
  OPEN_PUNT_GEDRAGSREGELS_MISSIE2,
  OPEN_PUNT_TRAGE_PLANNER,
  OPEN_PUNT_VOORUITBLIK_AFHANKELIJKHEID_ELDERS,
  beoordeelVoorstel,
  berekenAc7VoorToestand,
  huidigeTijd,
  kiesProef,
  maakSpelverloop,
  naarMotorScenario,
  openPunten,
  planWerk,
  speelMissie2Door,
  vergelijkVooruitblikEnUitvoeren,
  bekijkVooruitblik,
  voerPlanningUit,
  voorlopigeGewichtenNaarModel,
  type MotorAanvulling,
} from '../src/simulation/spelverloop'

/**
 * SYNTHETISCHE TESTGEGEVENS
 * Waarden met TEST- of SYNTH- zijn verzonnen testdata.
 * Ze zijn geen ontbrekende bronwaarden uit missie 2.
 * Een ontbrekende factorscore, tijd of naam telt niet als nul of als neutraal.
 */

const SPELREGELVERSIE = 'TEST-spelregels-synthetisch-1'
const SYNTHETISCHE_TIJD = 10

const LOGKAARTEN: Record<LogkaartId, readonly { klok: string; inhoud: string }[]> = {
  '1': [{ klok: '13.10', inhoud: 'Eva komt vanmiddag.' }],
  '2': [
    { klok: '13.10', inhoud: 'Eva komt vanmiddag.' },
    { klok: '13.30', inhoud: 'Eva komt vanavond.' },
  ],
  '3': [
    { klok: '13.10', inhoud: 'Eva komt vanmiddag.' },
    { klok: '13.35', inhoud: 'Eva komt vanavond.' },
  ],
  '4': [
    { klok: '13.10', inhoud: 'Eva komt vanmiddag.' },
    { klok: '13.30', inhoud: 'Eva komt vanavond.' },
    { klok: '13.35', inhoud: 'Eva komt vanavond.' },
  ],
  '5': [{ klok: '13.10', inhoud: 'Eva komt vanavond.' }],
  '6': [
    { klok: '13.10', inhoud: 'Eva komt vanavond.' },
    { klok: '13.35', inhoud: 'Eva komt vanavond.' },
  ],
}

const SCHERMKAARTEN: Record<SchermkaartId, string> = {
  M: 'Eva komt vanmiddag.',
  A: 'Eva komt vanavond.',
}

const UITKOMSTTABEL: readonly {
  gesprekId: string
  belKlok: string
  actie: ExtraActie
  cellen: Record<WereldId, { uit: LogkaartId; in: LogkaartId; scherm: SchermkaartId }>
}[] = [
  {
    gesprekId: 'laat-13.25',
    belKlok: '13.25',
    actie: 'geen',
    cellen: {
      N: { uit: '1', in: '1', scherm: 'M' },
      D: { uit: '2', in: '1', scherm: 'M' },
      S: { uit: '2', in: '2', scherm: 'M' },
    },
  },
  {
    gesprekId: 'laat-13.25',
    belKlok: '13.25',
    actie: 'opnieuw',
    cellen: {
      N: { uit: '3', in: '3', scherm: 'A' },
      D: { uit: '4', in: '3', scherm: 'A' },
      S: { uit: '4', in: '4', scherm: 'M' },
    },
  },
  {
    gesprekId: 'laat-13.25',
    belKlok: '13.25',
    actie: 'verversen',
    cellen: {
      N: { uit: '1', in: '1', scherm: 'M' },
      D: { uit: '2', in: '1', scherm: 'M' },
      S: { uit: '2', in: '2', scherm: 'A' },
    },
  },
  {
    gesprekId: 'vroeg-12.55',
    belKlok: '12.55',
    actie: 'geen',
    cellen: {
      N: { uit: '5', in: '5', scherm: 'A' },
      D: { uit: '5', in: '5', scherm: 'A' },
      S: { uit: '5', in: '5', scherm: 'A' },
    },
  },
  {
    gesprekId: 'vroeg-12.55',
    belKlok: '12.55',
    actie: 'opnieuw',
    cellen: {
      N: { uit: '6', in: '6', scherm: 'A' },
      D: { uit: '6', in: '6', scherm: 'A' },
      S: { uit: '6', in: '6', scherm: 'A' },
    },
  },
  {
    gesprekId: 'vroeg-12.55',
    belKlok: '12.55',
    actie: 'verversen',
    cellen: {
      N: { uit: '5', in: '5', scherm: 'A' },
      D: { uit: '5', in: '5', scherm: 'A' },
      S: { uit: '5', in: '5', scherm: 'A' },
    },
  },
]

const AC7_BRON = [
  { id: 'Start', dienstwissel: true, nieuwTeam: true, vertraging: true, taakKomtBij: 'Oud team' },
  { id: 'Proef A', dienstwissel: false, nieuwTeam: true, vertraging: true, taakKomtBij: 'Juiste team' },
  { id: 'Proef B', dienstwissel: true, nieuwTeam: false, vertraging: true, taakKomtBij: 'Juiste team' },
  { id: 'Proef C', dienstwissel: true, nieuwTeam: true, vertraging: false, taakKomtBij: 'Juiste team' },
  { id: 'Controle', dienstwissel: true, nieuwTeam: true, vertraging: true, taakKomtBij: 'Oud team' },
] as const

function klokVanMinuten(minuten: number): string {
  const uur = Math.floor(minuten / 60)
  const minuut = minuten % 60
  return String(uur).padStart(2, '0') + '.' + String(minuut).padStart(2, '0')
}

function synthetischeMotorAanvulling(): MotorAanvulling {
  return {
    schermVerversen: Number.NaN,
    dienstwissel: Number.NaN,
    taakWaarneming: Number.NaN,
    bestemming: {
      verzender: 'SYNTH-dossiersysteem-verzender',
      ontvanger: 'SYNTH-dossiersysteem-ontvanger',
      scherm: 'SYNTH-scherm',
    },
    roosters: [{
      id: 'SYNTH-rooster',
      teamVoorWissel: 'SYNTH-team-voor',
      teamNaWissel: 'SYNTH-team-na',
    }],
    taakBlijftBijVorigTeam: false,
  }
}

function motorScenarioVanBron(): Missie2Scenario {
  return naarMotorScenario(eoverdrachtMissie2)
}

const ROOSTER_ID = 'wijkteams'

function plannerInvoer(aanpassing: Partial<PlannerInvoer> = {}): PlannerInvoer {
  return {
    spelregelVersie: SPELREGELVERSIE,
    huidigeTijd: SYNTHETISCHE_TIJD,
    planningshorizon: { begin: 0, eind: 80 },
    acties: [
      { soort: 'TEST-werk', tijdkosten: 5, bezetting: 1 },
      { soort: 'TEST-kort', tijdkosten: 2, bezetting: 1 },
    ],
    opdrachten: [
      {
        id: 'TEST-opdracht-a',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: null,
      },
      {
        id: 'TEST-opdracht-c',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-2'],
        afhankelijkVan: [],
        reserveringId: null,
      },
    ],
    routes: [
      {
        id: 'TEST-route-a',
        soort: 'definitief',
        opdrachtIds: ['TEST-opdracht-a'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
      {
        id: 'TEST-route-c',
        soort: 'pilot',
        opdrachtIds: ['TEST-opdracht-c'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
    ],
    specialisten: [
      { id: 'TEST-specialist-1', beschikbaarVan: 0, beschikbaarTot: 80 },
      { id: 'TEST-specialist-2', beschikbaarVan: 0, beschikbaarTot: 80 },
    ],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
    reserveringen: [],
    onzekereLevertijden: [],
    kosten: 0,
    afspraken: [],
    kritiekeTaken: [],
    terugvalroutes: [],
    sporen: [],
    planning: [],
    ...aanpassing,
  }
}

function scores(waarde: number): Record<Factor, number> {
  return {
    kwaliteitEnContinuiteit: waarde,
    werkbelasting: waarde,
    professioneleAutonomie: waarde,
    verdelingLastenBaten: waarde,
    vertrouwen: waarde,
  }
}

function instemmingInvoer(partial: {
  factorscores?: Record<Factor, number> | null
  ontbrekendeFactor?: Factor
} = {}): InstemmingInvoer {
  const actorIds = [...eoverdrachtMissie2.betrokkenen.zelfstandigReagerend]
  const gewichten = voorlopigeGewichtenNaarModel(eoverdrachtMissie2.gewichten.basis)
  const factorscores = partial.factorscores === undefined ? scores(40) : partial.factorscores
  return {
    spelregelVersie: SPELREGELVERSIE,
    actors: actorIds.map(actorId => ({ actorId, gewichten: { ...gewichten } })),
    voorstel: {
      voorstelId: 'TEST-voorstel-missie2',
      versieId: 'TEST-versie-1',
      uitvoerders: ['Sophie'],
      middelenbeheerders: ['Aïsha'],
      betrokkenen: ['Karim', 'Noor'],
      geldtVanaf: SYNTHETISCHE_TIJD,
      herzienDoor: ['Aïsha'],
      strijdigeBevoegdheden: [],
      beoordelingen: actorIds.map(actorId => {
        const volledig = factorscores ? { ...factorscores } : scores(40)
        if (partial.ontbrekendeFactor) {
          const kopie = { ...volledig } as Record<string, unknown>
          delete kopie[partial.ontbrekendeFactor]
          return {
            actorId,
            blokkades: [],
            factorscores: kopie as Record<Factor, number>,
          }
        }
        if (partial.factorscores === null) {
          return {
            actorId,
            blokkades: [],
            factorscores: { status: 'ontbreekt', vraag: 'synthetisch ontbrekend' } as unknown as Record<Factor, number>,
          }
        }
        return { actorId, blokkades: [], factorscores: volledig }
      }),
    },
    varianten: [],
    bestuur: {
      delegaties: [],
      gezamenlijkToezicht: ['TEST-toezicht'],
      afgesprokenTafel: 'TEST-tafel',
      mandaatAanpasbaarDoor: ['TEST-mandaat'],
      overigeVastgesteldeAfspraken: [{ soort: 'lokaleUitzondering', id: 'TEST-uitzondering' }],
    },
    bestaandeAfspraak: null,
  }
}

function ontbrekendeScoreTeltAlsInstemming(score: unknown): boolean {
  if (isOntbrekend(score) || score === null || score === undefined) return false
  if (typeof score !== 'number') return false
  return score >= eoverdrachtMissie2.gewichten.instemmingVanaf
}

test('Spelverloop AC1 koppelt motor, planner en beslismodel', () => {
  const bronKopie = JSON.parse(JSON.stringify(eoverdrachtMissie2)) as typeof eoverdrachtMissie2
  const motorScenario = motorScenarioVanBron()
  const planner = plannerInvoer()
  const plannerKopie = JSON.parse(JSON.stringify(planner)) as PlannerInvoer
  const start = maakSpelverloop({ missie2Scenario: motorScenario, planner })

  const proefInvoer = {
    id: 'AC1-proef',
    tijdstip: SYNTHETISCHE_TIJD,
    wereldId: 'N',
    gesprekId: 'laat-13.25',
    actie: 'geen' as const,
    roosterId: ROOSTER_ID,
  }
  const viaMotor = voerProefUit(motorScenario, proefInvoer)
  const naProef = kiesProef(start, proefInvoer)
  expect(naProef.proef.uitkomst.scherm).toBe(viaMotor.uitkomst.scherm)
  expect(naProef.proef.uitkomst.uit.map(item => item.inhoud)).toEqual(
    viaMotor.uitkomst.uit.map(item => item.inhoud),
  )
  expect(naProef.proef.beginstand.wereldId).toBe('N')

  const naPlan = planWerk(naProef.toestand, 'TEST-opdracht-a', SYNTHETISCHE_TIJD)
  expect(huidigeTijd(naPlan)).toBe(SYNTHETISCHE_TIJD)
  expect(naPlan.planner.planning.map(item => item.opdrachtId)).toEqual(['TEST-opdracht-a'])

  const voorstel = instemmingInvoer()
  const viaModel = {
    individueleBeslissingen: bepaalAlleActorBeslissingen(voorstel),
    gezamenlijkeBeslissing: bepaalGezamenlijkeBeslissing(
      voorstel,
      bepaalAlleActorBeslissingen(voorstel),
    ),
  }
  const viaVerloop = beoordeelVoorstel(voorstel)
  expect(viaVerloop.soort).toBe('beoordeeld')
  if (viaVerloop.soort === 'beoordeeld') {
    expect(viaVerloop.individueleBeslissingen).toEqual(viaModel.individueleBeslissingen)
    expect(viaVerloop.gezamenlijkeBeslissing).toEqual(viaModel.gezamenlijkeBeslissing)
  }

  const naUitvoer = voerPlanningUit(naPlan)
  expect(huidigeTijd(naUitvoer)).toBe(SYNTHETISCHE_TIJD + 5)
  expect(huidigeTijd(naPlan)).toBe(SYNTHETISCHE_TIJD)

  const opnieuw = kiesProef(
    maakSpelverloop({ missie2Scenario: motorScenarioVanBron(), planner: plannerInvoer() }),
    proefInvoer,
  )
  expect(opnieuw.proef).toEqual(naProef.proef)

  expect(eoverdrachtMissie2).toEqual(bronKopie)
  expect(planner).toEqual(plannerKopie)
  expect(start.proeven).toEqual([])
  expect(start.planner.planning).toEqual([])

  const productie = readFileSync(new URL('../src/simulation/spelverloop.ts', import.meta.url), 'utf8')
  expect(productie).not.toMatch(/from ['"].*scenarios/)
  expect(productie).toContain('voerProefUit')
  expect(productie).toContain('planWerkIn')
  expect(productie).toContain('voerPlannerPlanningUit')
  expect(productie).toContain('bepaalAlleActorBeslissingen')
  expect(productie).toContain('bepaalGezamenlijkeBeslissing')
})

test('Spelverloop AC2 eerst plannen, dan uitvoeren', () => {
  expect(SYNTHETISCHE_TIJD).toBe(10)
  const start = maakSpelverloop({
    missie2Scenario: motorScenarioVanBron(),
    planner: plannerInvoer({ huidigeTijd: SYNTHETISCHE_TIJD }),
  })
  const tijdVoor = huidigeTijd(start)

  const nu = planWerk(start, 'TEST-opdracht-a', tijdVoor)
  expect(huidigeTijd(nu)).toBe(tijdVoor)
  expect(nu.planner.planning[0]?.start).toBe(tijdVoor)

  const later = planWerk(start, 'TEST-opdracht-c', 15)
  expect(huidigeTijd(later)).toBe(tijdVoor)

  const eerstC = planWerk(start, 'TEST-opdracht-c', 15)
  const daarnaA = planWerk(eerstC, 'TEST-opdracht-a', tijdVoor)
  expect(huidigeTijd(daarnaA)).toBe(tijdVoor)
  const uitgevoerdCA = voerPlanningUit(daarnaA)
  expect(huidigeTijd(uitgevoerdCA)).toBe(20)
  expect(huidigeTijd(daarnaA)).toBe(tijdVoor)

  const eerstA = planWerk(start, 'TEST-opdracht-a', tijdVoor)
  const daarnaC = planWerk(eerstA, 'TEST-opdracht-c', 15)
  const uitgevoerdAC = voerPlanningUit(daarnaC)
  expect(huidigeTijd(uitgevoerdAC)).toBe(20)
  expect(uitgevoerdAC.planner.planning).toEqual(uitgevoerdCA.planner.planning)

  const overlapA = planWerk(start, 'TEST-opdracht-a', tijdVoor)
  const overlapBeide = planWerk(overlapA, 'TEST-opdracht-c', tijdVoor)
  const overlapUit = voerPlanningUit(overlapBeide)
  expect(huidigeTijd(overlapUit)).toBe(15)

  expect(huidigeTijd(start)).toBe(tijdVoor)
  expect(start.planner.planning).toEqual([])
})

test('Spelverloop AC3 vooruitblik en uitvoeren gebruiken dezelfde regels', () => {
  const start = maakSpelverloop({
    missie2Scenario: motorScenarioVanBron(),
    planner: plannerInvoer(),
  })
  const gepland = planWerk(start, 'TEST-opdracht-a', SYNTHETISCHE_TIJD)
  const blik = bekijkVooruitblik(gepland)
  const vergelijking = vergelijkVooruitblikEnUitvoeren(gepland)
  expect(blik.huidigeTijd).toBe(SYNTHETISCHE_TIJD)
  expect(vergelijking.vooruitblik).toEqual(blik)
  const uitgevoerd = voerPlanningUit(gepland)
  expect(vergelijking.uitvoerenGeslaagd).toBe(true)
  expect(huidigeTijd(uitgevoerd)).toBe(15)
  expect(vergelijking.verschil).toBe(false)
  expect(vergelijking.openPunt).toBeNull()

  const eldersInvoer = plannerInvoer({
    opdrachten: [
      ...plannerInvoer().opdrachten,
      {
        id: 'TEST-elders',
        actieSoort: 'TEST-kort',
        specialistIds: ['TEST-specialist-2'],
        afhankelijkVan: ['TEST-ontbreekt'],
        reserveringId: null,
      },
      {
        id: 'TEST-ontbreekt',
        actieSoort: 'TEST-kort',
        specialistIds: ['TEST-specialist-2'],
        afhankelijkVan: [],
        reserveringId: null,
      },
    ],
  })
  const metGat = maakSpelverloop({
    missie2Scenario: motorScenarioVanBron(),
    planner: eldersInvoer,
  })
  const eldersGepland = planWerk(metGat, 'TEST-elders', SYNTHETISCHE_TIJD)
  const gat = vergelijkVooruitblikEnUitvoeren(eldersGepland)
  const plannerBlik = berekenVooruitblik(eldersGepland.planner)
  expect(gat.vooruitblik).toEqual(plannerBlik)
  expect(gat.uitvoerenGeslaagd).toBe(false)
  expect(gat.uitvoerenFout).toMatch(/afhankelijkheid/)
  expect(() => voerPlanningUit(eldersGepland)).toThrow(/afhankelijkheid/)
  expect(gat.gekozenRouteHaalbaar).toBe(true)
  expect(gat.verschil).toBe(true)
  expect(gat.openPunt).toBe(OPEN_PUNT_VOORUITBLIK_AFHANKELIJKHEID_ELDERS)
  expect(openPunten().some(punt => punt.tekst === OPEN_PUNT_VOORUITBLIK_AFHANKELIJKHEID_ELDERS)).toBe(true)

  const directePlanner = maakPlannerToestand(eldersInvoer)
  const plannerGepland = planWerkIn(directePlanner, 'TEST-elders', SYNTHETISCHE_TIJD)
  expect(berekenVooruitblik(plannerGepland.toestand).routes.some(route => route.haalbaar)).toBe(
    gat.gekozenRouteHaalbaar,
  )
  expect(() => voerPlannerPlanningUit(plannerGepland.toestand)).toThrow(/afhankelijkheid/)
})

test('Spelverloop AC4 ontbrekende factorscore is niet neutraal', () => {
  expect(eoverdrachtMissie2.gewichten.basis.map(item => item.percentage)).toEqual([30, 25, 15, 15, 15])
  expect(isOntbrekend(eoverdrachtMissie2.gewichten.factorscoresPerActor)).toBe(true)
  expect(isOntbrekend(eoverdrachtMissie2.gewichten.persoonlijkeGewichtenPerActor)).toBe(true)
  expect(ontbrekendeScoreTeltAlsInstemming(eoverdrachtMissie2.gewichten.factorscoresPerActor)).toBe(false)
  expect(ontbrekendeScoreTeltAlsInstemming(0)).toBe(true)

  const gewichten = voorlopigeGewichtenNaarModel(eoverdrachtMissie2.gewichten.basis)
  expect(gewichten).toEqual({
    kwaliteitEnContinuiteit: 3000,
    werkbelasting: 2500,
    professioneleAutonomie: 1500,
    verdelingLastenBaten: 1500,
    vertrouwen: 1500,
  })
  expect(FACTOREN.reduce((som, factor) => som + gewichten[factor], 0)).toBe(10000)

  const volledig = instemmingInvoer({ factorscores: scores(40) })
  const viaVerloop = beoordeelVoorstel(volledig)
  const viaModel = bepaalGezamenlijkeBeslissing(volledig, bepaalAlleActorBeslissingen(volledig))
  expect(viaVerloop.soort).toBe('beoordeeld')
  if (viaVerloop.soort === 'beoordeeld') {
    expect(viaVerloop.gezamenlijkeBeslissing).toEqual(viaModel)
    expect(viaVerloop.individueleBeslissingen.every(item => item.soort === 'instemming')).toBe(true)
  }

  const ontbrekend = instemmingInvoer({ ontbrekendeFactor: 'vertrouwen' })
  const geweigerd = beoordeelVoorstel(ontbrekend)
  expect(geweigerd.soort).toBe('geweigerd')
  if (geweigerd.soort === 'geweigerd') {
    expect(geweigerd.ontbrekendeWaarden.some(item => item.endsWith('.vertrouwen'))).toBe(true)
    expect(geweigerd.reden).toMatch(/niet neutraal/)
  }

  const alsOntbreekt = instemmingInvoer({ factorscores: null })
  const geweigerdOpen = beoordeelVoorstel(alsOntbreekt)
  expect(geweigerdOpen.soort).toBe('geweigerd')

  const metNul = instemmingInvoer({ factorscores: scores(0) })
  const nulUitslag = beoordeelVoorstel(metNul)
  expect(nulUitslag.soort).toBe('beoordeeld')
  expect(geweigerd.soort).not.toBe(nulUitslag.soort)
})

test('Spelverloop AC5 reproduceert de 18 cellen en de AC7-waarden', () => {
  expect(eoverdrachtMissie2.tijdstippen.schermVerversen.klok).toBe('13.38')
  expect(eoverdrachtMissie2.tijdstippen.dienstwissel.klok).toBe('17.00')
  expect(eoverdrachtMissie2.tijdstippen.taakWaarneming.klok).toBe('17.05')
  expect(eoverdrachtMissie2.roosters[0]?.teamVoorWissel).toBe('Wijkteam Noord')
  expect(eoverdrachtMissie2.bestemming.verzender).toBe('Mediora')
  expect(eoverdrachtMissie2.bestemming.ontvanger).toBe('Carevia')

  const doorloop = speelMissie2Door(
    eoverdrachtMissie2,
    {},
    ROOSTER_ID,
    SYNTHETISCHE_TIJD,
  )
  expect(doorloop.cellen).toHaveLength(18)
  expect(doorloop.openVelden).toEqual([
    'factorscoresPerActor',
    'persoonlijkeGewichtenPerActor',
  ])

  const motorScenario = naarMotorScenario(eoverdrachtMissie2)
  expect(motorScenario.bestemming.verzender).toBe('Mediora')
  expect(motorScenario.bestemming.ontvanger).toBe('Carevia')
  expect(motorScenario.roosters[0]?.teamVoorWissel).toBe('Wijkteam Noord')
  expect(motorScenario.roosters[0]?.teamNaWissel).toBe('Wijkteam Zuid')
  const motorCellen = berekenUitkomstcellen(motorScenario, ROOSTER_ID, SYNTHETISCHE_TIJD)
  expect(motorCellen).toHaveLength(18)

  let gezien = 0
  for (const rij of UITKOMSTTABEL) {
    for (const wereldId of ['N', 'D', 'S'] as const) {
      gezien += 1
      const verwacht = rij.cellen[wereldId]
      const cel = doorloop.cellen.find(item =>
        item.wereldId === wereldId && item.gesprekId === rij.gesprekId && item.actie === rij.actie)
      expect(cel).toBeDefined()
      const proef = voerProefUit(motorScenario, {
        id: 'kaart',
        tijdstip: SYNTHETISCHE_TIJD,
        wereldId,
        gesprekId: rij.gesprekId,
        actie: rij.actie,
        roosterId: ROOSTER_ID,
      })
      expect(proef.uitkomst.uit.map(item => ({
        klok: klokVanMinuten(item.tijdstip),
        inhoud: item.inhoud,
      }))).toEqual(LOGKAARTEN[verwacht.uit])
      expect(proef.uitkomst.in.map(item => ({
        klok: klokVanMinuten(item.tijdstip),
        inhoud: item.inhoud,
      }))).toEqual(LOGKAARTEN[verwacht.in])
      expect(cel?.uit).toEqual(LOGKAARTEN[verwacht.uit].map(item => item.inhoud))
      expect(cel?.in).toEqual(LOGKAARTEN[verwacht.in].map(item => item.inhoud))
      expect(cel?.scherm).toEqual({ soort: 'berekend', inhoud: SCHERMKAARTEN[verwacht.scherm] })
    }
  }
  expect(gezien).toBe(18)

  const sVerversen = doorloop.cellen.find(item =>
    item.wereldId === 'S' && item.gesprekId === 'laat-13.25' && item.actie === 'verversen')
  expect(sVerversen?.uit).toEqual(LOGKAARTEN['2'].map(item => item.inhoud))
  expect(sVerversen?.in).toEqual(LOGKAARTEN['2'].map(item => item.inhoud))
  expect(sVerversen?.scherm).toEqual({ soort: 'berekend', inhoud: 'Eva komt vanavond.' })

  expect(doorloop.ac7.soort).toBe('berekend')
  if (doorloop.ac7.soort === 'berekend') {
    expect(doorloop.ac7.rijen.map(rij => ({
      id: rij.id,
      dienstwissel: rij.dienstwissel,
      nieuwTeam: rij.nieuwTeam,
      vertraging: rij.vertraging,
      taakKomtBij: rij.taakKomtBij,
    }))).toEqual(AC7_BRON)
    expect(doorloop.ac7.rijen.map(rij => rij.berekendTaakKomtBij)).toEqual([
      'Oud team',
      'Juiste team',
      'Juiste team',
      'Juiste team',
      'Oud team',
    ])
    expect(doorloop.ac7.rijen[0]?.berekendTeam).toBe('Wijkteam Noord')
    expect(doorloop.ac7.rijen[4]?.berekendTeam).toBe('Wijkteam Noord')
    expect(doorloop.ac7.rijen[0]?.berekendTaakKomtBij).toBe('Oud team')
    expect(doorloop.ac7.rijen.find(rij => rij.id === 'Proef C')?.berekendTaakKomtBij).toBe('Juiste team')
  }
  expect(eoverdrachtMissie2.ac7.rijen.find(rij => rij.id === 'Proef C')?.vertraging).toBe(false)

  const openKopie = {
    ...eoverdrachtMissie2,
    tijdstippen: {
      ...eoverdrachtMissie2.tijdstippen,
      dienstwissel: { status: 'ontbreekt', vraag: 'synthetisch ontbrekende dienstwissel' },
    },
    ac7: {
      ...eoverdrachtMissie2.ac7,
      dienstwissel: { status: 'ontbreekt', vraag: 'synthetisch ontbrekende dienstwissel' },
    },
  }
  const openDoorloop = speelMissie2Door(
    openKopie,
    { dienstwissel: 1020 },
    ROOSTER_ID,
    SYNTHETISCHE_TIJD,
  )
  expect(openDoorloop.ac7.soort).toBe('open')

  const hernoemd = {
    ...eoverdrachtMissie2,
    werelden: eoverdrachtMissie2.werelden.map(wereld =>
      wereld.id === 'S' ? { ...wereld, id: 'cached' } : wereld),
  }
  const hernoemdeDoorloop = speelMissie2Door(
    hernoemd,
    {},
    ROOSTER_ID,
    SYNTHETISCHE_TIJD,
  )
  const hernoemdeCel = hernoemdeDoorloop.cellen.find(item =>
    item.wereldId === 'cached' && item.gesprekId === 'laat-13.25' && item.actie === 'verversen')
  expect(hernoemdeCel?.scherm).toEqual({ soort: 'berekend', inhoud: 'Eva komt vanavond.' })

  const aanvulling = synthetischeMotorAanvulling()
  const gemengd = {
    ...eoverdrachtMissie2,
    tijdstippen: {
      ...eoverdrachtMissie2.tijdstippen,
      eersteVerzending: eoverdrachtMissie2.tijdstippen.eersteVerzending.minutenNaMiddernacht,
      schermVerversen: 820,
      dienstwissel: 900,
      taakWaarneming: 910,
    },
    // 820, 900 en 910 zijn synthetische proefwaarden voor een half omgezette bron, geen bronwaarden.
    roosters: [{
      id: 'SYNTH-rooster',
      teamVoorWissel: 'SYNTH-team-voor',
      teamNaWissel: 'SYNTH-team-na',
    }],
  }
  const gemengdScenario = naarMotorScenario(gemengd, aanvulling)
  expect(gemengdScenario.tijdstippen.opnieuwVersturen).toBe(815)
  expect(gemengdScenario.gesprekken.find(item => item.id === 'laat-13.25')?.tijdstip).toBe(805)
  const gemengdeProef = voerProefUit(gemengdScenario, {
    id: 'gemengd-d-opnieuw',
    tijdstip: SYNTHETISCHE_TIJD,
    wereldId: 'D',
    gesprekId: 'laat-13.25',
    actie: 'opnieuw',
    roosterId: 'SYNTH-rooster',
  })
  expect(gemengdeProef.uitkomst.uit).toHaveLength(3)
})

test('Spelverloop AC2 berekent de vijf AC7-taakuitkomsten uit de scenariodata', () => {
  const bronKopie = JSON.parse(JSON.stringify(eoverdrachtMissie2)) as typeof eoverdrachtMissie2
  const doorloop = speelMissie2Door(eoverdrachtMissie2, {}, ROOSTER_ID, SYNTHETISCHE_TIJD)
  expect(doorloop.ac7.soort).toBe('berekend')
  if (doorloop.ac7.soort !== 'berekend') throw new Error('AC7 bleef open')
  expect(doorloop.ac7.rijen.find(rij => rij.id === 'Start')?.berekendTeam).toBe('Wijkteam Noord')
  expect(doorloop.ac7.rijen.find(rij => rij.id === 'Start')?.berekendTaakKomtBij).toBe('Oud team')
  expect(doorloop.ac7.rijen.find(rij => rij.id === 'Controle')?.berekendTeam).toBe('Wijkteam Noord')
  expect(doorloop.ac7.rijen.find(rij => rij.id === 'Proef A')?.berekendTaakKomtBij).toBe('Juiste team')
  expect(doorloop.ac7.rijen.find(rij => rij.id === 'Proef B')?.berekendTaakKomtBij).toBe('Juiste team')
  expect(doorloop.ac7.rijen.find(rij => rij.id === 'Proef C')?.berekendTaakKomtBij).toBe('Juiste team')
  expect(doorloop.ac7.rijen.find(rij => rij.id === 'Proef A')?.berekendTeam).toBe('Wijkteam Noord')
  expect(doorloop.ac7.rijen.find(rij => rij.id === 'Proef B')?.berekendTeam).toBe('Wijkteam Noord')
  expect(doorloop.ac7.rijen.find(rij => rij.id === 'Proef C')?.berekendTeam).toBe('Wijkteam Zuid')

  const zonderBronUitkomst = {
    ...eoverdrachtMissie2,
    ac7: {
      ...eoverdrachtMissie2.ac7,
      rijen: eoverdrachtMissie2.ac7.rijen.map(rij => ({
        ...rij,
        taakKomtBij: rij.taakKomtBij === 'Oud team' ? 'Juiste team' : 'Oud team',
      })),
    },
  }
  const herberekend = speelMissie2Door(zonderBronUitkomst, {}, ROOSTER_ID, SYNTHETISCHE_TIJD)
  expect(herberekend.ac7.soort).toBe('berekend')
  if (herberekend.ac7.soort === 'berekend') {
    expect(herberekend.ac7.rijen.find(rij => rij.id === 'Start')?.berekendTaakKomtBij).toBe('Oud team')
  }

  const zonderVertragingProefC = {
    ...eoverdrachtMissie2,
    ac7: {
      ...eoverdrachtMissie2.ac7,
      rijen: eoverdrachtMissie2.ac7.rijen.map(rij =>
        rij.id === 'Proef C' ? { ...rij, vertraging: true } : rij),
    },
  }
  const proefCvertraagd = speelMissie2Door(zonderVertragingProefC, {}, ROOSTER_ID, SYNTHETISCHE_TIJD)
  expect(proefCvertraagd.ac7.soort).toBe('berekend')
  if (proefCvertraagd.ac7.soort === 'berekend') {
    expect(proefCvertraagd.ac7.rijen.find(rij => rij.id === 'Proef C')?.berekendTaakKomtBij).toBe('Oud team')
    expect(proefCvertraagd.ac7.rijen.find(rij => rij.id === 'Proef C')?.berekendTeam).toBe('Wijkteam Noord')
  }

  const verwisseldRooster = {
    ...eoverdrachtMissie2,
    roosters: [{
      id: 'wijkteams',
      teamVoorWissel: 'Wijkteam Zuid',
      teamNaWissel: 'Wijkteam Noord',
    }],
  }
  const verwisseld = speelMissie2Door(verwisseldRooster, {}, ROOSTER_ID, SYNTHETISCHE_TIJD)
  expect(verwisseld.ac7.soort).toBe('berekend')
  if (verwisseld.ac7.soort === 'berekend') {
    expect(verwisseld.ac7.rijen.find(rij => rij.id === 'Start')?.berekendTeam).toBe('Wijkteam Zuid')
  }

  expect(eoverdrachtMissie2).toEqual(bronKopie)
})

test('Spelverloop AC3 houdt het foutmechanisme als instelbare wereldtoestand', () => {
  const productie = readFileSync(new URL('../src/simulation/spelverloop.ts', import.meta.url), 'utf8')
  expect(productie).not.toMatch(/taakBlijftBijVorigTeam:\s*true/)

  for (const wereld of eoverdrachtMissie2.werelden) {
    expect(wereld.mechanismen.taakBlijftBijVorigTeam).toBe(false)
    const normaal = berekenAc7VoorToestand(
      eoverdrachtMissie2,
      wereld.mechanismen.taakBlijftBijVorigTeam,
      ROOSTER_ID,
      SYNTHETISCHE_TIJD,
    )
    expect(normaal.soort).toBe('berekend')
    if (normaal.soort === 'berekend') {
      expect(normaal.rijen.find(rij => rij.id === 'Start')?.berekendTaakKomtBij).toBe('Juiste team')
      expect(normaal.rijen.find(rij => rij.id === 'Start')?.berekendTeam).toBe('Wijkteam Zuid')
    }
  }

  const fout = berekenAc7VoorToestand(eoverdrachtMissie2, true, ROOSTER_ID, SYNTHETISCHE_TIJD)
  expect(fout.soort).toBe('berekend')
  if (fout.soort === 'berekend') {
    expect(fout.rijen.find(rij => rij.id === 'Start')?.berekendTaakKomtBij).toBe('Oud team')
    expect(fout.rijen.find(rij => rij.id === 'Start')?.berekendTeam).toBe('Wijkteam Noord')
  }

  const uitgeschakeld = {
    ...eoverdrachtMissie2,
    overdracht: {
      ...eoverdrachtMissie2.overdracht,
      fout: {
        ...eoverdrachtMissie2.overdracht.fout,
        taakBlijftBijVorigTeam: false,
      },
    },
  }
  const hersteld = speelMissie2Door(uitgeschakeld, {}, ROOSTER_ID, SYNTHETISCHE_TIJD)
  expect(hersteld.ac7.soort).toBe('berekend')
  if (hersteld.ac7.soort === 'berekend') {
    expect(hersteld.ac7.rijen.find(rij => rij.id === 'Start')?.berekendTaakKomtBij).toBe('Juiste team')
  }

  const eerste = speelMissie2Door(eoverdrachtMissie2, {}, ROOSTER_ID, SYNTHETISCHE_TIJD)
  const tweede = speelMissie2Door(eoverdrachtMissie2, {}, ROOSTER_ID, SYNTHETISCHE_TIJD)
  expect(tweede.ac7).toEqual(eerste.ac7)
  expect(eoverdrachtMissie2.overdracht.fout.taakBlijftBijVorigTeam).toBe(true)
  expect(eoverdrachtMissie2.werelden.every(wereld => wereld.mechanismen.taakBlijftBijVorigTeam === false))
    .toBe(true)
})

test('Spelverloop AC4 gebruikt scenariodata zonder SYNTH-plaatshouders', () => {
  const motorScenario = naarMotorScenario(eoverdrachtMissie2)
  expect(motorScenario.bestemming).toEqual({
    verzender: 'Mediora',
    ontvanger: 'Carevia',
    scherm: 'Carevia',
  })
  expect(motorScenario.roosters).toEqual([{
    id: 'wijkteams',
    teamVoorWissel: 'Wijkteam Noord',
    teamNaWissel: 'Wijkteam Zuid',
  }])
  const doorloop = speelMissie2Door(eoverdrachtMissie2, {}, ROOSTER_ID, SYNTHETISCHE_TIJD)
  expect(JSON.stringify(doorloop)).not.toMatch(/SYNTH-|open-dossiersysteem|open-team/)
  expect(eoverdrachtMissie2.diensten.avond).toBe('Avonddienst')
  expect(eoverdrachtMissie2.roosters[0]?.teamVoorWissel).not.toBe('Avonddienst')
  expect(eoverdrachtMissie2.gedragsregels.bevestigingOntvangendePartij.vereist).toBe(true)
  expect(openPunten().some(punt => punt.tekst === OPEN_PUNT_GEDRAGSREGELS_MISSIE2)).toBe(true)
})

test('Spelverloop AC6 controle en harde regels', () => {
  const productie = readFileSync(new URL('../src/simulation/spelverloop.ts', import.meta.url), 'utf8')
  const testbron = readFileSync(new URL('./spelverloop.test.ts', import.meta.url), 'utf8')
  expect(productie).not.toMatch(/Math\.random/)
  expect(productie).not.toMatch(/\bDate\b/)
  expect(productie).not.toMatch(/localStorage|sessionStorage|document\.|window\./)
  expect(productie).not.toMatch(/from ['"]react/)
  expect(productie).not.toMatch(/from ['"].*scenarios/)
  expect(productie).not.toMatch(/openai|anthropic|chatgpt/i)
  expect(testbron).toContain('SYNTHETISCHE TESTGEGEVENS')
  expect(testbron).toContain('TEST-')

  const start = maakSpelverloop({
    missie2Scenario: motorScenarioVanBron(),
    planner: plannerInvoer(),
  })
  const eerste = kiesProef(start, {
    id: 'AC6',
    tijdstip: SYNTHETISCHE_TIJD,
    wereldId: 'D',
    gesprekId: 'laat-13.25',
    actie: 'geen',
    roosterId: ROOSTER_ID,
  })
  const tweede = kiesProef(start, {
    id: 'AC6',
    tijdstip: SYNTHETISCHE_TIJD,
    wereldId: 'D',
    gesprekId: 'laat-13.25',
    actie: 'geen',
    roosterId: ROOSTER_ID,
  })
  expect(tweede.proef).toEqual(eerste.proef)

  const punten = openPunten().map(punt => punt.tekst)
  expect(punten).toContain(OPEN_PUNT_VOORUITBLIK_AFHANKELIJKHEID_ELDERS)
  expect(punten).toContain(OPEN_PUNT_TRAGE_PLANNER)
  expect(punten).toContain(OPEN_PUNT_AFSPRAKEN_EN_TOEZICHT)
  expect(punten).toContain(OPEN_PUNT_GEDRAGSREGELS_MISSIE2)
  expect(testbron).not.toMatch(/test\('[^']*wachtend/)
  expect(testbron).not.toMatch(/test\.todo|test\.skip/)
  expect(isOntbrekend(eoverdrachtMissie2.gewichten.factorscoresPerActor)).toBe(true)
  expect(ontbrekendeScoreTeltAlsInstemming(eoverdrachtMissie2.gewichten.factorscoresPerActor)).toBe(false)
})
