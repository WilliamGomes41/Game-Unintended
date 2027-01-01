import {
  beoordeelMissie2,
  voerProefUit,
  type ExtraActie,
  type Missie2Scenario,
  type Proef,
} from './missie2'

export type StrategieNaam = 'willekeurig' | 'vaste-route' | 'onderzoek'

export type Zet = {
  wereldId: string
  gesprekId: string
  actie: ExtraActie
  roosterId: string
}

export type Geval = {
  id: string
  wereldId: string
  roosterId: string
}

export type SimulatieInvoer = {
  scenario: Missie2Scenario
  tijdsbudget?: number
  seed: number
  aantalRuns: number
  gevallen?: Geval[]
}

export type StrategieScore = {
  strategie: StrategieNaam
  aantalOplosbaar: number
  aantalSucces: number
  aandeelSucces: number
  maxGebruikteZetten: number
}

export type MechanismeScore = {
  mechanisme: string
  strategie: StrategieNaam
  aantalOplosbaar: number
  aantalSucces: number
  aandeelSucces: number
}

export type RunUitslag = {
  gevalId: string
  mechanisme: string
  roosterId: string
  strategie: StrategieNaam
  run: number
  seed: number
  oplosbaar: boolean
  geslaagd: boolean
  zetten: Zet[]
  proeven: Proef[]
}

export type SimulatieRapport = {
  seed: number
  tijdsbudget: number
  aantalRuns: number
  gebruikteMechanismen: string[]
  gebruikteRoosters: string[]
  oplosbareGevallen: string[]
  onoplosbareGevallen: string[]
  perStrategie: StrategieScore[]
  perMechanisme: MechanismeScore[]
  willekeurigAandeel: number
  onderzoekAandeel: number
  onderStreefwaarde: boolean
  gokkenEvenGoedAlsOnderzoek: boolean
  melding: string | null
  runs: RunUitslag[]
}

export const STREEFWAARDE_WILLEKEURIG = 0.1
export const STANDAARD_TIJDSBUDGET = 3

const STRATEGIEEN: StrategieNaam[] = ['willekeurig', 'vaste-route', 'onderzoek']

const MELDING_GOKKEN_EVEN_GOED =
  'Gokken werkt even goed als onderzoek; dit moet worden onderzocht voordat de demo wordt uitgebreid.'

const MELDING_GOKKEN_BETER =
  'Gokken scoort beter dan onderzoek; dit moet worden onderzocht voordat de demo wordt uitgebreid.'

export function maakGenerator(seed: number): () => number {
  let toestand = seed >>> 0
  return () => {
    toestand = (toestand + 0x6D2B79F5) >>> 0
    let waarde = toestand
    waarde = Math.imul(waarde ^ (waarde >>> 15), waarde | 1)
    waarde ^= waarde + Math.imul(waarde ^ (waarde >>> 7), waarde | 61)
    return ((waarde ^ (waarde >>> 14)) >>> 0) / 4294967296
  }
}

export function ligtOnderStreefwaarde(aandeel: number): boolean {
  return aandeel < STREEFWAARDE_WILLEKEURIG
}

export function vergelijkGokkenMetOnderzoek(
  willekeurigAandeel: number,
  onderzoekAandeel: number,
): { evenGoed: boolean; melding: string | null } {
  const evenGoed = willekeurigAandeel === onderzoekAandeel
  if (evenGoed) {
    return { evenGoed, melding: MELDING_GOKKEN_EVEN_GOED }
  }
  if (willekeurigAandeel > onderzoekAandeel) {
    return { evenGoed, melding: MELDING_GOKKEN_BETER }
  }
  return { evenGoed, melding: null }
}

export function mechanismeVanWereld(scenario: Missie2Scenario, wereldId: string): string {
  const wereld = scenario.werelden.find(item => item.id === wereldId)
  if (!wereld) throw new Error('Ontbrekende invoer: wereld ' + wereldId)
  const namen: string[] = []
  if (wereld.mechanismen.correctieVertrektNiet) namen.push('correctieVertrektNiet')
  if (wereld.mechanismen.oudBerichtOverschrijft) namen.push('oudBerichtOverschrijft')
  if (wereld.mechanismen.taakBlijftBijVorigTeam) namen.push('taakBlijftBijVorigTeam')
  if (wereld.mechanismen.correctieVertraagd) namen.push('correctieVertraagd')
  return namen.join('+') || 'geen'
}

export function bouwGevallen(scenario: Missie2Scenario): Geval[] {
  const gevallen: Geval[] = []
  for (const wereld of scenario.werelden) {
    for (const rooster of scenario.roosters) {
      gevallen.push({
        id: wereld.id + ':' + rooster.id,
        wereldId: wereld.id,
        roosterId: rooster.id,
      })
    }
  }
  return gevallen
}

function eisPositiefGeheel(waarde: number, naam: string): void {
  if (!Number.isInteger(waarde) || waarde < 1) {
    throw new Error('Ongeldige invoer: ' + naam)
  }
}

function optiesVoorGeval(scenario: Missie2Scenario, geval: Geval): Zet[] {
  const zetten: Zet[] = []
  for (const gesprek of scenario.gesprekken) {
    for (const actie of scenario.acties) {
      zetten.push({
        wereldId: geval.wereldId,
        gesprekId: gesprek.id,
        actie,
        roosterId: geval.roosterId,
      })
    }
  }
  if (!zetten.length) throw new Error('Geen zetten beschikbaar voor geval ' + geval.id)
  return zetten
}

function zelfdeZet(a: Zet, b: Zet): boolean {
  return a.wereldId === b.wereldId
    && a.gesprekId === b.gesprekId
    && a.actie === b.actie
    && a.roosterId === b.roosterId
}

function aantalVerschillen(a: Zet, b: Zet): number {
  let aantal = 0
  if (a.wereldId !== b.wereldId) aantal += 1
  if (a.gesprekId !== b.gesprekId) aantal += 1
  if (a.actie !== b.actie) aantal += 1
  if (a.roosterId !== b.roosterId) aantal += 1
  return aantal
}

function voerZetUit(
  scenario: Missie2Scenario,
  zet: Zet,
  volgnummer: number,
  seed: number,
): Proef {
  return voerProefUit(scenario, {
    id: ['sim', seed, volgnummer, zet.wereldId, zet.gesprekId, zet.actie, zet.roosterId].join(':'),
    tijdstip: volgnummer,
    wereldId: zet.wereldId,
    gesprekId: zet.gesprekId,
    actie: zet.actie,
    roosterId: zet.roosterId,
    seed,
  })
}

function uniekeProeven(scenario: Missie2Scenario, opties: Zet[], seed: number): Proef[] {
  return opties.map((zet, index) => voerZetUit(scenario, zet, index + 1, seed))
}

export function isGevalOplosbaar(
  scenario: Missie2Scenario,
  geval: Geval,
  tijdsbudget: number,
): boolean {
  if (tijdsbudget < 2) return false
  const opties = optiesVoorGeval(scenario, geval)
  const proeven = uniekeProeven(scenario, opties, 0)
  if (tijdsbudget >= 2) {
    for (const proef of proeven) {
      const herhaling = voerZetUit(scenario, {
        wereldId: proef.omstandigheden.wereldId,
        gesprekId: proef.omstandigheden.gesprekId,
        actie: proef.omstandigheden.actie,
        roosterId: proef.omstandigheden.roosterId,
      }, 2, 0)
      if (beoordeelMissie2([proef, herhaling]).afgerond) return true
    }
  }
  if (tijdsbudget < 3) return false
  for (const eerste of proeven) {
    if (!eerste.uitkomst.fout) continue
    for (const tweede of proeven) {
      const links: Zet = {
        wereldId: eerste.omstandigheden.wereldId,
        gesprekId: eerste.omstandigheden.gesprekId,
        actie: eerste.omstandigheden.actie,
        roosterId: eerste.omstandigheden.roosterId,
      }
      const rechts: Zet = {
        wereldId: tweede.omstandigheden.wereldId,
        gesprekId: tweede.omstandigheden.gesprekId,
        actie: tweede.omstandigheden.actie,
        roosterId: tweede.omstandigheden.roosterId,
      }
      if (aantalVerschillen(links, rechts) !== 1) continue
      const zelfdeUitkomst = eerste.uitkomst.scherm === tweede.uitkomst.scherm
        && eerste.uitkomst.taakBij === tweede.uitkomst.taakBij
      if (zelfdeUitkomst) continue
      const herhaling = voerZetUit(scenario, links, 3, 0)
      if (beoordeelMissie2([eerste, herhaling, tweede]).afgerond) return true
    }
  }
  return false
}

function kiesWillekeurig(opties: Zet[], volgende: () => number): Zet {
  const index = Math.floor(volgende() * opties.length)
  const keuze = opties[index]
  if (!keuze) throw new Error('Willekeurige keuze ontbreekt')
  return keuze
}

function bouwVasteRoute(opties: Zet[]): Zet[] {
  const route: Zet[] = []
  for (const optie of opties) {
    route.push(optie, optie)
  }
  return route
}

function kiesOnderzoekZet(
  opties: Zet[],
  geschiedenis: { zet: Zet; proef: Proef }[],
): Zet {
  if (!geschiedenis.length) {
    const start = opties[0]
    if (!start) throw new Error('Startzet ontbreekt')
    return start
  }

  const laatste = geschiedenis[geschiedenis.length - 1]
  if (!laatste) throw new Error('Geschiedenis ontbreekt')

  if (laatste.proef.uitkomst.fout) {
    const herhaald = geschiedenis.filter(item => zelfdeZet(item.zet, laatste.zet)).length
    if (herhaald < 2) return laatste.zet
    for (const kandidaat of opties) {
      if (aantalVerschillen(laatste.zet, kandidaat) !== 1) continue
      if (geschiedenis.some(item => zelfdeZet(item.zet, kandidaat))) continue
      return kandidaat
    }
  }

  for (const kandidaat of opties) {
    if (!geschiedenis.some(item => zelfdeZet(item.zet, kandidaat))) return kandidaat
  }

  const mislukte = geschiedenis.find(item => item.proef.uitkomst.fout)
  if (mislukte) return mislukte.zet
  return laatste.zet
}

function speelStrategie(
  scenario: Missie2Scenario,
  geval: Geval,
  strategie: StrategieNaam,
  tijdsbudget: number,
  seed: number,
): { zetten: Zet[]; proeven: Proef[]; geslaagd: boolean } {
  const opties = optiesVoorGeval(scenario, geval)
  const volgende = maakGenerator(seed)
  const route = bouwVasteRoute(opties)
  const zetten: Zet[] = []
  const proeven: Proef[] = []
  const geschiedenis: { zet: Zet; proef: Proef }[] = []

  for (let stap = 0; stap < tijdsbudget; stap++) {
    let zet: Zet
    if (strategie === 'willekeurig') {
      zet = kiesWillekeurig(opties, volgende)
    } else if (strategie === 'vaste-route') {
      const gekozen = route[stap % route.length]
      if (!gekozen) throw new Error('Vaste route is leeg')
      zet = gekozen
    } else {
      zet = kiesOnderzoekZet(opties, geschiedenis)
    }
    const proef = voerZetUit(scenario, zet, stap + 1, seed)
    zetten.push(zet)
    proeven.push(proef)
    geschiedenis.push({ zet, proef })
    if (beoordeelMissie2(proeven).afgerond) {
      return { zetten, proeven, geslaagd: true }
    }
  }
  return { zetten, proeven, geslaagd: false }
}

function aandeel(succes: number, totaal: number): number {
  if (totaal === 0) return 0
  return succes / totaal
}

function uniekeTeksten(waarden: string[]): string[] {
  return [...new Set(waarden)]
}

export function voerSimulatietestUit(invoer: SimulatieInvoer): SimulatieRapport {
  const tijdsbudget = invoer.tijdsbudget ?? STANDAARD_TIJDSBUDGET
  eisPositiefGeheel(tijdsbudget, 'tijdsbudget')
  eisPositiefGeheel(invoer.aantalRuns, 'aantalRuns')
  if (!Number.isInteger(invoer.seed)) throw new Error('Ongeldige invoer: seed')

  const gevallen = invoer.gevallen ?? bouwGevallen(invoer.scenario)
  if (!gevallen.length) throw new Error('Geen gevallen om te vergelijken')

  const oplosbaarheid = new Map<string, boolean>()
  for (const geval of gevallen) {
    oplosbaarheid.set(geval.id, isGevalOplosbaar(invoer.scenario, geval, tijdsbudget))
  }

  const runs: RunUitslag[] = []
  for (const geval of gevallen) {
    const mechanisme = mechanismeVanWereld(invoer.scenario, geval.wereldId)
    const oplosbaar = oplosbaarheid.get(geval.id) === true
    for (const strategie of STRATEGIEEN) {
      for (let run = 0; run < invoer.aantalRuns; run++) {
        const runSeed = invoer.seed + run
        const gespeeld = speelStrategie(
          invoer.scenario,
          geval,
          strategie,
          tijdsbudget,
          runSeed,
        )
        if (gespeeld.zetten.length > tijdsbudget) {
          throw new Error('Strategie overschreed het tijdsbudget')
        }
        runs.push({
          gevalId: geval.id,
          mechanisme,
          roosterId: geval.roosterId,
          strategie,
          run,
          seed: runSeed,
          oplosbaar,
          geslaagd: gespeeld.geslaagd,
          zetten: gespeeld.zetten,
          proeven: gespeeld.proeven,
        })
      }
    }
  }

  const oplosbareRuns = runs.filter(item => item.oplosbaar)
  const perStrategie: StrategieScore[] = STRATEGIEEN.map(strategie => {
    const selectie = oplosbareRuns.filter(item => item.strategie === strategie)
    const aantalSucces = selectie.filter(item => item.geslaagd).length
    return {
      strategie,
      aantalOplosbaar: selectie.length,
      aantalSucces,
      aandeelSucces: aandeel(aantalSucces, selectie.length),
      maxGebruikteZetten: runs
        .filter(item => item.strategie === strategie)
        .reduce((max, item) => Math.max(max, item.zetten.length), 0),
    }
  })

  const mechanismen = uniekeTeksten(gevallen.map(geval =>
    mechanismeVanWereld(invoer.scenario, geval.wereldId)))
  const perMechanisme: MechanismeScore[] = []
  for (const mechanisme of mechanismen) {
    for (const strategie of STRATEGIEEN) {
      const selectie = oplosbareRuns.filter(item =>
        item.mechanisme === mechanisme && item.strategie === strategie)
      const aantalSucces = selectie.filter(item => item.geslaagd).length
      perMechanisme.push({
        mechanisme,
        strategie,
        aantalOplosbaar: selectie.length,
        aantalSucces,
        aandeelSucces: aandeel(aantalSucces, selectie.length),
      })
    }
  }

  const willekeurig = perStrategie.find(item => item.strategie === 'willekeurig')
  const onderzoek = perStrategie.find(item => item.strategie === 'onderzoek')
  const aantalOplosbareMetingen = willekeurig?.aantalOplosbaar ?? 0
  const willekeurigAandeel = willekeurig?.aandeelSucces ?? 0
  const onderzoekAandeel = onderzoek?.aandeelSucces ?? 0
  const vergelijking = vergelijkGokkenMetOnderzoek(willekeurigAandeel, onderzoekAandeel)
  const onderStreefwaarde = aantalOplosbareMetingen > 0
    && ligtOnderStreefwaarde(willekeurigAandeel)

  return {
    seed: invoer.seed,
    tijdsbudget,
    aantalRuns: invoer.aantalRuns,
    gebruikteMechanismen: mechanismen,
    gebruikteRoosters: uniekeTeksten(gevallen.map(geval => geval.roosterId)),
    oplosbareGevallen: gevallen.filter(geval => oplosbaarheid.get(geval.id)).map(geval => geval.id),
    onoplosbareGevallen: gevallen.filter(geval => !oplosbaarheid.get(geval.id)).map(geval => geval.id),
    perStrategie,
    perMechanisme,
    willekeurigAandeel,
    onderzoekAandeel,
    onderStreefwaarde,
    gokkenEvenGoedAlsOnderzoek: vergelijking.evenGoed,
    melding: vergelijking.melding,
    runs,
  }
}
