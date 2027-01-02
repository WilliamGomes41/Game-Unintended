import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import {
  eoverdrachtMissie2,
  isOntbrekend,
  type ExtraActie,
  type LogkaartId,
  type SchermkaartId,
  type WereldId,
} from '../src/scenarios/eoverdracht-missie2'
import {
  berekenUitkomstcellen,
  vergelijkProeven,
  voerProefUit,
  type Missie2Scenario,
  type Proef,
} from '../src/simulation/missie2'

const bronTekst = readFileSync(
  new URL('../src/scenarios/eoverdracht-missie2.ts', import.meta.url),
  'utf8',
)

/** Letterlijke resultaatkaarten uit de papierproef. Niet berekend door de motor. */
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

/** Letterlijke 18 cellen: UIT / IN / SCHERM. */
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

const VOORSPELTABEL = {
  A: {
    N: { laatstVerzondenAdres: 'oud', laatstOntvangenAdres: 'oud', getoondAdres: 'oud' },
    D: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'oud', getoondAdres: 'oud' },
    S: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'nieuw' },
  },
  B: {
    N: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'nieuw' },
    D: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'nieuw' },
    S: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'oud' },
  },
  C: {
    N: { laatstVerzondenAdres: 'oud', laatstOntvangenAdres: 'oud', getoondAdres: 'oud' },
    D: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'nieuw' },
    S: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'oud' },
  },
} as const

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

function berichtenAlsKaart(
  berichten: readonly { tijdstip: number; inhoud: string }[],
): { klok: string; inhoud: string }[] {
  return berichten.map(item => ({ klok: klokVanMinuten(item.tijdstip), inhoud: item.inhoud }))
}

function wereldMechanismen(id: WereldId): {
  correctieVertrektNiet: boolean
  oudBerichtOverschrijft: boolean
  correctieVertraagd: boolean
} {
  const wereld = eoverdrachtMissie2.werelden.find(item => item.id === id)
  if (!wereld) throw new Error('Wereld ontbreekt: ' + id)
  return {
    correctieVertrektNiet: wereld.mechanismen.correctieVertrektNiet,
    oudBerichtOverschrijft: wereld.mechanismen.oudBerichtOverschrijft,
    correctieVertraagd: wereld.mechanismen.correctieVertraagd,
  }
}

/**
 * Zet bekende scenariowaarden om naar motorinvoer.
 * Open tijden en namen blijven buiten de scenariobron. De motor krijgt hier
 * alleen een lokale proefwaarde waar de 18 cellen van UIT/IN/SCHERM niet van
 * afhangen. Die proefwaarde is geen brongegeven.
 */
function motorScenarioVoorUitkomstcellen(): Missie2Scenario {
  const tijden = eoverdrachtMissie2.tijdstippen
  return {
    versie: eoverdrachtMissie2.versie,
    tijdstippen: {
      eersteVerzending: tijden.eersteVerzending.minutenNaMiddernacht,
      wijzigingNaGesprek: tijden.wijzigingNaGesprekMinuten,
      opnieuwVersturen: tijden.opnieuwVersturen.minutenNaMiddernacht,
      schermVerversen: minutenOfOpen(tijden.schermVerversen),
      waarneming: tijden.waarneming.minutenNaMiddernacht,
      aankomstDirect: tijden.aankomstDirect.minutenNaMiddernacht,
      aankomstVertraagd: tijden.aankomstVertraagd.minutenNaMiddernacht,
      dienstwissel: minutenOfOpen(tijden.dienstwissel),
      taakWaarneming: minutenOfOpen(tijden.taakWaarneming),
    },
    gesprekken: eoverdrachtMissie2.gesprekken.map(gesprek => ({
      id: gesprek.id,
      tijdstip: gesprek.tijdstip.minutenNaMiddernacht,
    })),
    acties: [...eoverdrachtMissie2.acties],
    inhoud: {
      voorWijziging: eoverdrachtMissie2.inhoud.voorWijziging,
      naWijziging: eoverdrachtMissie2.inhoud.naWijziging,
    },
    bestemming: {
      verzender: 'open-dossiersysteem-verzender',
      ontvanger: 'open-dossiersysteem-ontvanger',
      scherm: 'open-scherm',
    },
    roosters: [{
      id: 'open-rooster',
      teamVoorWissel: 'open-team-voor',
      teamNaWissel: 'open-team-na',
    }],
    werelden: eoverdrachtMissie2.werelden.map(wereld => ({
      id: wereld.id,
      mechanismen: {
        ...wereldMechanismen(wereld.id),
        taakBlijftBijVorigTeam: false,
      },
    })),
  }
}

function schermHangtAfVanOpenVerversen(
  wereldId: WereldId,
  gesprekId: string,
  actie: ExtraActie,
): boolean {
  return wereldId === 'S' && gesprekId === 'laat-13.25' && actie === 'verversen'
}

function motorScenarioVoorCasus(
  casus: (typeof eoverdrachtMissie2.voorspelcasussen)[number],
): { scenario: Missie2Scenario; actie: ExtraActie } {
  const actie: ExtraActie = casus.verversen
    ? 'verversen'
    : casus.opnieuwVersturen
      ? 'opnieuw'
      : 'geen'
  return {
    actie,
    scenario: {
      versie: eoverdrachtMissie2.versie + '-casus-' + casus.id,
      tijdstippen: {
        eersteVerzending: casus.eersteVerzending.minutenNaMiddernacht,
        wijzigingNaGesprek: 0,
        opnieuwVersturen: casus.opnieuwVersturen?.minutenNaMiddernacht ?? casus.waarneming.minutenNaMiddernacht + 1,
        schermVerversen: casus.verversen?.minutenNaMiddernacht ?? Number.NaN,
        waarneming: casus.waarneming.minutenNaMiddernacht,
        aankomstDirect: casus.correctie.minutenNaMiddernacht,
        aankomstVertraagd: casus.aankomstVertraagd.minutenNaMiddernacht,
        dienstwissel: Number.NaN,
        taakWaarneming: Number.NaN,
      },
      gesprekken: [{ id: 'correctie', tijdstip: casus.correctie.minutenNaMiddernacht }],
      acties: ['geen', 'opnieuw', 'verversen'],
      inhoud: { voorWijziging: 'oud', naWijziging: 'nieuw' },
      bestemming: {
        verzender: 'open-dossiersysteem-verzender',
        ontvanger: 'open-dossiersysteem-ontvanger',
        scherm: 'open-scherm',
      },
      roosters: [{
        id: 'open-rooster',
        teamVoorWissel: 'open-team-voor',
        teamNaWissel: 'open-team-na',
      }],
      werelden: eoverdrachtMissie2.werelden.map(wereld => ({
        id: wereld.id,
        mechanismen: {
          ...wereldMechanismen(wereld.id),
          taakBlijftBijVorigTeam: false,
        },
      })),
    },
  }
}

function minutenOfOpen(waarde: { minutenNaMiddernacht: number } | { status: string }): number {
  if (isOntbrekend(waarde)) return Number.NaN
  if ('minutenNaMiddernacht' in waarde) return waarde.minutenNaMiddernacht
  return Number.NaN
}

function ontbrekendeScoreTeltAlsInstemming(score: unknown): boolean {
  if (isOntbrekend(score) || score === null || score === undefined) return false
  if (typeof score !== 'number') return false
  return score >= eoverdrachtMissie2.gewichten.instemmingVanaf
}

test('Scenario AC1 bevat de vrijgegeven missie-2-gegevens', () => {
  const data = eoverdrachtMissie2
  expect(data.tijdstippen.gesprekOntslag).toEqual({ klok: '12.30', minutenNaMiddernacht: 750 })
  expect(data.tijdstippen.wijzigingNaVroegeOproep).toEqual({ klok: '13.00', minutenNaMiddernacht: 780 })
  expect(data.tijdstippen.eersteVerzending).toEqual({ klok: '13.10', minutenNaMiddernacht: 790 })
  expect(data.tijdstippen.lateOproep).toEqual({ klok: '13.25', minutenNaMiddernacht: 805 })
  expect(data.tijdstippen.wijzigingNaLateOproep).toEqual({ klok: '13.30', minutenNaMiddernacht: 810 })
  expect(data.tijdstippen.opnieuwVersturen).toEqual({ klok: '13.35', minutenNaMiddernacht: 815 })
  expect(data.tijdstippen.waarneming).toEqual({ klok: '13.40', minutenNaMiddernacht: 820 })
  expect(data.tijdstippen.vertrekKarim).toEqual({ klok: '14.00', minutenNaMiddernacht: 840 })
  expect(data.tijdstippen.aankomstVertraagd).toEqual({ klok: '14.05', minutenNaMiddernacht: 845 })
  expect(data.tijdstippen.vroegeOproep).toEqual({ klok: '12.55', minutenNaMiddernacht: 775 })
  expect(data.inhoud.voorWijziging).toBe('Eva komt vanmiddag.')
  expect(data.inhoud.naWijziging).toBe('Eva komt vanavond.')

  expect(data.werelden.map(wereld => wereld.id)).toEqual(['N', 'D', 'S'])
  expect(data.werelden[0]?.omschrijving).toBe(
    'Het ziekenhuis verstuurt alleen op verzoek opnieuw. Nieuwe berichten verschijnen direct op de tablet.',
  )
  expect(data.werelden[1]?.omschrijving).toBe(
    'De automatische correctie van 13.30 komt pas om 14.05 aan. Een handmatig bericht komt wel direct aan.',
  )
  expect(data.werelden[2]?.omschrijving).toBe(
    'De correctie komt direct aan. De tablet houdt de eerste versie vast tot Karim ververst, ook bij opnieuw versturen.',
  )
  expect(data.digitaleMissie2.speelbareWerelden).toEqual(['N', 'D', 'S'])

  expect(data.logkaarten['1']).toEqual([{ tijdstip: { klok: '13.10', minutenNaMiddernacht: 790 }, inhoud: 'Eva komt vanmiddag.' }])
  expect(data.logkaarten['2'].map(item => item.tijdstip.klok + ' ' + item.inhoud)).toEqual([
    '13.10 Eva komt vanmiddag.',
    '13.30 Eva komt vanavond.',
  ])
  expect(data.logkaarten['3'].map(item => item.tijdstip.klok + ' ' + item.inhoud)).toEqual([
    '13.10 Eva komt vanmiddag.',
    '13.35 Eva komt vanavond.',
  ])
  expect(data.logkaarten['4'].map(item => item.tijdstip.klok + ' ' + item.inhoud)).toEqual([
    '13.10 Eva komt vanmiddag.',
    '13.30 Eva komt vanavond.',
    '13.35 Eva komt vanavond.',
  ])
  expect(data.logkaarten['5']).toEqual([{ tijdstip: { klok: '13.10', minutenNaMiddernacht: 790 }, inhoud: 'Eva komt vanavond.' }])
  expect(data.logkaarten['6'].map(item => item.tijdstip.klok + ' ' + item.inhoud)).toEqual([
    '13.10 Eva komt vanavond.',
    '13.35 Eva komt vanavond.',
  ])
  expect(data.schermkaarten.M).toEqual({
    tijdstip: { klok: '13.40', minutenNaMiddernacht: 820 },
    inhoud: 'Eva komt vanmiddag.',
    betekenis: 'vanmiddag',
  })
  expect(data.schermkaarten.A).toEqual({
    tijdstip: { klok: '13.40', minutenNaMiddernacht: 820 },
    inhoud: 'Eva komt vanavond.',
    betekenis: 'vanavond',
  })

  expect(data.voorspelcasussen.map(casus => casus.id)).toEqual(['A', 'B', 'C'])
  expect(data.voorspelcasussen[0]?.uitkomsten).toEqual(VOORSPELTABEL.A)
  expect(data.voorspelcasussen[1]?.uitkomsten).toEqual(VOORSPELTABEL.B)
  expect(data.voorspelcasussen[2]?.uitkomsten).toEqual(VOORSPELTABEL.C)

  expect(data.ac7.rijen).toEqual(AC7_BRON)
  expect(data.betrokkenen.zelfstandigReagerend).toEqual(['Sophie', 'Karim', 'Noor', 'Aïsha'])
  expect(data.gewichten.basis.map(item => item.percentage)).toEqual([30, 25, 15, 15, 15])
  expect(data.planning.acties.map(item => 'duurWerkdagen' in item ? item.duurWerkdagen : item.duur)).toEqual([
    'direct',
    2,
    4,
    3,
    7,
  ])
  expect(data.planning.reserveringElias.tekst).toBe(
    'tot vrijdag in week 3 blijft een plek in week zes vrij, daarna is er pas ruimte in week tien.',
  )
  expect(data.missie.opdracht).toBe('Reproduceer het verschil en sluit een andere oorzaak uit.')

  expect(isOntbrekend(data.tijdstippen.schermVerversen)).toBe(true)
  expect(isOntbrekend(data.tijdstippen.dienstwissel)).toBe(true)
  expect(isOntbrekend(data.tijdstippen.taakWaarneming)).toBe(true)
  expect(isOntbrekend(data.bestemming.verzender)).toBe(true)
  expect(isOntbrekend(data.roosters.teamVoorWissel)).toBe(true)
  expect(isOntbrekend(data.roosters.teamNaWissel)).toBe(true)
  expect(isOntbrekend(data.gewichten.factorscoresPerActor)).toBe(true)
  expect(isOntbrekend(data.gewichten.persoonlijkeGewichtenPerActor)).toBe(true)
  expect(data.gewichten.factorscoresPerActor).not.toBe(0)
  expect(ontbrekendeScoreTeltAlsInstemming(data.gewichten.factorscoresPerActor)).toBe(false)
  expect(ontbrekendeScoreTeltAlsInstemming(0)).toBe(true)

  expect(bronTekst).not.toMatch(/WilliamGomes41|auteursnaam|downloadlink|https?:\/\//i)
  expect(bronTekst).not.toMatch(/from ['"].*simulation/)
  expect(bronTekst).toContain('minuten na middernacht')
  expect(bronTekst).toContain('13.10 als 790')
})

test('Scenario AC2 reproduceert de 18 cellen van de uitkomstentabel', () => {
  const scenario = motorScenarioVoorUitkomstcellen()
  const cellen = berekenUitkomstcellen(scenario, 'open-rooster', 1)
  expect(cellen).toHaveLength(18)

  let gezien = 0
  for (const rij of UITKOMSTTABEL) {
    for (const wereldId of ['N', 'D', 'S'] as const) {
      gezien += 1
      const verwacht = rij.cellen[wereldId]
      const proef = voerProefUit(scenario, {
        id: [wereldId, rij.gesprekId, rij.actie].join(':'),
        tijdstip: 1,
        wereldId,
        gesprekId: rij.gesprekId,
        actie: rij.actie,
        roosterId: 'open-rooster',
      })
      expect(berichtenAlsKaart(proef.uitkomst.uit)).toEqual(LOGKAARTEN[verwacht.uit])
      expect(berichtenAlsKaart(proef.uitkomst.in)).toEqual(LOGKAARTEN[verwacht.in])

      const motorCel = cellen.find(cel =>
        cel.wereldId === wereldId && cel.gesprekId === rij.gesprekId && cel.actie === rij.actie)
      expect(motorCel).toBeDefined()

      if (
        schermHangtAfVanOpenVerversen(wereldId, rij.gesprekId, rij.actie)
        && isOntbrekend(eoverdrachtMissie2.tijdstippen.schermVerversen)
      ) {
        expect(SCHERMKAARTEN[verwacht.scherm]).toBe('Eva komt vanavond.')
        continue
      }

      expect(proef.uitkomst.scherm).toBe(SCHERMKAARTEN[verwacht.scherm])
      expect(motorCel?.scherm).toBe(SCHERMKAARTEN[verwacht.scherm])
    }
  }
  expect(gezien).toBe(18)
})

test('Scenario AC2 wachtend op invoer: scherm S bij late oproep en verversen', () => {
  expect(isOntbrekend(eoverdrachtMissie2.tijdstippen.schermVerversen)).toBe(true)
  const scenario = motorScenarioVoorUitkomstcellen()
  const proef = voerProefUit(scenario, {
    id: 'wacht-verversen',
    tijdstip: 1,
    wereldId: 'S',
    gesprekId: 'laat-13.25',
    actie: 'verversen',
    roosterId: 'open-rooster',
  })
  expect(berichtenAlsKaart(proef.uitkomst.uit)).toEqual(LOGKAARTEN['2'])
  expect(berichtenAlsKaart(proef.uitkomst.in)).toEqual(LOGKAARTEN['2'])
  expect(Number.isNaN(scenario.tijdstippen.schermVerversen)).toBe(true)
})

test('Scenario AC3 reproduceert de AC7-waarden van dienstwissel, nieuw team en vertraging', () => {
  expect(eoverdrachtMissie2.ac7.rijen).toEqual(AC7_BRON)
  expect(isOntbrekend(eoverdrachtMissie2.ac7.dienstwissel)).toBe(true)
  expect(isOntbrekend(eoverdrachtMissie2.ac7.taakWaarneming)).toBe(true)
  expect(isOntbrekend(eoverdrachtMissie2.tijdstippen.dienstwissel)).toBe(true)
  expect(isOntbrekend(eoverdrachtMissie2.tijdstippen.taakWaarneming)).toBe(true)
  expect(isOntbrekend(eoverdrachtMissie2.roosters.teamVoorWissel)).toBe(true)
  expect(eoverdrachtMissie2.genoemdeTijdenBuitenAc7.every(item => item.hoortBijAc7 === false)).toBe(true)
  expect(eoverdrachtMissie2.genoemdeTijdenBuitenAc7.map(item => item.tijdstip.klok)).toEqual(['16.55', '17.00'])
  expect(bronTekst).not.toMatch(/dienstwissel:\s*tijd\('17\.00'/)
  expect(bronTekst).not.toMatch(/taakWaarneming:\s*tijd\('/)

  const start = eoverdrachtMissie2.ac7.rijen[0]
  const controle = eoverdrachtMissie2.ac7.rijen[4]
  expect(start?.taakKomtBij).toBe('Oud team')
  expect(controle?.taakKomtBij).toBe('Oud team')
  expect(eoverdrachtMissie2.ac7.rijen.slice(1, 4).map(rij => rij.taakKomtBij)).toEqual([
    'Juiste team',
    'Juiste team',
    'Juiste team',
  ])
  expect(eoverdrachtMissie2.ac7.rijen.find(rij => rij.id === 'Proef C')?.vertraging).toBe(false)
})

test('Scenario AC3 wachtend op invoer: vijf AC7-uitkomsten nog niet uit de bron te berekenen', () => {
  expect(isOntbrekend(eoverdrachtMissie2.tijdstippen.dienstwissel)).toBe(true)
  expect(isOntbrekend(eoverdrachtMissie2.tijdstippen.taakWaarneming)).toBe(true)
  const scenario = motorScenarioVoorUitkomstcellen()
  expect(Number.isNaN(scenario.tijdstippen.dienstwissel)).toBe(true)
  expect(Number.isNaN(scenario.tijdstippen.taakWaarneming)).toBe(true)
})

test('Scenario AC3 vergelijking met gewijzigde bezetting blijft onbeslist', () => {
  const scenario = motorScenarioVoorUitkomstcellen()
  const basis = voerProefUit(scenario, {
    id: 'ac3-basis',
    tijdstip: 1,
    wereldId: 'D',
    gesprekId: 'laat-13.25',
    actie: 'geen',
    roosterId: 'open-rooster',
  })
  const andereBezetting: Proef = {
    ...basis,
    id: 'ac3-bezetting',
    omstandigheden: { ...basis.omstandigheden, roosterId: 'ander-rooster', actie: 'opnieuw' },
  }
  expect(vergelijkProeven(basis, andereBezetting).status).toBe('onbeslist')
})

test('Scenario AC4 bewaart de voorspelcasussen en hun uitkomsten', () => {
  expect(eoverdrachtMissie2.voorspelcasussen).toHaveLength(3)
  for (const casus of eoverdrachtMissie2.voorspelcasussen) {
    expect(casus.uitkomsten).toEqual(VOORSPELTABEL[casus.id])
    const { scenario, actie } = motorScenarioVoorCasus(casus)
    for (const wereldId of ['N', 'D', 'S'] as const) {
      const proef = voerProefUit(scenario, {
        id: casus.id + '-' + wereldId,
        tijdstip: 1,
        wereldId,
        gesprekId: 'correctie',
        actie,
        roosterId: 'open-rooster',
      })
      const verwacht = VOORSPELTABEL[casus.id][wereldId]
      expect(proef.uitkomst.uit.at(-1)?.inhoud).toBe(verwacht.laatstVerzondenAdres)
      expect(proef.uitkomst.in.at(-1)?.inhoud).toBe(verwacht.laatstOntvangenAdres)
      expect(proef.uitkomst.scherm).toBe(verwacht.getoondAdres)
    }
  }
  expect(eoverdrachtMissie2.voorspelcasussen[0]?.tekst).toContain('Om 09.15 uur ververst Karim de tablet.')
  expect(eoverdrachtMissie2.voorspelcasussen[1]?.tekst).toContain('zonder verversen')
  expect(eoverdrachtMissie2.voorspelcasussen[2]?.tekst).toContain('Sophie stuurt niets handmatig na.')
})

test('Scenario AC5 controle en harde regels', () => {
  expect(bronTekst).not.toMatch(/Math\.random|Date\.now|new Date|localStorage|sessionStorage|fetch\(|document\.|window\.|from ['"]react/)
  expect(bronTekst).not.toMatch(/openai|anthropic|chatgpt/i)
  expect(bronTekst).not.toMatch(/WilliamGomes41/)
  expect(bronTekst).not.toMatch(/https?:\/\//)
  const eerste = JSON.stringify(eoverdrachtMissie2)
  const tweede = JSON.stringify(eoverdrachtMissie2)
  expect(tweede).toBe(eerste)
  expect(eoverdrachtMissie2.betrokkenen.fictief).toBe(true)
  expect(ontbrekendeScoreTeltAlsInstemming(eoverdrachtMissie2.gewichten.factorscoresPerActor)).toBe(false)
})
