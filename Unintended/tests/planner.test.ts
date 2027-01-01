import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import {
  beoordeelMissie2,
  voerProefUit,
  type Missie2Scenario,
  type ProefInvoer,
} from '../src/simulation/missie2'
import {
  Validatiefout,
  Planningsfout,
  bekijkSporen,
  berekenVooruitblik,
  bevestigActie,
  bewaarHerstartpunt,
  controleerEindtoestand,
  controleerLivegang,
  keerTerugNaarHerstartpunt,
  kopieerToestand,
  maakPlannerToestand,
  planWerkIn,
  stopPlanning,
  valideerPlannerInvoer,
  voerPlanningUit,
  werkKostenEnAfsprakenBij,
  werkRouteBij,
  type PlannerInvoer,
  type PlannerToestand,
} from '../src/simulation/planner'

/**
 * SYNTHETISCHE TESTGEGEVENS
 * Alle waarden in dit bestand zijn verzonnen testdata met het voorvoegsel TEST-.
 * Ze zijn geen spelparameters, tijden, namen of personages uit CAR-105 of Spelontwerp v3.
 * De controle met de echte waarden blijft bij de reviewer buiten de repo.
 */

const SPELREGELVERSIE = 'TEST-spelregels-synthetisch-1'

function basisInvoer(aanpassing: Partial<PlannerInvoer> = {}): PlannerInvoer {
  const invoer: PlannerInvoer = {
    spelregelVersie: SPELREGELVERSIE,
    huidigeTijd: 10,
    planningshorizon: { begin: 0, eind: 80 },
    acties: [
      { soort: 'TEST-werk', tijdkosten: 5, bezetting: 1 },
      { soort: 'TEST-kort', tijdkosten: 2, bezetting: 1 },
      { soort: 'TEST-paar', tijdkosten: 4, bezetting: 2 },
      { soort: 'TEST-bevestig', tijdkosten: 3, bezetting: 1 },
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
        id: 'TEST-opdracht-b',
        actieSoort: 'TEST-kort',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: ['TEST-opdracht-a'],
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
        id: 'TEST-route-definitief',
        soort: 'definitief',
        opdrachtIds: ['TEST-opdracht-a', 'TEST-opdracht-b'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
      {
        id: 'TEST-route-pilot',
        soort: 'pilot',
        opdrachtIds: ['TEST-opdracht-c'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
    ],
    specialisten: [
      { id: 'TEST-specialist-1', beschikbaarVan: 0, beschikbaarTot: 80 },
      { id: 'TEST-specialist-2', beschikbaarVan: 0, beschikbaarTot: 80 },
    ],
    verplichteTestperiode: {
      duur: 3,
      afhankelijkVan: ['TEST-opdracht-b'],
      specialistIds: ['TEST-specialist-2'],
    },
    reserveringen: [],
    onzekereLevertijden: [],
    kosten: 7,
    afspraken: [{ id: 'TEST-afspraak-1', tekst: 'TEST-afspraaktekst-een' }],
    kritiekeTaken: [],
    terugvalroutes: [],
    sporen: [{ id: 'TEST-spoor-1', tekst: 'TEST-spoor-tekst' }],
    planning: [],
  }
  return { ...invoer, ...aanpassing }
}

function toestand(aanpassing: Partial<PlannerInvoer> = {}): PlannerToestand {
  return maakPlannerToestand(basisInvoer(aanpassing))
}

function missie2Scenario(): Missie2Scenario {
  return {
    versie: 'TEST-missie2-synthetisch-1',
    tijdstippen: {
      eersteVerzending: 20,
      wijzigingNaGesprek: 4,
      opnieuwVersturen: 30,
      schermVerversen: 32,
      waarneming: 40,
      aankomstDirect: 24,
      aankomstVertraagd: 36,
      dienstwissel: 34,
      taakWaarneming: 38,
    },
    gesprekken: [{ id: 'TEST-gesprek', tijdstip: 22 }],
    acties: ['geen', 'opnieuw', 'verversen'],
    inhoud: {
      voorWijziging: 'TEST-INHOUD-OUD',
      naWijziging: 'TEST-INHOUD-NIEUW',
    },
    bestemming: {
      verzender: 'TEST-bron',
      ontvanger: 'TEST-doel',
      scherm: 'TEST-scherm',
    },
    roosters: [{ id: 'TEST-rooster', teamVoorWissel: 'TEST-team-a', teamNaWissel: 'TEST-team-b' }],
    werelden: [
      {
        id: 'TEST-wereld',
        mechanismen: {
          correctieVertrektNiet: true,
          oudBerichtOverschrijft: false,
          taakBlijftBijVorigTeam: false,
          correctieVertraagd: false,
        },
      },
    ],
  }
}

function missie2Proef(id: string, extra: Partial<ProefInvoer> = {}) {
  return voerProefUit(missie2Scenario(), {
    id,
    tijdstip: 10,
    wereldId: 'TEST-wereld',
    gesprekId: 'TEST-gesprek',
    actie: 'geen',
    roosterId: 'TEST-rooster',
    ...extra,
  })
}

test('AC1 klok loopt alleen bij inplannen of bevestigen', () => {
  const start = toestand()
  const tijdVoor = start.huidigeTijd
  const sporen = bekijkSporen(start)
  expect(sporen.huidigeTijd).toBe(tijdVoor)
  expect(start.huidigeTijd).toBe(tijdVoor)

  const vooruitblik = berekenVooruitblik(start)
  expect(vooruitblik.huidigeTijd).toBe(tijdVoor)
  expect(start.huidigeTijd).toBe(tijdVoor)
  expect(start.planning).toEqual([])

  const gepland = planWerkIn(start, 'TEST-opdracht-a', 10)
  expect(gepland.toestand.huidigeTijd).toBe(tijdVoor)
  expect(start.huidigeTijd).toBe(tijdVoor)

  const bevestigd = bevestigActie(gepland.toestand, 'TEST-bevestig', ['TEST-specialist-2'])
  expect(bevestigd.toestand.huidigeTijd).toBe(13)
  expect(gepland.toestand.huidigeTijd).toBe(tijdVoor)
})

test('AC2 specialist voert niet twee opdrachten tegelijk uit', () => {
  const start = toestand({
    opdrachten: [
      ...basisInvoer().opdrachten,
      {
        id: 'TEST-opdracht-d',
        actieSoort: 'TEST-kort',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: null,
      },
    ],
  })
  const eerste = planWerkIn(start, 'TEST-opdracht-a', 10)
  expect(() => planWerkIn(eerste.toestand, 'TEST-opdracht-d', 12)).toThrow(/al bezet/)
  expect(eerste.toestand.planning).toHaveLength(1)
  expect(eerste.toestand.planning[0]?.opdrachtId).toBe('TEST-opdracht-a')
  expect(eerste.toestand.huidigeTijd).toBe(10)

  const aansluitend = planWerkIn(eerste.toestand, 'TEST-opdracht-d', 15)
  expect(aansluitend.toestand.planning.map(item => item.opdrachtId).sort()).toEqual([
    'TEST-opdracht-a',
    'TEST-opdracht-d',
  ])

  const parallel = planWerkIn(start, 'TEST-opdracht-c', 10)
  const beide = planWerkIn(parallel.toestand, 'TEST-opdracht-a', 10)
  expect(beide.toestand.planning).toHaveLength(2)
})

test('AC3 vroegste haalbare einddatum', () => {
  const start = toestand()
  const basis = berekenVooruitblik(start)
  const definitief = basis.routes.find(route => route.routeId === 'TEST-route-definitief')
  expect(definitief?.haalbaar).toBe(true)
  // a start 10 duur 5 -> 15; b start 15 duur 2 -> 17; test start 17 duur 3 -> 20
  expect(definitief?.vroegsteEinddatum).toBe(20)
  expect(definitief?.stappen.find(stap => stap.id === 'TEST-opdracht-b')?.start).toBe(15)
  expect(definitief?.stappen.find(stap => stap.id === 'verplichteTestperiode')?.eind).toBe(20)

  const latereBezetting = toestand({
    specialisten: [
      { id: 'TEST-specialist-1', beschikbaarVan: 18, beschikbaarTot: 80 },
      { id: 'TEST-specialist-2', beschikbaarVan: 0, beschikbaarTot: 80 },
    ],
  })
  const naBezetting = berekenVooruitblik(latereBezetting)
  const routeNaBezetting = naBezetting.routes.find(route => route.routeId === 'TEST-route-definitief')
  expect(routeNaBezetting?.stappen.find(stap => stap.id === 'TEST-opdracht-a')?.start).toBe(18)
  expect(routeNaBezetting?.vroegsteEinddatum).toBe(28)

  const zonderAfhankelijkheid = toestand({
    opdrachten: basisInvoer().opdrachten.map(item =>
      item.id === 'TEST-opdracht-b'
        ? { ...item, afhankelijkVan: [], specialistIds: ['TEST-specialist-2'] }
        : item,
    ),
  })
  const zonder = berekenVooruitblik(zonderAfhankelijkheid)
  const routeZonder = zonder.routes.find(route => route.routeId === 'TEST-route-definitief')
  expect(routeZonder?.stappen.find(stap => stap.id === 'TEST-opdracht-b')?.start).toBe(10)
  expect(routeZonder?.vroegsteEinddatum).toBe(15)

  const langereTest = toestand({
    verplichteTestperiode: {
      duur: 9,
      afhankelijkVan: ['TEST-opdracht-b'],
      specialistIds: ['TEST-specialist-2'],
    },
  })
  const naTest = berekenVooruitblik(langereTest)
  expect(naTest.routes.find(route => route.routeId === 'TEST-route-definitief')?.vroegsteEinddatum).toBe(26)
})

test('AC4 onzekere levertijden staan apart', () => {
  const zonder = berekenVooruitblik(toestand({ onzekereLevertijden: [] }))
  expect(zonder.onzekereLevertijden).toEqual([])
  expect(zonder.vroegsteEinddatum).toBe(20)

  const metA = berekenVooruitblik(toestand({
    onzekereLevertijden: [{ id: 'TEST-levertijd-1', opdrachtId: 'TEST-opdracht-a', waarde: 11 }],
  }))
  const metB = berekenVooruitblik(toestand({
    onzekereLevertijden: [{ id: 'TEST-levertijd-1', opdrachtId: 'TEST-opdracht-a', waarde: 19 }],
  }))
  expect(metA.onzekereLevertijden).toEqual([
    { id: 'TEST-levertijd-1', opdrachtId: 'TEST-opdracht-a', waarde: 11 },
  ])
  expect(metB.onzekereLevertijden[0]?.waarde).toBe(19)
  expect(metA.vroegsteEinddatum).toBe(zonder.vroegsteEinddatum)
  expect(metB.vroegsteEinddatum).toBe(zonder.vroegsteEinddatum)
  expect(metA.routes[0]?.gebruikteTijden).toEqual(zonder.routes[0]?.gebruikteTijden)
})

test('AC5 laatste haalbare route valt weg', () => {
  const gedeeldeTest = {
    duur: 3,
    afhankelijkVan: [] as string[],
    specialistIds: [] as string[],
  }
  const tweeRoutes = toestand({
    planningshorizon: { begin: 0, eind: 40 },
    verplichteTestperiode: gedeeldeTest,
  })
  const beide = berekenVooruitblik(tweeRoutes)
  expect(beide.laatsteRouteWeggevallen).toBe(false)
  expect(beide.routes.filter(route => route.haalbaar).length).toBeGreaterThan(1)

  const eenValtWeg = toestand({
    planningshorizon: { begin: 0, eind: 16 },
    verplichteTestperiode: gedeeldeTest,
  })
  const eenOver = berekenVooruitblik(eenValtWeg)
  expect(eenOver.routes.find(route => route.routeId === 'TEST-route-definitief')?.haalbaar).toBe(false)
  expect(eenOver.routes.find(route => route.routeId === 'TEST-route-pilot')?.haalbaar).toBe(true)
  expect(eenOver.laatsteRouteWeggevallen).toBe(false)
  expect(eenOver.keuzes).toEqual([])

  const laatsteWeg = toestand({
    planningshorizon: { begin: 0, eind: 14 },
    verplichteTestperiode: gedeeldeTest,
  })
  const verloren = berekenVooruitblik(laatsteWeg)
  expect(verloren.laatsteRouteWeggevallen).toBe(true)
  expect(verloren.teLateStap).not.toBeNull()
  expect(verloren.teLateStap?.id.length).toBeGreaterThan(0)
  expect(verloren.teLateStap?.gegevens.length).toBeGreaterThan(0)
  expect(verloren.keuzes).toEqual(['stoppen'])

  const gestopt = stopPlanning(laatsteWeg)
  expect(gestopt.toestand.gestopt).toBe(true)
  expect(gestopt.bewerking).toBe('stopPlanning')
})

test('AC6 herstartpunten na missie 2 en missie 4', () => {
  const fout1 = missie2Proef('TEST-proef-fout-1')
  const fout2 = missie2Proef('TEST-proef-fout-2', { tijdstip: 11 })
  const onderscheid = missie2Proef('TEST-proef-onderscheid', { actie: 'opnieuw', tijdstip: 12 })
  const beoordeling = beoordeelMissie2([fout1, fout2, onderscheid])
  expect(beoordeling.afgerond).toBe(true)

  const start = toestand()
  const naBewaren = bewaarHerstartpunt(start, 2, beoordeling.afgerond)
  expect(naBewaren.bewaard).toBe(true)
  expect(naBewaren.toestand.herstartpunten).toHaveLength(1)
  naBewaren.toestand.kosten = 50
  naBewaren.toestand.afspraken[0]!.tekst = 'TEST-gedeelde-referentie'
  expect(naBewaren.toestand.herstartpunten[0]?.kosten).toBe(7)
  expect(naBewaren.toestand.herstartpunten[0]?.afspraken[0]?.tekst).toBe('TEST-afspraaktekst-een')
  naBewaren.toestand.kosten = 7
  naBewaren.toestand.afspraken[0]!.tekst = 'TEST-afspraaktekst-een'

  const gepland = planWerkIn(naBewaren.toestand, 'TEST-opdracht-a', 10)
  const gewijzigd = werkKostenEnAfsprakenBij(gepland.toestand, 21, [
    { id: 'TEST-afspraak-2', tekst: 'TEST-afspraaktekst-twee' },
  ])
  expect(gewijzigd.toestand.kosten).toBe(21)
  expect(naBewaren.toestand.herstartpunten[0]?.kosten).toBe(7)
  expect(naBewaren.toestand.herstartpunten[0]?.afspraken[0]?.id).toBe('TEST-afspraak-1')

  gewijzigd.toestand.kosten = 99
  gewijzigd.toestand.afspraken[0]!.tekst = 'TEST-gewijzigd'
  expect(naBewaren.toestand.herstartpunten[0]?.kosten).toBe(7)
  expect(naBewaren.toestand.herstartpunten[0]?.afspraken[0]?.tekst).toBe('TEST-afspraaktekst-een')

  const terug = keerTerugNaarHerstartpunt(gewijzigd.toestand)
  expect(terug.toestand.huidigeTijd).toBe(10)
  expect(terug.toestand.planning).toEqual([])
  expect(terug.toestand.kosten).toBe(7)
  expect(terug.toestand.afspraken).toEqual([{ id: 'TEST-afspraak-1', tekst: 'TEST-afspraaktekst-een' }])

  const naMissie4 = bewaarHerstartpunt(
    werkKostenEnAfsprakenBij(terug.toestand, 4, [{ id: 'TEST-afspraak-4', tekst: 'TEST-afspraaktekst-vier' }]).toestand,
    4,
    true,
  )
  const later = werkKostenEnAfsprakenBij(naMissie4.toestand, 30, [
    { id: 'TEST-afspraak-5', tekst: 'TEST-afspraaktekst-vijf' },
  ])
  const terug4 = keerTerugNaarHerstartpunt(later.toestand)
  expect(terug4.toestand.kosten).toBe(4)
  expect(terug4.toestand.afspraken[0]?.id).toBe('TEST-afspraak-4')

  const nietAfgerond = beoordeelMissie2([fout1])
  expect(nietAfgerond.afgerond).toBe(false)
  const geweigerd = bewaarHerstartpunt(start, 2, nietAfgerond.afgerond)
  expect(geweigerd.bewaard).toBe(false)
  expect(geweigerd.toestand.herstartpunten).toEqual([])
})

test('AC7 reserveringen hangen af van het boekingsmoment', () => {
  const reservering = {
    id: 'TEST-reservering-1',
    specialistId: 'TEST-specialist-1',
    regels: [
      { boekingVan: 0, boekingTot: 20, gereserveerdVan: 30, gereserveerdTot: 36 },
      { boekingVan: 20, boekingTot: 80, gereserveerdVan: 50, gereserveerdTot: 58 },
    ],
  }
  const vroeg = toestand({
    huidigeTijd: 10,
    reserveringen: [reservering],
  })
  const vroegBlik = berekenVooruitblik(vroeg)
  const vroegRoute = vroegBlik.routes.find(route => route.routeId === 'TEST-route-definitief')
  expect(vroegRoute?.gebruikteReserveringen[0]?.gereserveerdVan).toBe(30)
  expect(() => planWerkIn(vroeg, 'TEST-opdracht-a', 30)).toThrow(Planningsfout)
  const vroegNa = planWerkIn(vroeg, 'TEST-opdracht-a', 36)
  expect(vroegNa.toestand.planning[0]?.start).toBe(36)

  const opGrens = toestand({
    huidigeTijd: 20,
    reserveringen: [reservering],
  })
  const grensBlik = berekenVooruitblik(opGrens)
  expect(grensBlik.routes[0]?.gebruikteReserveringen[0]?.gereserveerdVan).toBe(50)
  expect(() => planWerkIn(opGrens, 'TEST-opdracht-a', 50)).toThrow(Planningsfout)
  const laatNa = planWerkIn(opGrens, 'TEST-opdracht-a', 58)
  expect(laatNa.toestand.planning[0]?.start).toBe(58)

  const eigenWerk = toestand({
    huidigeTijd: 10,
    reserveringen: [reservering],
    opdrachten: basisInvoer().opdrachten.map(item =>
      item.id === 'TEST-opdracht-a' ? { ...item, reserveringId: 'TEST-reservering-1' } : item,
    ),
  })
  const gereserveerd = planWerkIn(eigenWerk, 'TEST-opdracht-a', 30)
  expect(gereserveerd.toestand.planning[0]?.start).toBe(30)
})

test('AC8 verlies aan het einde van de planningshorizon', () => {
  const voorEinde = toestand({ huidigeTijd: 79 })
  const nogNiet = controleerEindtoestand(voorEinde)
  expect(nogNiet.aanEindeHorizon).toBe(false)
  expect(nogNiet.verloren).toBe(false)

  const zonderRoute = toestand({
    huidigeTijd: 80,
    routes: [
      {
        id: 'TEST-route-definitief',
        soort: 'definitief',
        opdrachtIds: ['TEST-opdracht-a', 'TEST-opdracht-b'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
    ],
  })
  expect(controleerEindtoestand(zonderRoute).verloren).toBe(true)

  const alleenPilot = toestand({
    huidigeTijd: 80,
    routes: [
      {
        id: 'TEST-route-pilot',
        soort: 'pilot',
        opdrachtIds: ['TEST-opdracht-c'],
        zelfstandigeVolledigeDienstcyclus: true,
      },
    ],
  })
  expect(controleerEindtoestand(alleenPilot).verloren).toBe(true)

  const definitiefOnvolledig = toestand({
    huidigeTijd: 80,
    routes: [
      {
        id: 'TEST-route-definitief',
        soort: 'definitief',
        opdrachtIds: ['TEST-opdracht-a'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
    ],
  })
  expect(controleerEindtoestand(definitiefOnvolledig).verloren).toBe(true)

  const geslaagd = werkRouteBij(
    toestand({ huidigeTijd: 80 }),
    'TEST-route-definitief',
    true,
  )
  const eind = controleerEindtoestand(geslaagd.toestand)
  expect(eind.aanEindeHorizon).toBe(true)
  expect(eind.verloren).toBe(false)
})

test('AC9 kritieke taak stopt livegang', () => {
  const blok = toestand({
    kritiekeTaken: [{
      id: 'TEST-taak-kritiek',
      kritiek: true,
      opgevolgd: false,
      terugvalrouteId: null,
    }],
  })
  const gestopt = controleerLivegang(blok)
  expect(gestopt.livegangGestopt).toBe(true)
  expect(gestopt.taakId).toBe('TEST-taak-kritiek')

  const metTerugval = toestand({
    terugvalroutes: [{ id: 'TEST-terugval-1' }],
    kritiekeTaken: [{
      id: 'TEST-taak-kritiek',
      kritiek: true,
      opgevolgd: false,
      terugvalrouteId: 'TEST-terugval-1',
    }],
  })
  expect(controleerLivegang(metTerugval).livegangGestopt).toBe(false)

  const opgevolgd = toestand({
    kritiekeTaken: [{
      id: 'TEST-taak-kritiek',
      kritiek: true,
      opgevolgd: true,
      terugvalrouteId: null,
    }],
  })
  expect(controleerLivegang(opgevolgd).livegangGestopt).toBe(false)

  const nietKritiek = toestand({
    kritiekeTaken: [{
      id: 'TEST-taak-gewoon',
      kritiek: false,
      opgevolgd: false,
      terugvalrouteId: null,
    }],
  })
  expect(controleerLivegang(nietKritiek).livegangGestopt).toBe(false)
})

test('AC10 ontbrekende invoer geeft een validatiefout', () => {
  const geldig = basisInvoer()
  expect(valideerPlannerInvoer(geldig).spelregelVersie).toBe(SPELREGELVERSIE)
  expect(valideerPlannerInvoer({ ...geldig, onzekereLevertijden: [] }).onzekereLevertijden).toEqual([])
  expect(valideerPlannerInvoer({ ...geldig, reserveringen: [] }).reserveringen).toEqual([])

  const zonder = (veld: keyof PlannerInvoer) => {
    const kopie = { ...geldig } as Record<string, unknown>
    delete kopie[veld]
    return kopie
  }
  expect(() => valideerPlannerInvoer(zonder('spelregelVersie'))).toThrow(/spelregelVersie/)
  expect(() => valideerPlannerInvoer(zonder('planningshorizon'))).toThrow(/planningshorizon/)
  expect(() => valideerPlannerInvoer(zonder('verplichteTestperiode'))).toThrow(/verplichteTestperiode/)
  expect(() => valideerPlannerInvoer(zonder('reserveringen'))).toThrow(/reserveringen/)
  expect(() => valideerPlannerInvoer({
    ...geldig,
    acties: [{ soort: 'TEST-werk', bezetting: 1 }],
  })).toThrow(/tijdkosten/)
  expect(() => valideerPlannerInvoer({
    ...geldig,
    opdrachten: geldig.opdrachten.map(item => {
      const { afhankelijkVan: _weg, ...rest } = item
      return rest
    }),
  })).toThrow(/afhankelijkVan/)
  expect(() => valideerPlannerInvoer({
    ...geldig,
    acties: geldig.acties.map(item => {
      const { bezetting: _weg, ...rest } = item
      return rest
    }),
  })).toThrow(/bezetting/)

  expect(() => valideerPlannerInvoer({
    ...geldig,
    opdrachten: geldig.opdrachten.map(item =>
      item.id === 'TEST-opdracht-b' ? { ...item, afhankelijkVan: ['TEST-onbekend'] } : item,
    ),
  })).toThrow(/onbekende opdracht TEST-onbekend/)
  expect(() => valideerPlannerInvoer({
    ...geldig,
    opdrachten: geldig.opdrachten.map(item =>
      item.id === 'TEST-opdracht-a' ? { ...item, specialistIds: ['TEST-onbekende-specialist'] } : item,
    ),
  })).toThrow(/onbekende specialist TEST-onbekende-specialist/)
  expect(() => valideerPlannerInvoer({
    ...geldig,
    opdrachten: [
      { ...geldig.opdrachten[0]!, afhankelijkVan: ['TEST-opdracht-b'] },
      { ...geldig.opdrachten[1]!, afhankelijkVan: ['TEST-opdracht-a'] },
      geldig.opdrachten[2]!,
    ],
  })).toThrow(/cyclus/)
})

test('AC11 herleidbaarheid en versie van spelregels', () => {
  const start = toestand({ spelregelVersie: 'TEST-spelregels-synthetisch-2' })
  const uitkomsten = [
    bekijkSporen(start),
    berekenVooruitblik(start),
    planWerkIn(start, 'TEST-opdracht-a', 10),
    bevestigActie(start, 'TEST-bevestig', ['TEST-specialist-2']),
    bewaarHerstartpunt(start, 2, true),
    keerTerugNaarHerstartpunt(bewaarHerstartpunt(start, 2, true).toestand),
    controleerLivegang(start),
    controleerEindtoestand(start),
    stopPlanning(start),
  ]
  for (const uitkomst of uitkomsten) {
    expect(uitkomst.spelregelVersie).toBe('TEST-spelregels-synthetisch-2')
    expect(uitkomst.bewerking.length).toBeGreaterThan(0)
    expect(uitkomst.gegevens.length).toBeGreaterThan(0)
  }
  const blik = berekenVooruitblik(start)
  const route = blik.routes.find(item => item.routeId === 'TEST-route-definitief')
  expect(route?.gebruikteTijden.length).toBeGreaterThan(0)
  expect(route?.gebruikteAfhankelijkheden.length).toBeGreaterThan(0)
  expect(route?.gebruikteBezetting.length).toBeGreaterThan(0)
  expect(route?.gebruikteTestperiode.duur).toBe(3)
  expect(route?.gebruikteReserveringen).toEqual([])
})

test('AC12 deterministisch en onafhankelijk', () => {
  const invoer = basisInvoer({
    onzekereLevertijden: [{ id: 'TEST-levertijd-1', opdrachtId: 'TEST-opdracht-c', waarde: 4 }],
  })
  const kopie = JSON.parse(JSON.stringify(invoer)) as PlannerInvoer
  const eerste = berekenVooruitblik(maakPlannerToestand(invoer))
  const tweede = berekenVooruitblik(maakPlannerToestand(invoer))
  expect(tweede).toEqual(eerste)
  expect(invoer).toEqual(kopie)

  const omgekeerd = basisInvoer({
    opdrachten: [...basisInvoer().opdrachten].reverse(),
    specialisten: [...basisInvoer().specialisten].reverse(),
    routes: [...basisInvoer().routes].reverse(),
    acties: [...basisInvoer().acties].reverse(),
    onzekereLevertijden: [{ id: 'TEST-levertijd-1', opdrachtId: 'TEST-opdracht-c', waarde: 4 }],
  })
  expect(berekenVooruitblik(maakPlannerToestand(omgekeerd))).toEqual(eerste)
  expect(eerste.gekozenRouteId).toBe('TEST-route-definitief')
  expect(berekenVooruitblik(maakPlannerToestand(omgekeerd)).gekozenRouteId).toBe('TEST-route-definitief')

  const bron = readFileSync(new URL('../src/simulation/planner.ts', import.meta.url), 'utf8')
  expect(bron).not.toMatch(/Math\.random/)
  expect(bron).not.toMatch(/\bDate\b/)
  expect(bron).not.toMatch(/localStorage|sessionStorage|document\.|window\./)
  expect(bron).not.toMatch(/from ['"]react/)
  expect(bron).not.toMatch(/^import /m)
})

test('AC13 synthetische tests en controle door reviewer', () => {
  const testbron = readFileSync(new URL('./planner.test.ts', import.meta.url), 'utf8')
  expect(testbron).toContain('SYNTHETISCHE TESTGEGEVENS')
  expect(testbron).toContain('TEST-')
  expect(testbron).toContain('geen spelparameters, tijden, namen of personages uit CAR-105')
  const productie = readFileSync(new URL('../src/simulation/planner.ts', import.meta.url), 'utf8')
  expect(productie).not.toMatch(/CAR-105/)
  expect(productie).not.toMatch(/Elias|Middenwaard|eOverdracht/)
  expect(berekenVooruitblik(toestand()).spelregelVersie).toBe(SPELREGELVERSIE)
})

test('vroegste einddatum kiest een betere volgorde dan alfabetische inzet', () => {
  const blik = berekenVooruitblik(toestand({
    huidigeTijd: 0,
    planningshorizon: { begin: 0, eind: 12 },
    acties: [
      { soort: 'TEST-lang', tijdkosten: 5, bezetting: 1 },
      { soort: 'TEST-kort', tijdkosten: 2, bezetting: 1 },
      { soort: 'TEST-keten', tijdkosten: 10, bezetting: 1 },
    ],
    opdrachten: [
      {
        id: 'TEST-a',
        actieSoort: 'TEST-lang',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: null,
      },
      {
        id: 'TEST-b',
        actieSoort: 'TEST-kort',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: null,
      },
      {
        id: 'TEST-c',
        actieSoort: 'TEST-keten',
        specialistIds: ['TEST-specialist-2'],
        afhankelijkVan: ['TEST-b'],
        reserveringId: null,
      },
    ],
    routes: [{
      id: 'TEST-route-volgorde',
      soort: 'definitief',
      opdrachtIds: ['TEST-a', 'TEST-b', 'TEST-c'],
      zelfstandigeVolledigeDienstcyclus: false,
    }],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
  }))
  expect(blik.vroegsteEinddatum).toBe(12)
  expect(blik.laatsteRouteWeggevallen).toBe(false)
  expect(blik.routes[0]?.stappen.find(stap => stap.id === 'TEST-b')?.start).toBe(0)
  expect(blik.routes[0]?.stappen.find(stap => stap.id === 'TEST-c')?.start).toBe(2)
})

test('bevestigde actie houdt bezetting vast en weigert dubbele specialisten', () => {
  const start = toestand({
    huidigeTijd: 0,
    acties: [
      ...basisInvoer().acties,
      { soort: 'TEST-twee', tijdkosten: 5, bezetting: 2 },
    ],
  })
  expect(() => bevestigActie(start, 'TEST-twee', ['TEST-specialist-1', 'TEST-specialist-1']))
    .toThrow(/dubbele id/)
  const bevestigd = bevestigActie(start, 'TEST-bevestig', ['TEST-specialist-1'])
  expect(bevestigd.toestand.bevestigdeActies).toHaveLength(1)
  expect(bevestigd.toestand.huidigeTijd).toBe(3)
  expect(() => planWerkIn(bevestigd.toestand, 'TEST-opdracht-a', 0)).toThrow(/al bezet/)
})

test('tijdgrenzen: half-open perioden, gelijke einddatums en lege planning', () => {
  const start = toestand({ planning: [] })
  expect(start.planning).toEqual([])
  const eerste = planWerkIn(start, 'TEST-opdracht-a', 10)
  const aansluitend = planWerkIn(eerste.toestand, 'TEST-opdracht-b', 15)
  expect(aansluitend.toestand.planning.find(item => item.opdrachtId === 'TEST-opdracht-a')?.eind).toBe(15)
  expect(aansluitend.toestand.planning.find(item => item.opdrachtId === 'TEST-opdracht-b')?.start).toBe(15)

  const blik = berekenVooruitblik(toestand({
    routes: [
      {
        id: 'TEST-route-z',
        soort: 'definitief',
        opdrachtIds: ['TEST-opdracht-c'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
      {
        id: 'TEST-route-a',
        soort: 'definitief',
        opdrachtIds: ['TEST-opdracht-c'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
    ],
    verplichteTestperiode: {
      duur: 3,
      afhankelijkVan: ['TEST-opdracht-c'],
      specialistIds: [],
    },
  }))
  const eindA = blik.routes.find(route => route.routeId === 'TEST-route-a')?.vroegsteEinddatum
  const eindZ = blik.routes.find(route => route.routeId === 'TEST-route-z')?.vroegsteEinddatum
  expect(eindA).toBe(eindZ)
  expect(blik.gekozenRouteId).toBe('TEST-route-a')

  const kopie = kopieerToestand(start)
  kopie.kosten = 1
  expect(start.kosten).toBe(7)
})

test('vooruit plannen verschuift de klok en het boekingsmoment niet', () => {
  const reservering = {
    id: 'TEST-reservering-1',
    specialistId: 'TEST-specialist-1',
    regels: [
      { boekingVan: 0, boekingTot: 20, gereserveerdVan: 30, gereserveerdTot: 36 },
      { boekingVan: 20, boekingTot: 80, gereserveerdVan: 50, gereserveerdTot: 58 },
    ],
  }
  const start = toestand({
    huidigeTijd: 10,
    reserveringen: [reservering],
    acties: [
      ...basisInvoer().acties,
      { soort: 'TEST-langwerk', tijdkosten: 15, bezetting: 1 },
    ],
    opdrachten: [
      ...basisInvoer().opdrachten,
      {
        id: 'TEST-opdracht-toekomst',
        actieSoort: 'TEST-langwerk',
        specialistIds: ['TEST-specialist-2'],
        afhankelijkVan: [],
        reserveringId: null,
      },
    ],
  })
  const gepland = planWerkIn(start, 'TEST-opdracht-toekomst', 22)
  expect(gepland.toestand.planning[0]?.eind).toBe(37)
  expect(gepland.toestand.huidigeTijd).toBe(10)
  const blik = berekenVooruitblik(gepland.toestand)
  expect(blik.huidigeTijd).toBe(10)
  expect(blik.routes[0]?.gebruikteReserveringen[0]?.boekingsmoment).toBe(10)
  expect(blik.routes[0]?.gebruikteReserveringen[0]?.gereserveerdVan).toBe(30)
})

test('meegegeven planning wordt gevalideerd zonder stille correctie', () => {
  const geldig = basisInvoer({
    planning: [{
      opdrachtId: 'TEST-opdracht-a',
      start: 10,
      eind: 15,
      specialistIds: ['TEST-specialist-1'],
      boekingsmoment: 10,
    }],
  })
  expect(valideerPlannerInvoer(geldig).planning[0]?.eind).toBe(15)

  expect(() => valideerPlannerInvoer(basisInvoer({
    planning: [{
      opdrachtId: 'TEST-opdracht-a',
      start: 10,
      eind: 12,
      specialistIds: ['TEST-specialist-1'],
      boekingsmoment: 10,
    }],
  }))).toThrow(/duur/)

  expect(() => valideerPlannerInvoer(basisInvoer({
    opdrachten: [
      ...basisInvoer().opdrachten,
      {
        id: 'TEST-opdracht-d',
        actieSoort: 'TEST-kort',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: null,
      },
    ],
    planning: [
      {
        opdrachtId: 'TEST-opdracht-a',
        start: 10,
        eind: 15,
        specialistIds: ['TEST-specialist-1'],
        boekingsmoment: 10,
      },
      {
        opdrachtId: 'TEST-opdracht-d',
        start: 12,
        eind: 14,
        specialistIds: ['TEST-specialist-1'],
        boekingsmoment: 10,
      },
    ],
  }))).toThrow(/overlap/)

  expect(() => valideerPlannerInvoer(basisInvoer({
    planning: [
      {
        opdrachtId: 'TEST-opdracht-b',
        start: 10,
        eind: 12,
        specialistIds: ['TEST-specialist-1'],
        boekingsmoment: 10,
      },
    ],
  }))).toThrow(/afhankelijkheid/)

  expect(() => valideerPlannerInvoer(basisInvoer({
    planning: [
      {
        opdrachtId: 'TEST-opdracht-a',
        start: 12,
        eind: 17,
        specialistIds: ['TEST-specialist-1'],
        boekingsmoment: 10,
      },
      {
        opdrachtId: 'TEST-opdracht-b',
        start: 10,
        eind: 12,
        specialistIds: ['TEST-specialist-1'],
        boekingsmoment: 10,
      },
    ],
  }))).toThrow(/afhankelijkheid|volgorde/)
})

test('gereserveerde opdracht mag alleen binnen de gereserveerde periode', () => {
  const reservering = {
    id: 'TEST-reservering-1',
    specialistId: 'TEST-specialist-1',
    regels: [
      { boekingVan: 0, boekingTot: 20, gereserveerdVan: 30, gereserveerdTot: 36 },
      { boekingVan: 20, boekingTot: 80, gereserveerdVan: 50, gereserveerdTot: 58 },
    ],
  }
  const eigenWerk = toestand({
    huidigeTijd: 10,
    reserveringen: [reservering],
    opdrachten: basisInvoer().opdrachten.map(item =>
      item.id === 'TEST-opdracht-a' ? { ...item, reserveringId: 'TEST-reservering-1' } : item,
    ),
  })
  expect(() => planWerkIn(eigenWerk, 'TEST-opdracht-a', 10)).toThrow(/gereserveerde periode/)
  expect(() => planWerkIn(eigenWerk, 'TEST-opdracht-a', 36)).toThrow(/gereserveerde periode/)
  const binnen = planWerkIn(eigenWerk, 'TEST-opdracht-a', 30)
  expect(binnen.toestand.planning[0]?.start).toBe(30)
  expect(binnen.toestand.planning[0]?.eind).toBe(35)

  const blik = berekenVooruitblik(eigenWerk)
  const stap = blik.routes
    .find(route => route.routeId === 'TEST-route-definitief')
    ?.stappen.find(item => item.id === 'TEST-opdracht-a')
  expect(stap?.start).toBe(30)
  expect(stap?.eind).toBe(35)
})

test('laatste route zonder herstartpunt biedt geen terugkeer', () => {
  const laatsteWeg = toestand({
    planningshorizon: { begin: 0, eind: 14 },
    verplichteTestperiode: { duur: 3, afhankelijkVan: [], specialistIds: [] },
  })
  const verloren = berekenVooruitblik(laatsteWeg)
  expect(verloren.laatsteRouteWeggevallen).toBe(true)
  expect(verloren.keuzes).toEqual(['stoppen'])
  expect(verloren.keuzes).not.toContain('terugkeren')

  const metHerstart = bewaarHerstartpunt(laatsteWeg, 2, true)
  const opnieuw = berekenVooruitblik(metHerstart.toestand)
  expect(opnieuw.keuzes).toEqual(['stoppen', 'terugkeren'])
})

test('vooruitblik neemt bezetting tussen opdrachten mee', () => {
  const blik = berekenVooruitblik(toestand({
    huidigeTijd: 10,
    opdrachten: [
      {
        id: 'TEST-opdracht-a',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: null,
      },
      {
        id: 'TEST-opdracht-d',
        actieSoort: 'TEST-kort',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: null,
      },
    ],
    routes: [{
      id: 'TEST-route-bezetting',
      soort: 'definitief',
      opdrachtIds: ['TEST-opdracht-a', 'TEST-opdracht-d'],
      zelfstandigeVolledigeDienstcyclus: false,
    }],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
  }))
  const stappen = blik.routes[0]?.stappen.filter(stap => stap.soort === 'opdracht') ?? []
  expect(stappen).toHaveLength(2)
  const eerste = stappen[0]
  const tweede = stappen[1]
  expect(eerste && tweede && eerste.eind <= tweede.start).toBe(true)
  expect(blik.vroegsteEinddatum).toBe(17)
})

test('herstartpunt kopieert afspraken in plaats van ze te delen', () => {
  const start = toestand()
  const bewaard = bewaarHerstartpunt(start, 2, true)
  const punt = bewaard.toestand.herstartpunten[0]
  expect(punt).toBeDefined()
  expect(punt?.afspraken).not.toBe(start.afspraken)
  expect(punt?.afspraken[0]).not.toBe(start.afspraken[0])
  expect(punt?.afspraken).not.toBe(bewaard.toestand.afspraken)
  expect(punt?.afspraken[0]).not.toBe(bewaard.toestand.afspraken[0])
  if (!punt?.afspraken[0] || !start.afspraken[0] || !bewaard.toestand.afspraken[0]) {
    throw new Error('TEST-afspraak ontbreekt')
  }
  start.afspraken[0].tekst = 'TEST-mutatie-start'
  expect(punt.afspraken[0].tekst).toBe('TEST-afspraaktekst-een')
  bewaard.toestand.afspraken[0].tekst = 'TEST-mutatie-toestand'
  expect(punt.afspraken[0].tekst).toBe('TEST-afspraaktekst-een')
  punt.afspraken[0].tekst = 'TEST-mutatie-herstart'
  expect(start.afspraken[0].tekst).toBe('TEST-mutatie-start')
  expect(bewaard.toestand.afspraken[0].tekst).toBe('TEST-mutatie-toestand')
})

test('bestaande reserveringsboeking blijft geldig nadat de klok de grens passeert', () => {
  const reservering = {
    id: 'TEST-reservering-1',
    specialistId: 'TEST-specialist-1',
    regels: [
      { boekingVan: 0, boekingTot: 20, gereserveerdVan: 30, gereserveerdTot: 36 },
      { boekingVan: 20, boekingTot: 80, gereserveerdVan: 50, gereserveerdTot: 58 },
    ],
  }
  const start = toestand({
    huidigeTijd: 10,
    reserveringen: [reservering],
    acties: [
      ...basisInvoer().acties,
      { soort: 'TEST-onderzoek', tijdkosten: 12, bezetting: 1 },
    ],
    opdrachten: basisInvoer().opdrachten.map(item =>
      item.id === 'TEST-opdracht-a' ? { ...item, reserveringId: 'TEST-reservering-1' } : item,
    ),
  })
  const geboekt = planWerkIn(start, 'TEST-opdracht-a', 30)
  expect(geboekt.toestand.planning[0]?.boekingsmoment).toBe(10)
  const naActie = bevestigActie(geboekt.toestand, 'TEST-onderzoek', ['TEST-specialist-2'])
  expect(naActie.toestand.huidigeTijd).toBe(22)
  expect(() => bekijkSporen(naActie.toestand)).not.toThrow()
  expect(() => berekenVooruitblik(naActie.toestand)).not.toThrow()
  expect(() => controleerEindtoestand(naActie.toestand)).not.toThrow()
  expect(() => stopPlanning(naActie.toestand)).not.toThrow()
  const bewaard = bewaarHerstartpunt(naActie.toestand, 2, true)
  expect(() => keerTerugNaarHerstartpunt(bewaard.toestand)).not.toThrow()
  expect(berekenVooruitblik(naActie.toestand).spelregelVersie).toBe(SPELREGELVERSIE)
})

test('vooruitblik meldt dat de eerste reserveringsperiode te laat is na eigen werk', () => {
  const reservering = {
    id: 'TEST-reservering-1',
    specialistId: 'TEST-specialist-1',
    regels: [
      { boekingVan: 0, boekingTot: 20, gereserveerdVan: 30, gereserveerdTot: 36 },
      { boekingVan: 20, boekingTot: 80, gereserveerdVan: 50, gereserveerdTot: 58 },
    ],
  }
  const start = toestand({
    huidigeTijd: 10,
    planningshorizon: { begin: 0, eind: 80 },
    reserveringen: [reservering],
    acties: [
      ...basisInvoer().acties,
      { soort: 'TEST-onderzoek', tijdkosten: 12, bezetting: 1 },
    ],
    opdrachten: [
      {
        id: 'TEST-onderzoek',
        actieSoort: 'TEST-onderzoek',
        specialistIds: ['TEST-specialist-2'],
        afhankelijkVan: [],
        reserveringId: null,
      },
      {
        id: 'TEST-aanpassing',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: ['TEST-onderzoek'],
        reserveringId: 'TEST-reservering-1',
      },
    ],
    routes: [{
      id: 'TEST-route-reservering',
      soort: 'definitief',
      opdrachtIds: ['TEST-onderzoek', 'TEST-aanpassing'],
      zelfstandigeVolledigeDienstcyclus: false,
    }],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
  })
  const blik = berekenVooruitblik(start)
  const route = blik.routes[0]
  const aanpassing = route?.stappen.find(stap => stap.id === 'TEST-aanpassing')
  expect(aanpassing?.start).toBe(30)
  expect(route?.reserveringTeLaatVoorEerstePeriode).toBe(false)

  const onderzoek = planWerkIn(start, 'TEST-onderzoek', 10)
  expect(onderzoek.toestand.huidigeTijd).toBe(10)
  const gereserveerd = planWerkIn(onderzoek.toestand, 'TEST-aanpassing', 30)
  expect(gereserveerd.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.boekingsmoment).toBe(10)

  const uitgevoerd = voerPlanningUit(onderzoek.toestand)
  expect(uitgevoerd.toestand.huidigeTijd).toBe(22)
  expect(() => planWerkIn(uitgevoerd.toestand, 'TEST-aanpassing', 30)).toThrow(/gereserveerde periode/)
  const blikNa = berekenVooruitblik(uitgevoerd.toestand)
  const routeNa = blikNa.routes[0]
  expect(routeNa?.stappen.find(stap => stap.id === 'TEST-aanpassing')?.start).toBe(50)
  expect(routeNa?.reserveringTeLaatVoorEerstePeriode).toBe(true)
})

test('vooruitblik houdt het einde van de gereserveerde periode aan', () => {
  const start = toestand({
    huidigeTijd: 10,
    reserveringen: [{
      id: 'TEST-reservering-1',
      specialistId: 'TEST-specialist-1',
      regels: [
        { boekingVan: 0, boekingTot: 20, gereserveerdVan: 30, gereserveerdTot: 34 },
        { boekingVan: 20, boekingTot: 80, gereserveerdVan: 50, gereserveerdTot: 58 },
      ],
    }],
    opdrachten: basisInvoer().opdrachten.map(item =>
      item.id === 'TEST-opdracht-a' ? { ...item, reserveringId: 'TEST-reservering-1' } : item,
    ),
  })
  const blik = berekenVooruitblik(start)
  const stap = blik.routes
    .find(route => route.routeId === 'TEST-route-definitief')
    ?.stappen.find(item => item.id === 'TEST-opdracht-a')
  expect(stap).toBeUndefined()
  expect(blik.routes.find(route => route.routeId === 'TEST-route-definitief')?.haalbaar).toBe(false)
})

test('meegegeven planning buiten de reservering wordt geweigerd', () => {
  expect(() => valideerPlannerInvoer(basisInvoer({
    huidigeTijd: 10,
    reserveringen: [{
      id: 'TEST-reservering-1',
      specialistId: 'TEST-specialist-1',
      regels: [
        { boekingVan: 0, boekingTot: 20, gereserveerdVan: 30, gereserveerdTot: 36 },
        { boekingVan: 20, boekingTot: 80, gereserveerdVan: 50, gereserveerdTot: 58 },
      ],
    }],
    opdrachten: basisInvoer().opdrachten.map(item =>
      item.id === 'TEST-opdracht-a' ? { ...item, reserveringId: 'TEST-reservering-1' } : item,
    ),
    planning: [{
      opdrachtId: 'TEST-opdracht-a',
      start: 10,
      eind: 15,
      specialistIds: ['TEST-specialist-1'],
      boekingsmoment: 10,
    }],
  }))).toThrow(/gereserveerde periode/)
})

test('meegegeven planning eist de juiste specialist', () => {
  expect(() => valideerPlannerInvoer(basisInvoer({
    planning: [{
      opdrachtId: 'TEST-opdracht-a',
      start: 10,
      eind: 15,
      specialistIds: ['TEST-specialist-2'],
      boekingsmoment: 10,
    }],
  }))).toThrow(/bezetting planning/)
})

test('Klokregel AC1 inplannen laat de klok ongewijzigd', () => {
  const start = toestand({ huidigeTijd: 10 })
  const kopie = JSON.parse(JSON.stringify(start)) as PlannerToestand
  const tijdVoor = start.huidigeTijd

  const nu = planWerkIn(start, 'TEST-opdracht-a', 10)
  expect(nu.toestand.planning.map(item => item.opdrachtId)).toEqual(['TEST-opdracht-a'])
  expect(nu.toestand.huidigeTijd).toBe(tijdVoor)
  expect(start.huidigeTijd).toBe(tijdVoor)
  expect(start).toEqual(kopie)

  const later = planWerkIn(start, 'TEST-opdracht-c', 15)
  expect(later.toestand.planning.map(item => item.opdrachtId)).toEqual(['TEST-opdracht-c'])
  expect(later.toestand.huidigeTijd).toBe(tijdVoor)
  expect(start.huidigeTijd).toBe(tijdVoor)

  const eerste = planWerkIn(start, 'TEST-opdracht-a', 10)
  const tweede = planWerkIn(eerste.toestand, 'TEST-opdracht-c', 15)
  const derde = planWerkIn(tweede.toestand, 'TEST-opdracht-b', 15)
  expect(derde.toestand.planning.map(item => item.opdrachtId).sort()).toEqual([
    'TEST-opdracht-a',
    'TEST-opdracht-b',
    'TEST-opdracht-c',
  ])
  expect(eerste.toestand.huidigeTijd).toBe(tijdVoor)
  expect(tweede.toestand.huidigeTijd).toBe(tijdVoor)
  expect(derde.toestand.huidigeTijd).toBe(tijdVoor)

  const sporen = bekijkSporen(derde.toestand)
  expect(sporen.huidigeTijd).toBe(tijdVoor)
  expect(derde.toestand.huidigeTijd).toBe(tijdVoor)
  const blik = berekenVooruitblik(derde.toestand)
  expect(blik.huidigeTijd).toBe(tijdVoor)
  expect(derde.toestand.huidigeTijd).toBe(tijdVoor)
  expect(start).toEqual(kopie)
})

function klokregelReservering() {
  return {
    id: 'TEST-reservering-1',
    specialistId: 'TEST-specialist-1',
    regels: [
      { boekingVan: 0, boekingTot: 20, gereserveerdVan: 30, gereserveerdTot: 36 },
      { boekingVan: 20, boekingTot: 80, gereserveerdVan: 50, gereserveerdTot: 58 },
    ],
  }
}

function klokregelReserveringInvoer(aanpassing: Partial<PlannerInvoer> = {}): PlannerInvoer {
  return basisInvoer({
    huidigeTijd: 10,
    planningshorizon: { begin: 0, eind: 80 },
    reserveringen: [klokregelReservering()],
    acties: [
      ...basisInvoer().acties,
      { soort: 'TEST-onderzoek', tijdkosten: 12, bezetting: 1 },
    ],
    opdrachten: [
      {
        id: 'TEST-onderzoek',
        actieSoort: 'TEST-onderzoek',
        specialistIds: ['TEST-specialist-2'],
        afhankelijkVan: [],
        reserveringId: null,
      },
      {
        id: 'TEST-aanpassing',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: ['TEST-onderzoek'],
        reserveringId: 'TEST-reservering-1',
      },
    ],
    routes: [{
      id: 'TEST-route-reservering',
      soort: 'definitief',
      opdrachtIds: ['TEST-onderzoek', 'TEST-aanpassing'],
      zelfstandigeVolledigeDienstcyclus: false,
    }],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
    ...aanpassing,
  })
}

test('Klokregel AC2 voer planning uit', () => {
  const start = toestand({ huidigeTijd: 10 })
  const kopie = JSON.parse(JSON.stringify(start)) as PlannerToestand

  const eerstC = planWerkIn(start, 'TEST-opdracht-c', 15)
  const daarnaA = planWerkIn(eerstC.toestand, 'TEST-opdracht-a', 10)
  expect(daarnaA.toestand.huidigeTijd).toBe(10)
  const uitgevoerdCA = voerPlanningUit(daarnaA.toestand)
  expect(uitgevoerdCA.bewerking).toBe('voerPlanningUit')
  expect(uitgevoerdCA.spelregelVersie).toBe(SPELREGELVERSIE)
  expect(uitgevoerdCA.gegevens.length).toBeGreaterThan(0)
  expect(uitgevoerdCA.toestand.huidigeTijd).toBe(20)
  expect(uitgevoerdCA.toestand.planning.find(item => item.opdrachtId === 'TEST-opdracht-a')?.eind).toBe(15)
  expect(uitgevoerdCA.toestand.planning.find(item => item.opdrachtId === 'TEST-opdracht-c')?.eind).toBe(20)
  expect(daarnaA.toestand.huidigeTijd).toBe(10)
  expect(start).toEqual(kopie)

  const eerstA = planWerkIn(start, 'TEST-opdracht-a', 10)
  const daarnaC = planWerkIn(eerstA.toestand, 'TEST-opdracht-c', 15)
  const uitgevoerdAC = voerPlanningUit(daarnaC.toestand)
  expect(uitgevoerdAC.toestand.huidigeTijd).toBe(20)
  expect(uitgevoerdAC.toestand.planning).toEqual(uitgevoerdCA.toestand.planning)
  expect(uitgevoerdAC.toestand.huidigeTijd).toBe(uitgevoerdCA.toestand.huidigeTijd)

  const overlapStart = toestand({ huidigeTijd: 10 })
  const overlapA = planWerkIn(overlapStart, 'TEST-opdracht-a', 10)
  const overlapBeide = planWerkIn(overlapA.toestand, 'TEST-opdracht-c', 10)
  const overlapUit = voerPlanningUit(overlapBeide.toestand)
  expect(overlapUit.toestand.huidigeTijd).toBe(15)

  const deelsA = planWerkIn(toestand({ huidigeTijd: 10 }), 'TEST-opdracht-a', 10)
  const deelsC = planWerkIn(deelsA.toestand, 'TEST-opdracht-c', 12)
  const deelsUit = voerPlanningUit(deelsC.toestand)
  expect(deelsUit.toestand.huidigeTijd).toBe(17)

  const leeg = voerPlanningUit(toestand({ huidigeTijd: 10 }))
  expect(leeg.toestand.huidigeTijd).toBe(10)
  expect(leeg.bewerking).toBe('voerPlanningUit')

  const opnieuw = voerPlanningUit(uitgevoerdCA.toestand)
  expect(opnieuw.toestand.huidigeTijd).toBe(20)

  const gestopt = stopPlanning(daarnaA.toestand)
  expect(() => voerPlanningUit(gestopt.toestand)).toThrow(Planningsfout)
})

test('Klokregel AC3 reserveringen en vooruitblik', () => {
  const start = maakPlannerToestand(klokregelReserveringInvoer())
  const kopie = JSON.parse(JSON.stringify(start)) as PlannerToestand

  const blikA = berekenVooruitblik(start)
  const routeA = blikA.routes.find(route => route.routeId === 'TEST-route-reservering')
  const aanpassingA = routeA?.stappen.find(stap => stap.id === 'TEST-aanpassing')
  expect(aanpassingA?.start).toBe(30)
  expect(routeA?.reserveringTeLaatVoorEerstePeriode).toBe(false)
  expect(blikA.huidigeTijd).toBe(10)
  const vastleggenA = planWerkIn(planWerkIn(start, 'TEST-onderzoek', 10).toestand, 'TEST-aanpassing', 30)
  expect(vastleggenA.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.start).toBe(30)
  expect(vastleggenA.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.boekingsmoment).toBe(10)

  const onderzoekEerst = planWerkIn(start, 'TEST-onderzoek', 10)
  expect(onderzoekEerst.toestand.huidigeTijd).toBe(10)
  const gereserveerdNaOnderzoek = planWerkIn(onderzoekEerst.toestand, 'TEST-aanpassing', 30)
  expect(gereserveerdNaOnderzoek.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.boekingsmoment).toBe(10)
  expect(gereserveerdNaOnderzoek.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.start).toBe(30)
  const uitgevoerdB1 = voerPlanningUit(gereserveerdNaOnderzoek.toestand)
  expect(uitgevoerdB1.toestand.huidigeTijd).toBe(35)
  expect(uitgevoerdB1.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.boekingsmoment).toBe(10)
  expect(uitgevoerdB1.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.start).toBe(30)

  const tweedeStart = maakPlannerToestand(klokregelReserveringInvoer())
  const aanpassingEerst = planWerkIn(tweedeStart, 'TEST-aanpassing', 30)
  expect(aanpassingEerst.toestand.huidigeTijd).toBe(10)
  expect(aanpassingEerst.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.boekingsmoment).toBe(10)
  expect(aanpassingEerst.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.start).toBe(30)
  expect(() => voerPlanningUit(aanpassingEerst.toestand)).toThrow(/afhankelijkheid|TEST-onderzoek/)
  const onderzoekNaAanpassing = planWerkIn(aanpassingEerst.toestand, 'TEST-onderzoek', 10)
  expect(onderzoekNaAanpassing.toestand.huidigeTijd).toBe(10)
  const uitgevoerdB2 = voerPlanningUit(onderzoekNaAanpassing.toestand)
  expect(uitgevoerdB2.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.boekingsmoment).toBe(10)
  expect(uitgevoerdB2.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.start).toBe(30)
  expect(uitgevoerdB2.toestand.planning.find(item => item.opdrachtId === 'TEST-onderzoek')?.eind).toBe(22)
  expect(uitgevoerdB2.toestand.huidigeTijd).toBe(uitgevoerdB1.toestand.huidigeTijd)
  expect(uitgevoerdB2.toestand.planning).toEqual(uitgevoerdB1.toestand.planning)

  const alleenOnderzoek = planWerkIn(start, 'TEST-onderzoek', 10)
  const naUitvoerenC = voerPlanningUit(alleenOnderzoek.toestand)
  expect(naUitvoerenC.toestand.huidigeTijd).toBe(22)
  const blikC = berekenVooruitblik(naUitvoerenC.toestand)
  const routeC = blikC.routes.find(route => route.routeId === 'TEST-route-reservering')
  const aanpassingC = routeC?.stappen.find(stap => stap.id === 'TEST-aanpassing')
  expect(aanpassingC?.start).toBe(50)
  expect(routeC?.reserveringTeLaatVoorEerstePeriode).toBe(true)

  const geboektD = planWerkIn(start, 'TEST-onderzoek', 10)
  const gereserveerdD = planWerkIn(geboektD.toestand, 'TEST-aanpassing', 30)
  const naUitvoerenD = voerPlanningUit(gereserveerdD.toestand)
  expect(naUitvoerenD.toestand.huidigeTijd).toBeGreaterThan(20)
  const blikD = berekenVooruitblik(naUitvoerenD.toestand)
  const routeD = blikD.routes.find(route => route.routeId === 'TEST-route-reservering')
  expect(routeD?.stappen.find(stap => stap.id === 'TEST-aanpassing')?.start).toBe(30)
  expect(naUitvoerenD.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.boekingsmoment).toBe(10)
  expect(() => bekijkSporen(naUitvoerenD.toestand)).not.toThrow()

  const bewaard = bewaarHerstartpunt(gereserveerdNaOnderzoek.toestand, 2, true)
  const naWijziging = voerPlanningUit(bewaard.toestand)
  expect(naWijziging.toestand.huidigeTijd).toBe(35)
  const terug = keerTerugNaarHerstartpunt(naWijziging.toestand)
  expect(terug.toestand.huidigeTijd).toBe(10)
  expect(terug.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.boekingsmoment).toBe(10)
  expect(terug.toestand.planning.find(item => item.opdrachtId === 'TEST-aanpassing')?.start).toBe(30)
  expect(start).toEqual(kopie)
})

test('Klokregel AC4 herstel reviewfouten PR 18', () => {
  const reservering = klokregelReservering()
  const geboekt = maakPlannerToestand(basisInvoer({
    huidigeTijd: 10,
    reserveringen: [reservering],
    acties: [
      ...basisInvoer().acties,
      { soort: 'TEST-onderzoek', tijdkosten: 12, bezetting: 1 },
    ],
    opdrachten: basisInvoer().opdrachten.map(item =>
      item.id === 'TEST-opdracht-a' ? { ...item, reserveringId: 'TEST-reservering-1' } : item,
    ),
  }))
  const naBoeking = planWerkIn(geboekt, 'TEST-opdracht-a', 30)
  const naActie = bevestigActie(naBoeking.toestand, 'TEST-onderzoek', ['TEST-specialist-2'])
  expect(naActie.toestand.huidigeTijd).toBe(22)
  const blikGeboekt = berekenVooruitblik(naActie.toestand)
  const routeGeboekt = blikGeboekt.routes.find(route => route.routeId === 'TEST-route-definitief')
  const gebruiktGeboekt = routeGeboekt?.gebruikteReserveringen.find(
    item => item.reserveringId === 'TEST-reservering-1' && item.boekingsmoment === 10,
  )
  expect(gebruiktGeboekt?.gereserveerdVan).toBe(30)
  expect(gebruiktGeboekt?.gereserveerdTot).toBe(36)
  expect(routeGeboekt?.stappen.find(stap => stap.id === 'TEST-opdracht-a')?.start).toBe(30)

  const tweeRoutes = maakPlannerToestand(basisInvoer({
    huidigeTijd: 10,
    reserveringen: [
      {
        id: 'TEST-reservering-1',
        specialistId: 'TEST-specialist-1',
        regels: [
          { boekingVan: 0, boekingTot: 20, gereserveerdVan: 30, gereserveerdTot: 36 },
          { boekingVan: 20, boekingTot: 80, gereserveerdVan: 50, gereserveerdTot: 58 },
        ],
      },
      {
        id: 'TEST-reservering-2',
        specialistId: 'TEST-specialist-2',
        regels: [
          { boekingVan: 0, boekingTot: 80, gereserveerdVan: 40, gereserveerdTot: 46 },
        ],
      },
    ],
    opdrachten: [
      {
        id: 'TEST-opdracht-a',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: 'TEST-reservering-1',
      },
      {
        id: 'TEST-opdracht-c',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-2'],
        afhankelijkVan: [],
        reserveringId: 'TEST-reservering-2',
      },
    ],
    routes: [
      {
        id: 'TEST-route-een',
        soort: 'definitief',
        opdrachtIds: ['TEST-opdracht-a'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
      {
        id: 'TEST-route-twee',
        soort: 'pilot',
        opdrachtIds: ['TEST-opdracht-c'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
    ],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
  }))
  const blikTwee = berekenVooruitblik(tweeRoutes)
  const routeEen = blikTwee.routes.find(route => route.routeId === 'TEST-route-een')
  const routeTwee = blikTwee.routes.find(route => route.routeId === 'TEST-route-twee')
  expect(routeEen?.gebruikteReserveringen.some(item =>
    item.reserveringId === 'TEST-reservering-1' && item.gereserveerdVan === 30 && item.boekingsmoment === 10,
  )).toBe(true)
  expect(routeTwee?.gebruikteReserveringen.some(item =>
    item.reserveringId === 'TEST-reservering-2' && item.gereserveerdVan === 40 && item.boekingsmoment === 10,
  )).toBe(true)
  expect(routeEen?.stappen.find(stap => stap.id === 'TEST-opdracht-a')?.start).toBe(30)
  expect(routeTwee?.stappen.find(stap => stap.id === 'TEST-opdracht-c')?.start).toBe(40)

  const gedeeldeReservering = maakPlannerToestand(basisInvoer({
    huidigeTijd: 10,
    reserveringen: [reservering],
    acties: [
      ...basisInvoer().acties,
      { soort: 'TEST-onderzoek', tijdkosten: 12, bezetting: 1 },
      { soort: 'TEST-kortres', tijdkosten: 5, bezetting: 1 },
    ],
    opdrachten: [
      {
        id: 'TEST-opdracht-a',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: 'TEST-reservering-1',
      },
      {
        id: 'TEST-opdracht-d',
        actieSoort: 'TEST-kortres',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: 'TEST-reservering-1',
      },
    ],
    routes: [{
      id: 'TEST-route-gedeeld',
      soort: 'definitief',
      opdrachtIds: ['TEST-opdracht-a', 'TEST-opdracht-d'],
      zelfstandigeVolledigeDienstcyclus: false,
    }],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
  }))
  const eersteBoeking = planWerkIn(gedeeldeReservering, 'TEST-opdracht-a', 30)
  const naGrens = bevestigActie(eersteBoeking.toestand, 'TEST-onderzoek', ['TEST-specialist-2'])
  const tweedeBoeking = planWerkIn(naGrens.toestand, 'TEST-opdracht-d', 50)
  expect(tweedeBoeking.toestand.planning.find(item => item.opdrachtId === 'TEST-opdracht-a')?.boekingsmoment).toBe(10)
  expect(tweedeBoeking.toestand.planning.find(item => item.opdrachtId === 'TEST-opdracht-d')?.boekingsmoment).toBe(22)
  const blikGedeeld = berekenVooruitblik(tweedeBoeking.toestand)
  const gebruiktGedeeld = blikGedeeld.routes[0]?.gebruikteReserveringen.filter(
    item => item.reserveringId === 'TEST-reservering-1',
  ) ?? []
  expect(gebruiktGedeeld.some(item => item.boekingsmoment === 10 && item.gereserveerdVan === 30)).toBe(true)
  expect(gebruiktGedeeld.some(item => item.boekingsmoment === 22 && item.gereserveerdVan === 50)).toBe(true)

  const teLang = maakPlannerToestand(basisInvoer({
    huidigeTijd: 10,
    reserveringen: [{
      id: 'TEST-reservering-1',
      specialistId: 'TEST-specialist-1',
      regels: [
        { boekingVan: 0, boekingTot: 20, gereserveerdVan: 30, gereserveerdTot: 34 },
        { boekingVan: 20, boekingTot: 80, gereserveerdVan: 50, gereserveerdTot: 58 },
      ],
    }],
    opdrachten: basisInvoer().opdrachten.map(item =>
      item.id === 'TEST-opdracht-a' ? { ...item, reserveringId: 'TEST-reservering-1' } : item,
    ),
  }))
  const blikTeLang = berekenVooruitblik(teLang)
  const routeTeLang = blikTeLang.routes.find(route => route.routeId === 'TEST-route-definitief')
  expect(routeTeLang?.haalbaar).toBe(false)
  expect(routeTeLang?.reserveringTeLaatVoorEerstePeriode).toBe(false)
  expect(routeTeLang?.teLateStap?.gegevens.join(' ')).toMatch(/gereserveerde periode|past niet/)
  expect(routeTeLang?.teLateStap?.gegevens.join(' ')).not.toMatch(/te laat voor de eerste reserveringsperiode/)

  const teLaat = maakPlannerToestand(basisInvoer({
    huidigeTijd: 22,
    reserveringen: [reservering],
    opdrachten: basisInvoer().opdrachten.map(item =>
      item.id === 'TEST-opdracht-a' ? { ...item, reserveringId: 'TEST-reservering-1' } : item,
    ),
  }))
  const blikTeLaat = berekenVooruitblik(teLaat)
  const routeTeLaat = blikTeLaat.routes.find(route => route.routeId === 'TEST-route-definitief')
  expect(routeTeLaat?.stappen.find(stap => stap.id === 'TEST-opdracht-a')?.start).toBe(50)
  expect(routeTeLaat?.reserveringTeLaatVoorEerstePeriode).toBe(true)

  const ontbrekendeRegel = maakPlannerToestand(basisInvoer({
    huidigeTijd: 10,
    reserveringen: [{
      id: 'TEST-reservering-1',
      specialistId: 'TEST-specialist-1',
      regels: [
        { boekingVan: 0, boekingTot: 5, gereserveerdVan: 30, gereserveerdTot: 36 },
      ],
    }],
    opdrachten: [
      {
        id: 'TEST-opdracht-a',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: 'TEST-reservering-1',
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
        id: 'TEST-route-met-reservering',
        soort: 'definitief',
        opdrachtIds: ['TEST-opdracht-a'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
      {
        id: 'TEST-route-zonder-reservering',
        soort: 'pilot',
        opdrachtIds: ['TEST-opdracht-c'],
        zelfstandigeVolledigeDienstcyclus: false,
      },
    ],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
  }))
  const blikOntbrekend = berekenVooruitblik(ontbrekendeRegel)
  const routeMet = blikOntbrekend.routes.find(route => route.routeId === 'TEST-route-met-reservering')
  const routeZonder = blikOntbrekend.routes.find(route => route.routeId === 'TEST-route-zonder-reservering')
  expect(routeMet?.haalbaar).toBe(false)
  expect(routeMet?.teLateStap?.gegevens.join(' ').length).toBeGreaterThan(0)
  expect(routeZonder?.haalbaar).toBe(true)
  expect(routeZonder?.stappen.find(stap => stap.id === 'TEST-opdracht-c')?.start).toBe(10)
  expect(blikOntbrekend.laatsteRouteWeggevallen).toBe(false)

  const toekomstMetReservering = basisInvoer({
    huidigeTijd: 10,
    reserveringen: [reservering],
    opdrachten: basisInvoer().opdrachten.map(item =>
      item.id === 'TEST-opdracht-a' ? { ...item, reserveringId: 'TEST-reservering-1' } : item,
    ),
    planning: [{
      opdrachtId: 'TEST-opdracht-a',
      start: 30,
      eind: 35,
      specialistIds: ['TEST-specialist-1'],
      boekingsmoment: 12,
    }],
  })
  expect(() => valideerPlannerInvoer(toekomstMetReservering)).toThrow(/TEST-opdracht-a/)
  expect(() => valideerPlannerInvoer(toekomstMetReservering)).toThrow(/12/)
  expect(() => maakPlannerToestand(toekomstMetReservering)).toThrow(Validatiefout)

  const toekomstZonder = basisInvoer({
    huidigeTijd: 10,
    planning: [{
      opdrachtId: 'TEST-opdracht-a',
      start: 10,
      eind: 15,
      specialistIds: ['TEST-specialist-1'],
      boekingsmoment: 11,
    }],
  })
  expect(() => valideerPlannerInvoer(toekomstZonder)).toThrow(/TEST-opdracht-a/)
  expect(() => valideerPlannerInvoer(toekomstZonder)).toThrow(/11/)
  expect(() => maakPlannerToestand(toekomstZonder)).toThrow(Validatiefout)

  expect(valideerPlannerInvoer(basisInvoer({
    huidigeTijd: 10,
    planning: [{
      opdrachtId: 'TEST-opdracht-a',
      start: 10,
      eind: 15,
      specialistIds: ['TEST-specialist-1'],
      boekingsmoment: 10,
    }],
  })).planning[0]?.boekingsmoment).toBe(10)
  expect(valideerPlannerInvoer(basisInvoer({
    huidigeTijd: 10,
    planning: [{
      opdrachtId: 'TEST-opdracht-a',
      start: 10,
      eind: 15,
      specialistIds: ['TEST-specialist-1'],
      boekingsmoment: 8,
    }],
  })).planning[0]?.boekingsmoment).toBe(8)
})

test('vooruitblik houdt huidige reserveringsregel naast eerdere boeking', () => {
  const start = maakPlannerToestand(basisInvoer({
    huidigeTijd: 10,
    planningshorizon: { begin: 0, eind: 80 },
    reserveringen: [klokregelReservering()],
    acties: [
      ...basisInvoer().acties,
      { soort: 'TEST-lang', tijdkosten: 20, bezetting: 1 },
    ],
    opdrachten: [
      {
        id: 'TEST-opdracht-a',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: 'TEST-reservering-1',
      },
      {
        id: 'TEST-opdracht-lang',
        actieSoort: 'TEST-lang',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: ['TEST-opdracht-a'],
        reserveringId: null,
      },
    ],
    routes: [{
      id: 'TEST-route-vertraging',
      soort: 'definitief',
      opdrachtIds: ['TEST-opdracht-a', 'TEST-opdracht-lang'],
      zelfstandigeVolledigeDienstcyclus: false,
    }],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
  }))
  const geboekt = planWerkIn(start, 'TEST-opdracht-a', 30)
  expect(geboekt.toestand.planning[0]?.boekingsmoment).toBe(10)
  expect(geboekt.toestand.planning[0]?.start).toBe(30)
  expect(geboekt.toestand.planning[0]?.eind).toBe(35)
  const naUitvoeren = voerPlanningUit(geboekt.toestand)
  expect(naUitvoeren.toestand.huidigeTijd).toBe(35)

  const blik = berekenVooruitblik(naUitvoeren.toestand)
  const route = blik.routes.find(item => item.routeId === 'TEST-route-vertraging')
  const lang = route?.stappen.find(stap => stap.id === 'TEST-opdracht-lang')
  expect(lang?.start).toBe(58)
  expect(lang?.eind).toBe(78)
  expect(route?.gebruikteReserveringen.some(item =>
    item.reserveringId === 'TEST-reservering-1'
    && item.boekingsmoment === 10
    && item.gereserveerdVan === 30
    && item.gereserveerdTot === 36,
  )).toBe(true)
  expect(route?.gebruikteReserveringen.some(item =>
    item.reserveringId === 'TEST-reservering-1'
    && item.boekingsmoment === 35
    && item.gereserveerdVan === 50
    && item.gereserveerdTot === 58,
  )).toBe(true)
})

function lateAfhankelijkheidInvoer(): PlannerInvoer {
  return basisInvoer({
    huidigeTijd: 10,
    planningshorizon: { begin: 0, eind: 80 },
    reserveringen: [{
      id: 'TEST-reservering-1',
      specialistId: 'TEST-specialist-1',
      regels: [
        { boekingVan: 0, boekingTot: 80, gereserveerdVan: 25, gereserveerdTot: 30 },
      ],
    }],
    acties: [
      ...basisInvoer().acties,
      { soort: 'TEST-onderzoek', tijdkosten: 12, bezetting: 1 },
    ],
    opdrachten: [
      {
        id: 'TEST-onderzoek',
        actieSoort: 'TEST-onderzoek',
        specialistIds: ['TEST-specialist-2'],
        afhankelijkVan: [],
        reserveringId: null,
      },
      {
        id: 'TEST-aanpassing',
        actieSoort: 'TEST-werk',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: ['TEST-onderzoek'],
        reserveringId: 'TEST-reservering-1',
      },
    ],
    routes: [{
      id: 'TEST-route-te-laat',
      soort: 'definitief',
      opdrachtIds: ['TEST-onderzoek', 'TEST-aanpassing'],
      zelfstandigeVolledigeDienstcyclus: false,
    }],
    specialisten: [
      { id: 'TEST-specialist-1', beschikbaarVan: 0, beschikbaarTot: 80 },
      { id: 'TEST-specialist-2', beschikbaarVan: 14, beschikbaarTot: 80 },
    ],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
  })
}

test('vooruitblik plaatst ontbrekende afhankelijkheid op tijd voor gepland werk', () => {
  const start = maakPlannerToestand(lateAfhankelijkheidInvoer())
  const gereserveerd = planWerkIn(start, 'TEST-aanpassing', 25)
  expect(gereserveerd.toestand.planning[0]?.start).toBe(25)
  expect(gereserveerd.toestand.planning[0]?.eind).toBe(30)
  expect(() => planWerkIn(gereserveerd.toestand, 'TEST-onderzoek', 14)).toThrow(/begint voor afhankelijkheid/)
  expect(() => voerPlanningUit(gereserveerd.toestand)).toThrow(/afhankelijkheid/)

  const blik = berekenVooruitblik(gereserveerd.toestand)
  const route = blik.routes.find(item => item.routeId === 'TEST-route-te-laat')
  expect(route?.haalbaar).toBe(false)
  expect(route?.stappen.find(stap => stap.id === 'TEST-onderzoek')?.start).not.toBe(14)
  expect(blik.laatsteRouteWeggevallen).toBe(true)
})

test('later inplannen weigert te laat klare afhankelijkheid', () => {
  const start = maakPlannerToestand(lateAfhankelijkheidInvoer())
  const gereserveerd = planWerkIn(start, 'TEST-aanpassing', 25)
  expect(() => planWerkIn(gereserveerd.toestand, 'TEST-onderzoek', 14)).toThrow(
    /TEST-aanpassing begint voor afhankelijkheid TEST-onderzoek/,
  )
  expect(gereserveerd.toestand.planning.map(item => item.opdrachtId)).toEqual(['TEST-aanpassing'])

  const opTijd = maakPlannerToestand(lateAfhankelijkheidInvoer())
  const eerstGereserveerd = planWerkIn(opTijd, 'TEST-aanpassing', 25)
  expect(() => planWerkIn(eerstGereserveerd.toestand, 'TEST-onderzoek', 13)).toThrow(/niet beschikbaar|beschikbaar/)
})

test('vooruitblik houdt rekening met gepland werk buiten de route', () => {
  const start = maakPlannerToestand(basisInvoer({
    huidigeTijd: 10,
    planningshorizon: { begin: 0, eind: 80 },
    acties: [
      { soort: 'TEST-lang', tijdkosten: 5, bezetting: 1 },
      { soort: 'TEST-kort', tijdkosten: 1, bezetting: 1 },
    ],
    opdrachten: [
      {
        id: 'TEST-a',
        actieSoort: 'TEST-lang',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: [],
        reserveringId: null,
      },
      {
        id: 'TEST-b',
        actieSoort: 'TEST-kort',
        specialistIds: ['TEST-specialist-1'],
        afhankelijkVan: ['TEST-a'],
        reserveringId: null,
      },
      {
        id: 'TEST-vroeg',
        actieSoort: 'TEST-kort',
        specialistIds: ['TEST-specialist-2'],
        afhankelijkVan: ['TEST-a'],
        reserveringId: null,
      },
    ],
    routes: [{
      id: 'TEST-route-r',
      soort: 'definitief',
      opdrachtIds: ['TEST-b'],
      zelfstandigeVolledigeDienstcyclus: false,
    }],
    verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
  }))
  const metVroeg = planWerkIn(start, 'TEST-vroeg', 11)
  expect(metVroeg.toestand.planning[0]?.start).toBe(11)
  expect(metVroeg.toestand.planning[0]?.eind).toBe(12)
  expect(() => planWerkIn(metVroeg.toestand, 'TEST-a', 10)).toThrow(/TEST-vroeg begint voor afhankelijkheid TEST-a/)

  const blik = berekenVooruitblik(metVroeg.toestand)
  const route = blik.routes.find(item => item.routeId === 'TEST-route-r')
  expect(route?.haalbaar).toBe(false)
  expect(route?.stappen.find(stap => stap.id === 'TEST-a')?.eind).not.toBe(15)
})

function volgendeSeed(seed: number): number {
  return (seed * 48271) % 2147483647
}

function kies(seed: number, grens: number): { seed: number; waarde: number } {
  const volgende = volgendeSeed(seed)
  return { seed: volgende, waarde: volgende % grens }
}

test('haalbare vooruitblikroutes zijn stap voor stap in te plannen', () => {
  let seed = 20270101
  let gecontroleerd = 0
  for (let geval = 0; geval < 220; geval++) {
    let keuze = kies(seed, 3)
    seed = keuze.seed
    const aantalTaken = 2 + keuze.waarde
    keuze = kies(seed, 2)
    seed = keuze.seed
    const huidigeTijd = 10 + keuze.waarde
    const opdrachten = []
    for (let i = 0; i < aantalTaken; i++) {
      keuze = kies(seed, 2)
      seed = keuze.seed
      const specialist = keuze.waarde === 0 ? 'TEST-specialist-1' : 'TEST-specialist-2'
      keuze = kies(seed, 2)
      seed = keuze.seed
      const duurSoort = keuze.waarde === 0 ? 'TEST-kort' : 'TEST-werk'
      const afhankelijkVan: string[] = []
      if (i > 0) {
        keuze = kies(seed, 2)
        seed = keuze.seed
        if (keuze.waarde === 1) afhankelijkVan.push('TEST-taak-' + String(i - 1))
      }
      opdrachten.push({
        id: 'TEST-taak-' + String(i),
        actieSoort: duurSoort,
        specialistIds: [specialist],
        afhankelijkVan,
        reserveringId: null,
      })
    }
    keuze = kies(seed, aantalTaken)
    seed = keuze.seed
    const routeTaak = 'TEST-taak-' + String(keuze.waarde)
    let toestandNu = maakPlannerToestand(basisInvoer({
      huidigeTijd,
      planningshorizon: { begin: 0, eind: 80 },
      opdrachten,
      routes: [{
        id: 'TEST-route-eigenschap',
        soort: 'definitief',
        opdrachtIds: [routeTaak],
        zelfstandigeVolledigeDienstcyclus: false,
      }],
      verplichteTestperiode: { duur: 0, afhankelijkVan: [], specialistIds: [] },
    }))
    keuze = kies(seed, aantalTaken)
    seed = keuze.seed
    const vooraf = 'TEST-taak-' + String(keuze.waarde)
    keuze = kies(seed, 4)
    seed = keuze.seed
    if (keuze.waarde > 0) {
      const startVooraf = huidigeTijd + keuze.waarde
      try {
        toestandNu = planWerkIn(toestandNu, vooraf, startVooraf).toestand
      } catch {
        // Ongeldige voorafplanning overslaan; de generator blijft deterministisch.
      }
    }

    const blik = berekenVooruitblik(toestandNu)
    const route = blik.routes.find(item => item.routeId === 'TEST-route-eigenschap')
    if (!route?.haalbaar) continue

    const nodig = new Set(route.gebruikteAfhankelijkheden.map(item => item.opdrachtId))
    const buitenRouteMist = toestandNu.planning.some(gepland => {
      if (nodig.has(gepland.opdrachtId)) return false
      const opdracht = toestandNu.opdrachten.find(item => item.id === gepland.opdrachtId)
      return Boolean(opdracht?.afhankelijkVan.some(id => !toestandNu.planning.some(item => item.opdrachtId === id)))
    })
    if (buitenRouteMist) continue

    const tePlannen = route.stappen
      .filter(stap => stap.soort === 'opdracht')
      .filter(stap => !toestandNu.planning.some(item => item.opdrachtId === stap.id))
      .sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1))
    for (const stap of tePlannen) {
      toestandNu = planWerkIn(toestandNu, stap.id, stap.start).toestand
    }
    gecontroleerd += 1
  }
  expect(gecontroleerd).toBeGreaterThan(0)
})

test('Klokregel AC5 controle en harde regels', () => {
  const start = toestand({ huidigeTijd: 10 })
  const gepland = planWerkIn(start, 'TEST-opdracht-a', 10)
  expect(gepland.toestand.huidigeTijd).toBe(10)
  const uitgevoerd = voerPlanningUit(gepland.toestand)
  expect(uitgevoerd.toestand.huidigeTijd).toBe(15)
  expect(uitgevoerd.spelregelVersie).toBe(SPELREGELVERSIE)
  expect(uitgevoerd.bewerking).toBe('voerPlanningUit')

  const eerste = berekenVooruitblik(start)
  const tweede = berekenVooruitblik(start)
  expect(tweede).toEqual(eerste)
  expect(voerPlanningUit(gepland.toestand)).toEqual(uitgevoerd)

  const testbron = readFileSync(new URL('./planner.test.ts', import.meta.url), 'utf8')
  expect(testbron).toContain('SYNTHETISCHE TESTGEGEVENS')
  expect(testbron).toContain('TEST-')
  const productie = readFileSync(new URL('../src/simulation/planner.ts', import.meta.url), 'utf8')
  expect(productie).toContain('voerPlanningUit')
  expect(productie).not.toMatch(/Math\.random/)
  expect(productie).not.toMatch(/\bDate\b/)
  expect(productie).not.toMatch(/localStorage|sessionStorage|document\.|window\./)
  expect(productie).not.toMatch(/from ['"]react/)
  expect(productie).not.toMatch(/^import /m)
  expect(productie).not.toMatch(/CAR-105/)
})
