/**
 * Deterministische planner voor tijdsplanning.
 * Geen imports: alle spelregelwaarden komen uit de verplichte invoer.
 *
 * Tijdconventie (expliciet, geen verborgen standaard):
 * - Alle tijden zijn gehele getallen.
 * - Perioden zijn half-open: start inclusief, eind exclusief, genoteerd als [start, eind).
 * - Aansluitende perioden [a, b) en [b, c) overlappen niet.
 * - Een route is haalbaar als de vroegste einddatum <= planningshorizon.eind.
 * - Eindverlies wordt beoordeeld wanneer huidigeTijd >= planningshorizon.eind.
 * - Bij een reservering hoort boekingstijd t bij de regel met boekingVan <= t < boekingTot.
 */

export class Validatiefout extends Error {
  readonly onderdeel: string

  constructor(onderdeel: string) {
    super('Validatiefout: ' + onderdeel)
    this.name = 'Validatiefout'
    this.onderdeel = onderdeel
  }
}

export class Planningsfout extends Error {
  readonly onderdeel: string

  constructor(onderdeel: string) {
    super('Planningsfout: ' + onderdeel)
    this.name = 'Planningsfout'
    this.onderdeel = onderdeel
  }
}

export type RouteSoort = 'pilot' | 'definitief'

export type ActieRegel = {
  soort: string
  tijdkosten: number
  bezetting: number
}

export type Specialist = {
  id: string
  beschikbaarVan: number
  beschikbaarTot: number
}

export type Opdracht = {
  id: string
  actieSoort: string
  specialistIds: string[]
  afhankelijkVan: string[]
  reserveringId: string | null
}

export type Route = {
  id: string
  soort: RouteSoort
  opdrachtIds: string[]
  zelfstandigeVolledigeDienstcyclus: boolean
}

export type ReserveringRegel = {
  boekingVan: number
  boekingTot: number
  gereserveerdVan: number
  gereserveerdTot: number
}

export type Reservering = {
  id: string
  specialistId: string
  regels: ReserveringRegel[]
}

export type OnzekereLevertijd = {
  id: string
  opdrachtId: string
  waarde: number
}

export type Afspraak = {
  id: string
  tekst: string
}

export type KritiekeTaak = {
  id: string
  kritiek: boolean
  opgevolgd: boolean
  terugvalrouteId: string | null
}

export type Terugvalroute = {
  id: string
}

export type Spoor = {
  id: string
  tekst: string
}

export type GeplandeOpdracht = {
  opdrachtId: string
  start: number
  eind: number
  specialistIds: string[]
  boekingsmoment: number
}

export type BevestigdeActie = {
  soort: string
  start: number
  eind: number
  specialistIds: string[]
}

export type VerplichteTestperiode = {
  duur: number
  afhankelijkVan: string[]
  specialistIds: string[]
}

export type Planningshorizon = {
  begin: number
  eind: number
}

export type PlannerInvoer = {
  spelregelVersie: string
  huidigeTijd: number
  planningshorizon: Planningshorizon
  acties: ActieRegel[]
  opdrachten: Opdracht[]
  routes: Route[]
  specialisten: Specialist[]
  verplichteTestperiode: VerplichteTestperiode
  reserveringen: Reservering[]
  onzekereLevertijden: OnzekereLevertijd[]
  kosten: number
  afspraken: Afspraak[]
  kritiekeTaken: KritiekeTaak[]
  terugvalroutes: Terugvalroute[]
  sporen: Spoor[]
  planning: GeplandeOpdracht[]
}

export type Herstartpunt = {
  missie: number
  huidigeTijd: number
  planning: GeplandeOpdracht[]
  bevestigdeActies: BevestigdeActie[]
  kosten: number
  afspraken: Afspraak[]
  routes: Route[]
  kritiekeTaken: KritiekeTaak[]
  gestopt: boolean
}

export type PlannerToestand = PlannerInvoer & {
  gestopt: boolean
  herstartpunten: Herstartpunt[]
  bevestigdeActies: BevestigdeActie[]
}

export type GeplandeStap = {
  soort: 'opdracht' | 'testperiode'
  id: string
  start: number
  eind: number
  specialistIds: string[]
  afhankelijkVan: string[]
}

export type RouteVooruitblik = {
  routeId: string
  soort: RouteSoort
  haalbaar: boolean
  vroegsteEinddatum: number | null
  stappen: GeplandeStap[]
  gebruikteTijden: { onderdeel: string; start: number; eind: number }[]
  gebruikteAfhankelijkheden: { opdrachtId: string; afhankelijkVan: string[] }[]
  gebruikteBezetting: { opdrachtId: string; specialistIds: string[] }[]
  gebruikteTestperiode: VerplichteTestperiode
  gebruikteReserveringen: {
    reserveringId: string
    boekingsmoment: number
    gereserveerdVan: number
    gereserveerdTot: number
  }[]
  reserveringTeLaatVoorEerstePeriode: boolean
  teLateStap: TeLateStap | null
}

export type TeLateStap = {
  soort: 'opdracht' | 'testperiode' | 'route'
  id: string
  vroegsteEind: number | null
  horizonEind: number
  gegevens: string[]
}

export type BasisUitkomst = {
  spelregelVersie: string
  bewerking: string
  gegevens: string[]
}

export type SporenUitkomst = BasisUitkomst & {
  sporen: Spoor[]
  huidigeTijd: number
}

export type VooruitblikUitkomst = BasisUitkomst & {
  huidigeTijd: number
  planningshorizon: Planningshorizon
  routes: RouteVooruitblik[]
  gekozenRouteId: string | null
  vroegsteEinddatum: number | null
  onzekereLevertijden: OnzekereLevertijd[]
  laatsteRouteWeggevallen: boolean
  teLateStap: TeLateStap | null
  keuzes: Array<'stoppen' | 'terugkeren'>
}

export type ToestandUitkomst = BasisUitkomst & {
  toestand: PlannerToestand
}

export type HerstartUitkomst = BasisUitkomst & {
  toestand: PlannerToestand
  bewaard: boolean
  missie: number
}

export type LivegangUitkomst = BasisUitkomst & {
  livegangGestopt: boolean
  taakId: string | null
}

export type EindUitkomst = BasisUitkomst & {
  aanEindeHorizon: boolean
  verloren: boolean
  reden: string | null
}

function vergelijkTekst(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

function isObject(waarde: unknown): waarde is Record<string, unknown> {
  return typeof waarde === 'object' && waarde !== null && !Array.isArray(waarde)
}

function eisAanwezig(bron: Record<string, unknown>, veld: string, pad: string): unknown {
  if (!(veld in bron) || bron[veld] === undefined) {
    throw new Validatiefout('ontbrekend veld ' + pad + '.' + veld)
  }
  return bron[veld]
}

function eisObject(waarde: unknown, pad: string): Record<string, unknown> {
  if (waarde === null) throw new Validatiefout('veld ' + pad + ' is null')
  if (!isObject(waarde)) throw new Validatiefout('ongeldig object ' + pad)
  return waarde
}

function eisTekst(waarde: unknown, pad: string): string {
  if (typeof waarde !== 'string' || waarde.trim().length === 0) {
    throw new Validatiefout('ongeldige tekst ' + pad)
  }
  return waarde
}

function eisBoolean(waarde: unknown, pad: string): boolean {
  if (typeof waarde !== 'boolean') throw new Validatiefout('ongeldige boolean ' + pad)
  return waarde
}

function eisGeheel(waarde: unknown, pad: string): number {
  if (typeof waarde !== 'number' || !Number.isInteger(waarde)) {
    throw new Validatiefout('ongeldig geheel getal ' + pad)
  }
  return waarde
}

function eisNietNegatiefGeheel(waarde: unknown, pad: string): number {
  const getal = eisGeheel(waarde, pad)
  if (getal < 0) throw new Validatiefout('negatief getal ' + pad)
  return getal
}

function eisLijst(waarde: unknown, pad: string): unknown[] {
  if (waarde === null) throw new Validatiefout('veld ' + pad + ' is null')
  if (!Array.isArray(waarde)) throw new Validatiefout('ongeldige lijst ' + pad)
  return waarde
}

function eisTekstLijst(waarde: unknown, pad: string): string[] {
  return eisLijst(waarde, pad).map((item, index) => eisTekst(item, pad + '[' + index + ']'))
}

function uniekeIds(ids: string[], pad: string): void {
  const gezien = new Set<string>()
  for (const id of ids) {
    if (gezien.has(id)) throw new Validatiefout('dubbele id ' + pad + ' ' + id)
    gezien.add(id)
  }
}

function kopieerLijst<T>(bron: readonly T[], kopie: (item: T) => T): T[] {
  return bron.map(kopie)
}

function kopieerActie(item: ActieRegel): ActieRegel {
  return { soort: item.soort, tijdkosten: item.tijdkosten, bezetting: item.bezetting }
}

function kopieerSpecialist(item: Specialist): Specialist {
  return {
    id: item.id,
    beschikbaarVan: item.beschikbaarVan,
    beschikbaarTot: item.beschikbaarTot,
  }
}

function kopieerOpdracht(item: Opdracht): Opdracht {
  return {
    id: item.id,
    actieSoort: item.actieSoort,
    specialistIds: [...item.specialistIds],
    afhankelijkVan: [...item.afhankelijkVan],
    reserveringId: item.reserveringId,
  }
}

function kopieerRoute(item: Route): Route {
  return {
    id: item.id,
    soort: item.soort,
    opdrachtIds: [...item.opdrachtIds],
    zelfstandigeVolledigeDienstcyclus: item.zelfstandigeVolledigeDienstcyclus,
  }
}

function kopieerReservering(item: Reservering): Reservering {
  return {
    id: item.id,
    specialistId: item.specialistId,
    regels: item.regels.map(regel => ({
      boekingVan: regel.boekingVan,
      boekingTot: regel.boekingTot,
      gereserveerdVan: regel.gereserveerdVan,
      gereserveerdTot: regel.gereserveerdTot,
    })),
  }
}

function kopieerLevertijd(item: OnzekereLevertijd): OnzekereLevertijd {
  return { id: item.id, opdrachtId: item.opdrachtId, waarde: item.waarde }
}

function kopieerAfspraak(item: Afspraak): Afspraak {
  return { id: item.id, tekst: item.tekst }
}

function kopieerTaak(item: KritiekeTaak): KritiekeTaak {
  return {
    id: item.id,
    kritiek: item.kritiek,
    opgevolgd: item.opgevolgd,
    terugvalrouteId: item.terugvalrouteId,
  }
}

function kopieerTerugval(item: Terugvalroute): Terugvalroute {
  return { id: item.id }
}

function kopieerSpoor(item: Spoor): Spoor {
  return { id: item.id, tekst: item.tekst }
}

function kopieerPlanning(item: GeplandeOpdracht): GeplandeOpdracht {
  return {
    opdrachtId: item.opdrachtId,
    start: item.start,
    eind: item.eind,
    specialistIds: [...item.specialistIds],
    boekingsmoment: item.boekingsmoment,
  }
}

function kopieerBevestigdeActie(item: BevestigdeActie): BevestigdeActie {
  return {
    soort: item.soort,
    start: item.start,
    eind: item.eind,
    specialistIds: [...item.specialistIds],
  }
}

function kopieerTestperiode(item: VerplichteTestperiode): VerplichteTestperiode {
  return {
    duur: item.duur,
    afhankelijkVan: [...item.afhankelijkVan],
    specialistIds: [...item.specialistIds],
  }
}

function kopieerHerstartpunt(item: Herstartpunt): Herstartpunt {
  return {
    missie: item.missie,
    huidigeTijd: item.huidigeTijd,
    planning: kopieerLijst(item.planning, kopieerPlanning),
    bevestigdeActies: kopieerLijst(item.bevestigdeActies, kopieerBevestigdeActie),
    kosten: item.kosten,
    afspraken: kopieerLijst(item.afspraken, kopieerAfspraak),
    routes: kopieerLijst(item.routes, kopieerRoute),
    kritiekeTaken: kopieerLijst(item.kritiekeTaken, kopieerTaak),
    gestopt: item.gestopt,
  }
}

export function kopieerToestand(toestand: PlannerToestand): PlannerToestand {
  return {
    spelregelVersie: toestand.spelregelVersie,
    huidigeTijd: toestand.huidigeTijd,
    planningshorizon: {
      begin: toestand.planningshorizon.begin,
      eind: toestand.planningshorizon.eind,
    },
    acties: kopieerLijst(toestand.acties, kopieerActie),
    opdrachten: kopieerLijst(toestand.opdrachten, kopieerOpdracht),
    routes: kopieerLijst(toestand.routes, kopieerRoute),
    specialisten: kopieerLijst(toestand.specialisten, kopieerSpecialist),
    verplichteTestperiode: kopieerTestperiode(toestand.verplichteTestperiode),
    reserveringen: kopieerLijst(toestand.reserveringen, kopieerReservering),
    onzekereLevertijden: kopieerLijst(toestand.onzekereLevertijden, kopieerLevertijd),
    kosten: toestand.kosten,
    afspraken: kopieerLijst(toestand.afspraken, kopieerAfspraak),
    kritiekeTaken: kopieerLijst(toestand.kritiekeTaken, kopieerTaak),
    terugvalroutes: kopieerLijst(toestand.terugvalroutes, kopieerTerugval),
    sporen: kopieerLijst(toestand.sporen, kopieerSpoor),
    planning: kopieerLijst(toestand.planning, kopieerPlanning),
    gestopt: toestand.gestopt,
    herstartpunten: kopieerLijst(toestand.herstartpunten, kopieerHerstartpunt),
    bevestigdeActies: kopieerLijst(toestand.bevestigdeActies, kopieerBevestigdeActie),
  }
}

function leesActie(waarde: unknown, pad: string): ActieRegel {
  const bron = eisObject(waarde, pad)
  return {
    soort: eisTekst(eisAanwezig(bron, 'soort', pad), pad + '.soort'),
    tijdkosten: eisNietNegatiefGeheel(eisAanwezig(bron, 'tijdkosten', pad), pad + '.tijdkosten'),
    bezetting: eisNietNegatiefGeheel(eisAanwezig(bron, 'bezetting', pad), pad + '.bezetting'),
  }
}

function leesSpecialist(waarde: unknown, pad: string): Specialist {
  const bron = eisObject(waarde, pad)
  const beschikbaarVan = eisGeheel(eisAanwezig(bron, 'beschikbaarVan', pad), pad + '.beschikbaarVan')
  const beschikbaarTot = eisGeheel(eisAanwezig(bron, 'beschikbaarTot', pad), pad + '.beschikbaarTot')
  if (beschikbaarTot <= beschikbaarVan) {
    throw new Validatiefout('ongeldige beschikbaarheidsperiode ' + pad)
  }
  return {
    id: eisTekst(eisAanwezig(bron, 'id', pad), pad + '.id'),
    beschikbaarVan,
    beschikbaarTot,
  }
}

function leesOpdracht(waarde: unknown, pad: string): Opdracht {
  const bron = eisObject(waarde, pad)
  const reserveringIdRuw = eisAanwezig(bron, 'reserveringId', pad)
  let reserveringId: string | null
  if (reserveringIdRuw === null) reserveringId = null
  else reserveringId = eisTekst(reserveringIdRuw, pad + '.reserveringId')
  return {
    id: eisTekst(eisAanwezig(bron, 'id', pad), pad + '.id'),
    actieSoort: eisTekst(eisAanwezig(bron, 'actieSoort', pad), pad + '.actieSoort'),
    specialistIds: eisTekstLijst(eisAanwezig(bron, 'specialistIds', pad), pad + '.specialistIds'),
    afhankelijkVan: eisTekstLijst(eisAanwezig(bron, 'afhankelijkVan', pad), pad + '.afhankelijkVan'),
    reserveringId,
  }
}

function leesRoute(waarde: unknown, pad: string): Route {
  const bron = eisObject(waarde, pad)
  const soort = eisTekst(eisAanwezig(bron, 'soort', pad), pad + '.soort')
  if (soort !== 'pilot' && soort !== 'definitief') {
    throw new Validatiefout('ongeldige routesoort ' + pad + '.soort')
  }
  return {
    id: eisTekst(eisAanwezig(bron, 'id', pad), pad + '.id'),
    soort,
    opdrachtIds: eisTekstLijst(eisAanwezig(bron, 'opdrachtIds', pad), pad + '.opdrachtIds'),
    zelfstandigeVolledigeDienstcyclus: eisBoolean(
      eisAanwezig(bron, 'zelfstandigeVolledigeDienstcyclus', pad),
      pad + '.zelfstandigeVolledigeDienstcyclus',
    ),
  }
}

function leesReserveringRegel(waarde: unknown, pad: string): ReserveringRegel {
  const bron = eisObject(waarde, pad)
  const boekingVan = eisGeheel(eisAanwezig(bron, 'boekingVan', pad), pad + '.boekingVan')
  const boekingTot = eisGeheel(eisAanwezig(bron, 'boekingTot', pad), pad + '.boekingTot')
  const gereserveerdVan = eisGeheel(eisAanwezig(bron, 'gereserveerdVan', pad), pad + '.gereserveerdVan')
  const gereserveerdTot = eisGeheel(eisAanwezig(bron, 'gereserveerdTot', pad), pad + '.gereserveerdTot')
  if (boekingTot <= boekingVan) throw new Validatiefout('ongeldige boekingsperiode ' + pad)
  if (gereserveerdTot <= gereserveerdVan) throw new Validatiefout('ongeldige reserveringsperiode ' + pad)
  return { boekingVan, boekingTot, gereserveerdVan, gereserveerdTot }
}

function leesReservering(waarde: unknown, pad: string): Reservering {
  const bron = eisObject(waarde, pad)
  const regels = eisLijst(eisAanwezig(bron, 'regels', pad), pad + '.regels')
    .map((item, index) => leesReserveringRegel(item, pad + '.regels[' + index + ']'))
  if (!regels.length) throw new Validatiefout('lege reserveringsregels ' + pad)
  return {
    id: eisTekst(eisAanwezig(bron, 'id', pad), pad + '.id'),
    specialistId: eisTekst(eisAanwezig(bron, 'specialistId', pad), pad + '.specialistId'),
    regels,
  }
}

function leesLevertijd(waarde: unknown, pad: string): OnzekereLevertijd {
  const bron = eisObject(waarde, pad)
  return {
    id: eisTekst(eisAanwezig(bron, 'id', pad), pad + '.id'),
    opdrachtId: eisTekst(eisAanwezig(bron, 'opdrachtId', pad), pad + '.opdrachtId'),
    waarde: eisGeheel(eisAanwezig(bron, 'waarde', pad), pad + '.waarde'),
  }
}

function leesAfspraak(waarde: unknown, pad: string): Afspraak {
  const bron = eisObject(waarde, pad)
  return {
    id: eisTekst(eisAanwezig(bron, 'id', pad), pad + '.id'),
    tekst: eisTekst(eisAanwezig(bron, 'tekst', pad), pad + '.tekst'),
  }
}

function leesTaak(waarde: unknown, pad: string): KritiekeTaak {
  const bron = eisObject(waarde, pad)
  const terugvalRuw = eisAanwezig(bron, 'terugvalrouteId', pad)
  let terugvalrouteId: string | null
  if (terugvalRuw === null) terugvalrouteId = null
  else terugvalrouteId = eisTekst(terugvalRuw, pad + '.terugvalrouteId')
  return {
    id: eisTekst(eisAanwezig(bron, 'id', pad), pad + '.id'),
    kritiek: eisBoolean(eisAanwezig(bron, 'kritiek', pad), pad + '.kritiek'),
    opgevolgd: eisBoolean(eisAanwezig(bron, 'opgevolgd', pad), pad + '.opgevolgd'),
    terugvalrouteId,
  }
}

function leesTerugval(waarde: unknown, pad: string): Terugvalroute {
  const bron = eisObject(waarde, pad)
  return { id: eisTekst(eisAanwezig(bron, 'id', pad), pad + '.id') }
}

function leesSpoor(waarde: unknown, pad: string): Spoor {
  const bron = eisObject(waarde, pad)
  return {
    id: eisTekst(eisAanwezig(bron, 'id', pad), pad + '.id'),
    tekst: eisTekst(eisAanwezig(bron, 'tekst', pad), pad + '.tekst'),
  }
}

function leesBevestigdeActie(waarde: unknown, pad: string): BevestigdeActie {
  const bron = eisObject(waarde, pad)
  const start = eisGeheel(eisAanwezig(bron, 'start', pad), pad + '.start')
  const eind = eisGeheel(eisAanwezig(bron, 'eind', pad), pad + '.eind')
  if (eind < start) throw new Validatiefout('ongeldige actieperiode ' + pad)
  return {
    soort: eisTekst(eisAanwezig(bron, 'soort', pad), pad + '.soort'),
    start,
    eind,
    specialistIds: eisTekstLijst(eisAanwezig(bron, 'specialistIds', pad), pad + '.specialistIds'),
  }
}

function leesPlanning(waarde: unknown, pad: string): GeplandeOpdracht {
  const bron = eisObject(waarde, pad)
  const start = eisGeheel(eisAanwezig(bron, 'start', pad), pad + '.start')
  const eind = eisGeheel(eisAanwezig(bron, 'eind', pad), pad + '.eind')
  if (eind <= start) throw new Validatiefout('ongeldige planningsperiode ' + pad)
  return {
    opdrachtId: eisTekst(eisAanwezig(bron, 'opdrachtId', pad), pad + '.opdrachtId'),
    start,
    eind,
    specialistIds: eisTekstLijst(eisAanwezig(bron, 'specialistIds', pad), pad + '.specialistIds'),
    boekingsmoment: eisGeheel(eisAanwezig(bron, 'boekingsmoment', pad), pad + '.boekingsmoment'),
  }
}

function leesTestperiode(waarde: unknown, pad: string): VerplichteTestperiode {
  const bron = eisObject(waarde, pad)
  return {
    duur: eisNietNegatiefGeheel(eisAanwezig(bron, 'duur', pad), pad + '.duur'),
    afhankelijkVan: eisTekstLijst(eisAanwezig(bron, 'afhankelijkVan', pad), pad + '.afhankelijkVan'),
    specialistIds: eisTekstLijst(eisAanwezig(bron, 'specialistIds', pad), pad + '.specialistIds'),
  }
}

function zoekActie(acties: ActieRegel[], soort: string): ActieRegel {
  const gevonden = acties.find(item => item.soort === soort)
  if (!gevonden) throw new Validatiefout('onbekende actie ' + soort)
  return gevonden
}

function zoekOpdracht(opdrachten: Opdracht[], id: string): Opdracht {
  const gevonden = opdrachten.find(item => item.id === id)
  if (!gevonden) throw new Validatiefout('onbekende opdracht ' + id)
  return gevonden
}

function zoekSpecialist(specialisten: Specialist[], id: string): Specialist {
  const gevonden = specialisten.find(item => item.id === id)
  if (!gevonden) throw new Validatiefout('onbekende specialist ' + id)
  return gevonden
}

function heeftCyclus(opdrachten: Opdracht[]): string | null {
  const kaart = new Map(opdrachten.map(item => [item.id, item.afhankelijkVan]))
  const bezig = new Set<string>()
  const klaar = new Set<string>()
  const loop = (id: string): boolean => {
    if (klaar.has(id)) return false
    if (bezig.has(id)) return true
    bezig.add(id)
    for (const vorige of kaart.get(id) ?? []) {
      if (loop(vorige)) return true
    }
    bezig.delete(id)
    klaar.add(id)
    return false
  }
  for (const opdracht of opdrachten) {
    if (loop(opdracht.id)) return opdracht.id
  }
  return null
}

function controleerBoekingsregels(reservering: Reservering): void {
  const regels = [...reservering.regels].sort((a, b) => a.boekingVan - b.boekingVan || a.boekingTot - b.boekingTot)
  for (let i = 0; i < regels.length; i++) {
    const links = regels[i]
    if (!links) continue
    for (let j = i + 1; j < regels.length; j++) {
      const rechts = regels[j]
      if (!rechts) continue
      if (links.boekingVan < rechts.boekingTot && rechts.boekingVan < links.boekingTot) {
        throw new Validatiefout('overlappende boekingsperiodes reservering ' + reservering.id)
      }
    }
  }
}

export function valideerPlannerInvoer(waarde: unknown): PlannerInvoer {
  return leesPlannerInvoer(waarde, true)
}

function leesPlannerInvoer(waarde: unknown, eisVolledigeAfhankelijkheden: boolean): PlannerInvoer {
  const bron = eisObject(waarde, 'invoer')
  const spelregelVersie = eisTekst(eisAanwezig(bron, 'spelregelVersie', 'invoer'), 'invoer.spelregelVersie')
  const huidigeTijd = eisGeheel(eisAanwezig(bron, 'huidigeTijd', 'invoer'), 'invoer.huidigeTijd')
  const horizonBron = eisObject(eisAanwezig(bron, 'planningshorizon', 'invoer'), 'invoer.planningshorizon')
  const planningshorizon: Planningshorizon = {
    begin: eisGeheel(eisAanwezig(horizonBron, 'begin', 'invoer.planningshorizon'), 'invoer.planningshorizon.begin'),
    eind: eisGeheel(eisAanwezig(horizonBron, 'eind', 'invoer.planningshorizon'), 'invoer.planningshorizon.eind'),
  }
  if (planningshorizon.eind <= planningshorizon.begin) {
    throw new Validatiefout('ongeldige planningshorizon invoer.planningshorizon')
  }

  const acties = eisLijst(eisAanwezig(bron, 'acties', 'invoer'), 'invoer.acties')
    .map((item, index) => leesActie(item, 'invoer.acties[' + index + ']'))
  const opdrachten = eisLijst(eisAanwezig(bron, 'opdrachten', 'invoer'), 'invoer.opdrachten')
    .map((item, index) => leesOpdracht(item, 'invoer.opdrachten[' + index + ']'))
  const routes = eisLijst(eisAanwezig(bron, 'routes', 'invoer'), 'invoer.routes')
    .map((item, index) => leesRoute(item, 'invoer.routes[' + index + ']'))
  const specialisten = eisLijst(eisAanwezig(bron, 'specialisten', 'invoer'), 'invoer.specialisten')
    .map((item, index) => leesSpecialist(item, 'invoer.specialisten[' + index + ']'))
  const verplichteTestperiode = leesTestperiode(
    eisAanwezig(bron, 'verplichteTestperiode', 'invoer'),
    'invoer.verplichteTestperiode',
  )
  const reserveringen = eisLijst(eisAanwezig(bron, 'reserveringen', 'invoer'), 'invoer.reserveringen')
    .map((item, index) => leesReservering(item, 'invoer.reserveringen[' + index + ']'))
  const onzekereLevertijden = eisLijst(
    eisAanwezig(bron, 'onzekereLevertijden', 'invoer'),
    'invoer.onzekereLevertijden',
  ).map((item, index) => leesLevertijd(item, 'invoer.onzekereLevertijden[' + index + ']'))
  const kosten = eisGeheel(eisAanwezig(bron, 'kosten', 'invoer'), 'invoer.kosten')
  const afspraken = eisLijst(eisAanwezig(bron, 'afspraken', 'invoer'), 'invoer.afspraken')
    .map((item, index) => leesAfspraak(item, 'invoer.afspraken[' + index + ']'))
  const kritiekeTaken = eisLijst(eisAanwezig(bron, 'kritiekeTaken', 'invoer'), 'invoer.kritiekeTaken')
    .map((item, index) => leesTaak(item, 'invoer.kritiekeTaken[' + index + ']'))
  const terugvalroutes = eisLijst(eisAanwezig(bron, 'terugvalroutes', 'invoer'), 'invoer.terugvalroutes')
    .map((item, index) => leesTerugval(item, 'invoer.terugvalroutes[' + index + ']'))
  const sporen = eisLijst(eisAanwezig(bron, 'sporen', 'invoer'), 'invoer.sporen')
    .map((item, index) => leesSpoor(item, 'invoer.sporen[' + index + ']'))
  const planning = eisLijst(eisAanwezig(bron, 'planning', 'invoer'), 'invoer.planning')
    .map((item, index) => leesPlanning(item, 'invoer.planning[' + index + ']'))

  uniekeIds(acties.map(item => item.soort), 'acties')
  uniekeIds(opdrachten.map(item => item.id), 'opdrachten')
  uniekeIds(routes.map(item => item.id), 'routes')
  uniekeIds(specialisten.map(item => item.id), 'specialisten')
  uniekeIds(reserveringen.map(item => item.id), 'reserveringen')
  uniekeIds(onzekereLevertijden.map(item => item.id), 'onzekereLevertijden')
  uniekeIds(afspraken.map(item => item.id), 'afspraken')
  uniekeIds(kritiekeTaken.map(item => item.id), 'kritiekeTaken')
  uniekeIds(terugvalroutes.map(item => item.id), 'terugvalroutes')
  uniekeIds(sporen.map(item => item.id), 'sporen')
  uniekeIds(planning.map(item => item.opdrachtId), 'planning')

  const opdrachtIds = new Set(opdrachten.map(item => item.id))
  const specialistIds = new Set(specialisten.map(item => item.id))
  const reserveringIds = new Set(reserveringen.map(item => item.id))
  const terugvalIds = new Set(terugvalroutes.map(item => item.id))
  const actieSoorten = new Set(acties.map(item => item.soort))

  for (const opdracht of opdrachten) {
    if (!actieSoorten.has(opdracht.actieSoort)) {
      throw new Validatiefout('onbekende actie ' + opdracht.actieSoort)
    }
    const actie = zoekActie(acties, opdracht.actieSoort)
    if (opdracht.specialistIds.length !== actie.bezetting) {
      throw new Validatiefout('bezetting opdracht ' + opdracht.id)
    }
    uniekeIds(opdracht.specialistIds, 'opdracht.specialistIds ' + opdracht.id)
    uniekeIds(opdracht.afhankelijkVan, 'opdracht.afhankelijkVan ' + opdracht.id)
    for (const specialistId of opdracht.specialistIds) {
      if (!specialistIds.has(specialistId)) throw new Validatiefout('onbekende specialist ' + specialistId)
    }
    for (const afhankelijk of opdracht.afhankelijkVan) {
      if (!opdrachtIds.has(afhankelijk)) throw new Validatiefout('onbekende opdracht ' + afhankelijk)
      if (afhankelijk === opdracht.id) throw new Validatiefout('cyclus in afhankelijkheden ' + opdracht.id)
    }
    if (opdracht.reserveringId !== null && !reserveringIds.has(opdracht.reserveringId)) {
      throw new Validatiefout('onbekende reservering ' + opdracht.reserveringId)
    }
  }

  for (const route of routes) {
    uniekeIds(route.opdrachtIds, 'route.opdrachtIds ' + route.id)
    for (const opdrachtId of route.opdrachtIds) {
      if (!opdrachtIds.has(opdrachtId)) throw new Validatiefout('onbekende opdracht ' + opdrachtId)
    }
  }

  for (const specialistId of verplichteTestperiode.specialistIds) {
    if (!specialistIds.has(specialistId)) throw new Validatiefout('onbekende specialist ' + specialistId)
  }
  uniekeIds(verplichteTestperiode.specialistIds, 'verplichteTestperiode.specialistIds')
  uniekeIds(verplichteTestperiode.afhankelijkVan, 'verplichteTestperiode.afhankelijkVan')
  for (const afhankelijk of verplichteTestperiode.afhankelijkVan) {
    if (!opdrachtIds.has(afhankelijk)) throw new Validatiefout('onbekende opdracht ' + afhankelijk)
  }

  for (const reservering of reserveringen) {
    if (!specialistIds.has(reservering.specialistId)) {
      throw new Validatiefout('onbekende specialist ' + reservering.specialistId)
    }
    controleerBoekingsregels(reservering)
  }

  for (const levertijd of onzekereLevertijden) {
    if (!opdrachtIds.has(levertijd.opdrachtId)) {
      throw new Validatiefout('onbekende opdracht ' + levertijd.opdrachtId)
    }
  }

  for (const taak of kritiekeTaken) {
    if (taak.terugvalrouteId !== null && !terugvalIds.has(taak.terugvalrouteId)) {
      throw new Validatiefout('onbekende terugvalroute ' + taak.terugvalrouteId)
    }
  }

  for (const gepland of planning) {
    if (!opdrachtIds.has(gepland.opdrachtId)) {
      throw new Validatiefout('onbekende opdracht ' + gepland.opdrachtId)
    }
    const opdracht = zoekOpdracht(opdrachten, gepland.opdrachtId)
    if (gepland.specialistIds.length !== opdracht.specialistIds.length) {
      throw new Validatiefout('bezetting planning ' + gepland.opdrachtId)
    }
    for (const specialistId of gepland.specialistIds) {
      if (!specialistIds.has(specialistId)) throw new Validatiefout('onbekende specialist ' + specialistId)
    }
    const verwachteSpecialisten = [...opdracht.specialistIds].sort(vergelijkTekst)
    const gegevenSpecialisten = [...gepland.specialistIds].sort(vergelijkTekst)
    if (verwachteSpecialisten.join(',') !== gegevenSpecialisten.join(',')) {
      throw new Validatiefout('bezetting planning ' + gepland.opdrachtId)
    }
    const duur = zoekActie(acties, opdracht.actieSoort).tijdkosten
    if (gepland.eind - gepland.start !== duur) {
      throw new Validatiefout('duur planning ' + gepland.opdrachtId)
    }
  }

  for (let i = 0; i < planning.length; i++) {
    const links = planning[i]
    if (!links) continue
    for (let j = i + 1; j < planning.length; j++) {
      const rechts = planning[j]
      if (!rechts) continue
      const gedeeld = links.specialistIds.some(id => rechts.specialistIds.includes(id))
      if (gedeeld && links.start < rechts.eind && rechts.start < links.eind) {
        throw new Validatiefout('overlap planning ' + links.opdrachtId + ' ' + rechts.opdrachtId)
      }
    }
  }

  for (const gepland of planning) {
    const opdracht = zoekOpdracht(opdrachten, gepland.opdrachtId)
    for (const afhankelijk of opdracht.afhankelijkVan) {
      const eerder = planning.find(item => item.opdrachtId === afhankelijk)
      if (!eerder) {
        if (eisVolledigeAfhankelijkheden) {
          throw new Validatiefout('afhankelijkheid planning ' + gepland.opdrachtId + ' ' + afhankelijk)
        }
        continue
      }
      if (eerder.eind > gepland.start) {
        throw new Validatiefout('volgorde planning ' + gepland.opdrachtId + ' ' + afhankelijk)
      }
    }
    if (gepland.boekingsmoment > huidigeTijd) {
      throw new Validatiefout(
        'boekingsmoment ' + gepland.opdrachtId + ' ' + String(gepland.boekingsmoment) + ' na huidigeTijd',
      )
    }
    if (opdracht.reserveringId !== null) {
      toetsGereserveerdePeriode(
        reserveringen,
        opdracht,
        gepland.start,
        gepland.eind,
        gepland.boekingsmoment,
        'planning ' + gepland.opdrachtId,
      )
    }
  }

  const cyclus = heeftCyclus(opdrachten)
  if (cyclus) throw new Validatiefout('cyclus in afhankelijkheden ' + cyclus)

  return {
    spelregelVersie,
    huidigeTijd,
    planningshorizon,
    acties,
    opdrachten,
    routes,
    specialisten,
    verplichteTestperiode,
    reserveringen,
    onzekereLevertijden,
    kosten,
    afspraken,
    kritiekeTaken,
    terugvalroutes,
    sporen,
    planning,
  }
}

export function maakPlannerToestand(waarde: unknown): PlannerToestand {
  const invoer = valideerPlannerInvoer(waarde)
  return {
    ...invoer,
    acties: kopieerLijst(invoer.acties, kopieerActie),
    opdrachten: kopieerLijst(invoer.opdrachten, kopieerOpdracht),
    routes: kopieerLijst(invoer.routes, kopieerRoute),
    specialisten: kopieerLijst(invoer.specialisten, kopieerSpecialist),
    verplichteTestperiode: kopieerTestperiode(invoer.verplichteTestperiode),
    reserveringen: kopieerLijst(invoer.reserveringen, kopieerReservering),
    onzekereLevertijden: kopieerLijst(invoer.onzekereLevertijden, kopieerLevertijd),
    afspraken: kopieerLijst(invoer.afspraken, kopieerAfspraak),
    kritiekeTaken: kopieerLijst(invoer.kritiekeTaken, kopieerTaak),
    terugvalroutes: kopieerLijst(invoer.terugvalroutes, kopieerTerugval),
    sporen: kopieerLijst(invoer.sporen, kopieerSpoor),
    planning: kopieerLijst(invoer.planning, kopieerPlanning),
    gestopt: false,
    herstartpunten: [],
    bevestigdeActies: [],
  }
}

function eisToestand(waarde: unknown): PlannerToestand {
  const bron = eisObject(waarde, 'toestand')
  const invoer = leesPlannerInvoer(bron, false)
  const gestopt = eisBoolean(eisAanwezig(bron, 'gestopt', 'toestand'), 'toestand.gestopt')
  const herstartpunten = eisLijst(eisAanwezig(bron, 'herstartpunten', 'toestand'), 'toestand.herstartpunten')
    .map((item, index) => {
      const punt = eisObject(item, 'toestand.herstartpunten[' + index + ']')
      return {
        missie: eisGeheel(eisAanwezig(punt, 'missie', 'herstartpunt'), 'herstartpunt.missie'),
        huidigeTijd: eisGeheel(eisAanwezig(punt, 'huidigeTijd', 'herstartpunt'), 'herstartpunt.huidigeTijd'),
        planning: eisLijst(eisAanwezig(punt, 'planning', 'herstartpunt'), 'herstartpunt.planning')
          .map((rij, rijIndex) => leesPlanning(rij, 'herstartpunt.planning[' + rijIndex + ']')),
        bevestigdeActies: eisLijst(
          eisAanwezig(punt, 'bevestigdeActies', 'herstartpunt'),
          'herstartpunt.bevestigdeActies',
        ).map((rij, rijIndex) => leesBevestigdeActie(rij, 'herstartpunt.bevestigdeActies[' + rijIndex + ']')),
        kosten: eisGeheel(eisAanwezig(punt, 'kosten', 'herstartpunt'), 'herstartpunt.kosten'),
        afspraken: eisLijst(eisAanwezig(punt, 'afspraken', 'herstartpunt'), 'herstartpunt.afspraken')
          .map((rij, rijIndex) => leesAfspraak(rij, 'herstartpunt.afspraken[' + rijIndex + ']')),
        routes: eisLijst(eisAanwezig(punt, 'routes', 'herstartpunt'), 'herstartpunt.routes')
          .map((rij, rijIndex) => leesRoute(rij, 'herstartpunt.routes[' + rijIndex + ']')),
        kritiekeTaken: eisLijst(eisAanwezig(punt, 'kritiekeTaken', 'herstartpunt'), 'herstartpunt.kritiekeTaken')
          .map((rij, rijIndex) => leesTaak(rij, 'herstartpunt.kritiekeTaken[' + rijIndex + ']')),
        gestopt: eisBoolean(eisAanwezig(punt, 'gestopt', 'herstartpunt'), 'herstartpunt.gestopt'),
      }
    })
  const bevestigdeActies = eisLijst(
    eisAanwezig(bron, 'bevestigdeActies', 'toestand'),
    'toestand.bevestigdeActies',
  ).map((item, index) => leesBevestigdeActie(item, 'toestand.bevestigdeActies[' + index + ']'))
  return { ...invoer, gestopt, herstartpunten, bevestigdeActies }
}

function eisNietGestopt(toestand: PlannerToestand): void {
  if (toestand.gestopt) throw new Planningsfout('toestand is gestopt')
}

function duurVan(toestand: PlannerToestand, opdracht: Opdracht): number {
  return zoekActie(toestand.acties, opdracht.actieSoort).tijdkosten
}

function overlap(startA: number, eindA: number, startB: number, eindB: number): boolean {
  return startA < eindB && startB < eindA
}

function zoekBoekingsregel(reservering: Reservering, boekingsmoment: number): ReserveringRegel | null {
  return reservering.regels.find(
    item => item.boekingVan <= boekingsmoment && boekingsmoment < item.boekingTot,
  ) ?? null
}

function eersteBoekingsregel(reservering: Reservering): ReserveringRegel | null {
  return [...reservering.regels].sort((a, b) => a.boekingVan - b.boekingVan || a.boekingTot - b.boekingTot)[0] ?? null
}

function actieveReserveringen(
  toestand: PlannerToestand,
  boekingsmoment: number,
): { reserveringId: string; specialistId: string; gereserveerdVan: number; gereserveerdTot: number }[] {
  return [...toestand.reserveringen]
    .sort((a, b) => vergelijkTekst(a.id, b.id))
    .flatMap(reservering => {
      const regel = zoekBoekingsregel(reservering, boekingsmoment)
      if (!regel) return []
      return [{
        reserveringId: reservering.id,
        specialistId: reservering.specialistId,
        gereserveerdVan: regel.gereserveerdVan,
        gereserveerdTot: regel.gereserveerdTot,
      }]
    })
}

function misteEersteReserveringsperiode(
  toestand: PlannerToestand,
  opdracht: Opdracht,
  boekingsmoment: number,
): boolean {
  if (opdracht.reserveringId === null) return false
  const reservering = toestand.reserveringen.find(item => item.id === opdracht.reserveringId)
  if (!reservering) return false
  const eerste = eersteBoekingsregel(reservering)
  const huidig = zoekBoekingsregel(reservering, boekingsmoment)
  if (!eerste || !huidig) return Boolean(eerste)
  return eerste.gereserveerdVan !== huidig.gereserveerdVan || eerste.gereserveerdTot !== huidig.gereserveerdTot
}

function bezettePeriodes(
  toestand: PlannerToestand,
  specialistId: string,
  extra: GeplandeStap[],
  eigenOpdracht: Opdracht | null,
  boekingsmoment: number,
): { start: number; eind: number }[] {
  const periodes: { start: number; eind: number }[] = []
  for (const gepland of toestand.planning) {
    if (gepland.specialistIds.includes(specialistId)) {
      periodes.push({ start: gepland.start, eind: gepland.eind })
    }
  }
  for (const actie of toestand.bevestigdeActies) {
    if (actie.specialistIds.includes(specialistId) && actie.eind > actie.start) {
      periodes.push({ start: actie.start, eind: actie.eind })
    }
  }
  for (const stap of extra) {
    if (stap.specialistIds.includes(specialistId)) {
      periodes.push({ start: stap.start, eind: stap.eind })
    }
  }
  for (const reservering of actieveReserveringen(toestand, boekingsmoment)) {
    if (reservering.specialistId !== specialistId) continue
    if (eigenOpdracht && eigenOpdracht.reserveringId === reservering.reserveringId) continue
    periodes.push({ start: reservering.gereserveerdVan, eind: reservering.gereserveerdTot })
  }
  return periodes.sort((a, b) => a.start - b.start || a.eind - b.eind)
}

function pastInBeschikbaarheid(
  toestand: PlannerToestand,
  specialistIds: string[],
  start: number,
  eind: number,
): boolean {
  for (const specialistId of specialistIds) {
    const specialist = zoekSpecialist(toestand.specialisten, specialistId)
    if (start < specialist.beschikbaarVan || eind > specialist.beschikbaarTot) return false
  }
  return true
}

function toetsGereserveerdePeriode(
  reserveringen: Reservering[],
  opdracht: Opdracht,
  start: number,
  eind: number,
  boekingsmoment: number,
  onderdeel: string,
): void {
  if (opdracht.reserveringId === null) return
  const reservering = reserveringen.find(item => item.id === opdracht.reserveringId)
  if (!reservering) throw new Validatiefout('onbekende reservering ' + opdracht.reserveringId)
  const regel = reservering.regels.find(
    item => item.boekingVan <= boekingsmoment && boekingsmoment < item.boekingTot,
  )
  if (!regel) {
    throw new Validatiefout('geen reserveringsregel voor boekingsmoment ' + boekingsmoment)
  }
  if (start < regel.gereserveerdVan || eind > regel.gereserveerdTot) {
    throw new Validatiefout('gereserveerde periode ' + onderdeel)
  }
}

function gereserveerdePeriodeVoorOpdracht(
  toestand: PlannerToestand,
  opdracht: Opdracht | null,
  boekingsmoment: number,
): { van: number; tot: number } | null | undefined {
  if (!opdracht || opdracht.reserveringId === null) return undefined
  const reservering = toestand.reserveringen.find(item => item.id === opdracht.reserveringId)
  if (!reservering) throw new Validatiefout('onbekende reservering ' + opdracht.reserveringId)
  const regel = zoekBoekingsregel(reservering, boekingsmoment)
  if (!regel) return null
  return { van: regel.gereserveerdVan, tot: regel.gereserveerdTot }
}

function eersteVrijeStart(
  toestand: PlannerToestand,
  specialistIds: string[],
  duur: number,
  vroegste: number,
  extra: GeplandeStap[],
  eigenOpdracht: Opdracht | null,
  boekingsmoment: number,
): number | null {
  if (duur === 0) return vroegste
  const venster = gereserveerdePeriodeVoorOpdracht(toestand, eigenOpdracht, boekingsmoment)
  if (venster === null) return null
  let start = vroegste
  if (venster && start < venster.van) start = venster.van
  for (const specialistId of specialistIds) {
    const specialist = zoekSpecialist(toestand.specialisten, specialistId)
    if (start < specialist.beschikbaarVan) start = specialist.beschikbaarVan
  }
  for (let poging = 0; poging < 10000; poging++) {
    const eind = start + duur
    if (venster && (start < venster.van || eind > venster.tot)) return null
    if (!pastInBeschikbaarheid(toestand, specialistIds, start, eind)) {
      let volgende = start + 1
      for (const specialistId of specialistIds) {
        const specialist = zoekSpecialist(toestand.specialisten, specialistId)
        if (start < specialist.beschikbaarVan) volgende = Math.max(volgende, specialist.beschikbaarVan)
        if (eind > specialist.beschikbaarTot) return null
      }
      start = volgende
      continue
    }
    let conflictEind: number | null = null
    for (const specialistId of specialistIds) {
      for (const periode of bezettePeriodes(toestand, specialistId, extra, eigenOpdracht, boekingsmoment)) {
        if (overlap(start, eind, periode.start, periode.eind)) {
          conflictEind = conflictEind === null ? periode.eind : Math.max(conflictEind, periode.eind)
        }
      }
    }
    if (conflictEind === null) return start
    start = conflictEind
  }
  return null
}

function sluitAfhankelijkheden(opdrachten: Opdracht[], startIds: string[]): Set<string> {
  const nodig = new Set<string>()
  const loop = (id: string) => {
    if (nodig.has(id)) return
    nodig.add(id)
    const opdracht = zoekOpdracht(opdrachten, id)
    for (const afhankelijk of opdracht.afhankelijkVan) loop(afhankelijk)
  }
  for (const id of startIds) loop(id)
  return nodig
}

function eindVanOpdracht(stappen: GeplandeStap[], opdrachtId: string): number | null {
  const stap = stappen.find(item => item.soort === 'opdracht' && item.id === opdrachtId)
  return stap ? stap.eind : null
}

function uitersteEindVoorAfhankelijkWerk(
  toestand: PlannerToestand,
  opdrachtId: string,
  extraStappen: GeplandeStap[],
): number | null {
  let limiet: number | null = null
  const gezien = new Set<string>()
  const neemStart = (id: string, start: number) => {
    if (gezien.has(id)) return
    gezien.add(id)
    const andere = toestand.opdrachten.find(item => item.id === id)
    if (!andere?.afhankelijkVan.includes(opdrachtId)) return
    limiet = limiet === null ? start : Math.min(limiet, start)
  }
  for (const gepland of toestand.planning) {
    neemStart(gepland.opdrachtId, gepland.start)
  }
  for (const stap of extraStappen) {
    if (stap.soort !== 'opdracht') continue
    neemStart(stap.id, stap.start)
  }
  return limiet
}

function opdrachtEindigtOpTijdVoorAfhankelijkWerk(
  toestand: PlannerToestand,
  opdrachtId: string,
  eind: number,
  extraStappen: GeplandeStap[],
): boolean {
  const limiet = uitersteEindVoorAfhankelijkWerk(toestand, opdrachtId, extraStappen)
  return limiet === null || eind <= limiet
}

function handtekening(stappen: GeplandeStap[]): string {
  return stappen.map(stap => stap.soort + ':' + stap.id + ':' + String(stap.start)).join('|')
}

function einddatumVan(stappen: GeplandeStap[]): number | null {
  if (!stappen.length) return null
  return Math.max(...stappen.map(stap => stap.eind))
}

function beterSchema(kandidaat: GeplandeStap[], huidig: GeplandeStap[] | null): boolean {
  if (!huidig) return true
  const eindA = einddatumVan(kandidaat)
  const eindB = einddatumVan(huidig)
  if (eindA === null) return false
  if (eindB === null) return true
  if (eindA !== eindB) return eindA < eindB
  return handtekening(kandidaat) < handtekening(huidig)
}

function planTestperiode(
  toestand: PlannerToestand,
  stappen: GeplandeStap[],
  boekingsmoment: number,
): { stappen: GeplandeStap[]; teLateStap: TeLateStap | null } {
  const volgende = stappen.map(stap => ({ ...stap, specialistIds: [...stap.specialistIds], afhankelijkVan: [...stap.afhankelijkVan] }))
  let testStart = toestand.huidigeTijd
  for (const afhankelijk of toestand.verplichteTestperiode.afhankelijkVan) {
    const eind = eindVanOpdracht(volgende, afhankelijk)
    if (eind === null) {
      return {
        stappen: volgende,
        teLateStap: {
          soort: 'testperiode',
          id: 'verplichteTestperiode',
          vroegsteEind: null,
          horizonEind: toestand.planningshorizon.eind,
          gegevens: ['ontbrekende afhankelijkheid ' + afhankelijk],
        },
      }
    }
    if (eind > testStart) testStart = eind
  }
  const start = eersteVrijeStart(
    toestand,
    toestand.verplichteTestperiode.specialistIds,
    toestand.verplichteTestperiode.duur,
    testStart,
    volgende,
    null,
    boekingsmoment,
  )
  if (start === null) {
    return {
      stappen: volgende,
      teLateStap: {
        soort: 'testperiode',
        id: 'verplichteTestperiode',
        vroegsteEind: null,
        horizonEind: toestand.planningshorizon.eind,
        gegevens: ['geen vrij venster voor de verplichte testperiode'],
      },
    }
  }
  volgende.push({
    soort: 'testperiode',
    id: 'verplichteTestperiode',
    start,
    eind: start + toestand.verplichteTestperiode.duur,
    specialistIds: [...toestand.verplichteTestperiode.specialistIds].sort(vergelijkTekst),
    afhankelijkVan: [...toestand.verplichteTestperiode.afhankelijkVan].sort(vergelijkTekst),
  })
  return { stappen: volgende, teLateStap: null }
}

function redenGeenVrijVenster(
  toestand: PlannerToestand,
  opdracht: Opdracht,
  duur: number,
  boekingsmoment: number,
): string[] {
  const venster = gereserveerdePeriodeVoorOpdracht(toestand, opdracht, boekingsmoment)
  if (opdracht.reserveringId !== null && venster === null) {
    return [
      'geen reserveringsregel voor boekingsmoment ' + String(boekingsmoment),
      'reservering ' + opdracht.reserveringId,
    ]
  }
  if (venster && duur > venster.tot - venster.van) {
    return [
      'opdracht past niet in de gereserveerde periode',
      'duur ' + String(duur),
      'periode ' + String(venster.van) + '-' + String(venster.tot),
    ]
  }
  if (misteEersteReserveringsperiode(toestand, opdracht, boekingsmoment)) {
    const eerste = opdracht.reserveringId
      ? eersteBoekingsregel(
        toestand.reserveringen.find(item => item.id === opdracht.reserveringId) ?? {
          id: opdracht.reserveringId,
          specialistId: '',
          regels: [],
        },
      )
      : null
    return [
      'geen vrij venster voor bezetting ' + [...opdracht.specialistIds].sort(vergelijkTekst).join(','),
      'te laat voor de eerste reserveringsperiode ' + String(eerste?.gereserveerdVan ?? ''),
    ]
  }
  return [
    'geen vrij venster voor bezetting ' + [...opdracht.specialistIds].sort(vergelijkTekst).join(','),
    'geen vrij venster',
  ]
}

function zoekVroegstePlanning(
  toestand: PlannerToestand,
  nodig: Set<string>,
  begin: GeplandeStap[],
  boekingsmoment: number,
): { stappen: GeplandeStap[]; teLateStap: TeLateStap | null; reserveringTeLaatVoorEerstePeriode: boolean } {
  const resterend = [...nodig]
    .filter(id => !begin.some(stap => stap.soort === 'opdracht' && stap.id === id))
    .sort(vergelijkTekst)
  let beste: GeplandeStap[] | null = null
  let laatsteFout: TeLateStap | null = null
  let besteTeLaat = false

  const zoek = (stappen: GeplandeStap[], open: string[], teLaat: boolean) => {
    if (!open.length) {
      const metTest = planTestperiode(toestand, stappen, boekingsmoment)
      if (metTest.teLateStap) {
        laatsteFout = metTest.teLateStap
        return
      }
      if (beterSchema(metTest.stappen, beste)) {
        beste = metTest.stappen
        besteTeLaat = teLaat
      }
      return
    }
    const klaar = open.filter(id =>
      zoekOpdracht(toestand.opdrachten, id).afhankelijkVan.every(
        afhankelijk => eindVanOpdracht(stappen, afhankelijk) !== null || !nodig.has(afhankelijk),
      ),
    )
    if (!klaar.length) {
      laatsteFout = {
        soort: 'opdracht',
        id: open[0] ?? 'opdracht',
        vroegsteEind: null,
        horizonEind: toestand.planningshorizon.eind,
        gegevens: ['geen uitvoerbare volgende opdracht'],
      }
      return
    }
    for (const id of klaar) {
      const opdracht = zoekOpdracht(toestand.opdrachten, id)
      let vroegste = toestand.huidigeTijd
      let ontbreekt: string | null = null
      for (const afhankelijk of opdracht.afhankelijkVan) {
        const eind = eindVanOpdracht(stappen, afhankelijk)
        if (eind === null) {
          ontbreekt = afhankelijk
          break
        }
        if (eind > vroegste) vroegste = eind
      }
      if (ontbreekt) {
        laatsteFout = {
          soort: 'opdracht',
          id: opdracht.id,
          vroegsteEind: null,
          horizonEind: toestand.planningshorizon.eind,
          gegevens: ['ontbrekende afhankelijkheid ' + ontbreekt],
        }
        continue
      }
      const duur = duurVan(toestand, opdracht)
      const start = eersteVrijeStart(
        toestand,
        opdracht.specialistIds,
        duur,
        vroegste,
        stappen,
        opdracht,
        boekingsmoment,
      )
      if (start === null) {
        laatsteFout = {
          soort: 'opdracht',
          id: opdracht.id,
          vroegsteEind: null,
          horizonEind: toestand.planningshorizon.eind,
          gegevens: redenGeenVrijVenster(toestand, opdracht, duur, boekingsmoment),
        }
        continue
      }
      const eind = start + duur
      if (!opdrachtEindigtOpTijdVoorAfhankelijkWerk(toestand, opdracht.id, eind, stappen)) {
        const limiet = uitersteEindVoorAfhankelijkWerk(toestand, opdracht.id, stappen)
        laatsteFout = {
          soort: 'opdracht',
          id: opdracht.id,
          vroegsteEind: eind,
          horizonEind: toestand.planningshorizon.eind,
          gegevens: [
            'afhankelijkheid ' + opdracht.id + ' is niet op tijd klaar voor gepland werk',
            'eind ' + String(eind),
            'uiterlijk ' + String(limiet),
          ],
        }
        continue
      }
      zoek(
        [
          ...stappen,
          {
            soort: 'opdracht',
            id: opdracht.id,
            start,
            eind: start + duur,
            specialistIds: [...opdracht.specialistIds].sort(vergelijkTekst),
            afhankelijkVan: [...opdracht.afhankelijkVan].sort(vergelijkTekst),
          },
        ],
        open.filter(item => item !== id),
        teLaat || misteEersteReserveringsperiode(toestand, opdracht, boekingsmoment),
      )
    }
  }

  zoek(begin, resterend, false)
  if (beste) return { stappen: beste, teLateStap: null, reserveringTeLaatVoorEerstePeriode: besteTeLaat }
  const fout: TeLateStap = laatsteFout ?? {
    soort: 'route',
    id: 'route',
    vroegsteEind: null,
    horizonEind: toestand.planningshorizon.eind,
    gegevens: ['geen haalbare volgorde'],
  }
  return {
    stappen: begin,
    teLateStap: fout,
    reserveringTeLaatVoorEerstePeriode: fout.gegevens.some(
      item => item.includes('te laat voor de eerste reserveringsperiode'),
    ),
  }
}

function gebruikteReserveringenVoorRoute(
  toestand: PlannerToestand,
  stappen: GeplandeStap[],
): {
  reserveringId: string
  boekingsmoment: number
  gereserveerdVan: number
  gereserveerdTot: number
}[] {
  const gebruikt: {
    reserveringId: string
    boekingsmoment: number
    gereserveerdVan: number
    gereserveerdTot: number
  }[] = []
  const gezien = new Set<string>()
  for (const stap of [...stappen].sort((a, b) => a.start - b.start || vergelijkTekst(a.id, b.id))) {
    if (stap.soort !== 'opdracht') continue
    const opdracht = zoekOpdracht(toestand.opdrachten, stap.id)
    if (opdracht.reserveringId === null) continue
    const reservering = toestand.reserveringen.find(item => item.id === opdracht.reserveringId)
    if (!reservering) continue
    const geboekt = toestand.planning.find(item => item.opdrachtId === opdracht.id)
    const boekingsmoment = geboekt?.boekingsmoment ?? toestand.huidigeTijd
    const regel = zoekBoekingsregel(reservering, boekingsmoment)
    if (!regel) continue
    const sleutel = [
      reservering.id,
      String(boekingsmoment),
      String(regel.gereserveerdVan),
      String(regel.gereserveerdTot),
      opdracht.id,
    ].join('|')
    if (gezien.has(sleutel)) continue
    gezien.add(sleutel)
    gebruikt.push({
      reserveringId: reservering.id,
      boekingsmoment,
      gereserveerdVan: regel.gereserveerdVan,
      gereserveerdTot: regel.gereserveerdTot,
    })
  }
  for (const item of actieveReserveringen(toestand, toestand.huidigeTijd)) {
    const alVermeld = gebruikt.some(bestaand =>
      bestaand.reserveringId === item.reserveringId
      && bestaand.boekingsmoment === toestand.huidigeTijd
      && bestaand.gereserveerdVan === item.gereserveerdVan
      && bestaand.gereserveerdTot === item.gereserveerdTot,
    )
    if (alVermeld) continue
    gebruikt.push({
      reserveringId: item.reserveringId,
      boekingsmoment: toestand.huidigeTijd,
      gereserveerdVan: item.gereserveerdVan,
      gereserveerdTot: item.gereserveerdTot,
    })
  }
  return gebruikt
}

function planRoute(
  toestand: PlannerToestand,
  route: Route,
): RouteVooruitblik {
  const boekingsmoment = toestand.huidigeTijd
  const nodig = sluitAfhankelijkheden(toestand.opdrachten, [
    ...route.opdrachtIds,
    ...toestand.verplichteTestperiode.afhankelijkVan,
  ])
  const begin: GeplandeStap[] = []

  for (const gepland of [...toestand.planning].sort((a, b) => vergelijkTekst(a.opdrachtId, b.opdrachtId))) {
    if (!nodig.has(gepland.opdrachtId)) continue
    const opdracht = zoekOpdracht(toestand.opdrachten, gepland.opdrachtId)
    begin.push({
      soort: 'opdracht',
      id: opdracht.id,
      start: gepland.start,
      eind: gepland.eind,
      specialistIds: [...gepland.specialistIds].sort(vergelijkTekst),
      afhankelijkVan: [...opdracht.afhankelijkVan].sort(vergelijkTekst),
    })
  }

  const gezocht = zoekVroegstePlanning(toestand, nodig, begin, boekingsmoment)
  const stappen = gezocht.stappen
  let teLateStap = gezocht.teLateStap
  const reserveringTeLaatVoorEerstePeriode = gezocht.reserveringTeLaatVoorEerstePeriode

  const einddata = stappen.map(stap => stap.eind)
  const vroegsteEinddatum = teLateStap || !einddata.length ? null : Math.max(...einddata)
  const binnenHorizon = vroegsteEinddatum !== null && vroegsteEinddatum <= toestand.planningshorizon.eind
  if (!teLateStap && vroegsteEinddatum !== null && vroegsteEinddatum > toestand.planningshorizon.eind) {
    const late = [...stappen]
      .filter(stap => stap.eind > toestand.planningshorizon.eind)
      .sort((a, b) => b.eind - a.eind || vergelijkTekst(a.id, b.id))[0]
    teLateStap = {
      soort: late?.soort ?? 'route',
      id: late?.id ?? route.id,
      vroegsteEind: late?.eind ?? vroegsteEinddatum,
      horizonEind: toestand.planningshorizon.eind,
      gegevens: [
        'einddatum ' + String(vroegsteEinddatum),
        'horizon ' + String(toestand.planningshorizon.eind),
        'afhankelijkheden ' + (late?.afhankelijkVan.join(',') ?? ''),
        'bezetting ' + (late?.specialistIds.join(',') ?? ''),
      ],
    }
  }

  return {
    routeId: route.id,
    soort: route.soort,
    haalbaar: binnenHorizon && teLateStap === null,
    vroegsteEinddatum,
    stappen: [...stappen].sort((a, b) => a.start - b.start || vergelijkTekst(a.id, b.id)),
    gebruikteTijden: stappen
      .map(stap => ({ onderdeel: stap.soort + ':' + stap.id, start: stap.start, eind: stap.eind }))
      .sort((a, b) => a.start - b.start || vergelijkTekst(a.onderdeel, b.onderdeel)),
    gebruikteAfhankelijkheden: [...nodig]
      .sort(vergelijkTekst)
      .map(id => ({
        opdrachtId: id,
        afhankelijkVan: [...zoekOpdracht(toestand.opdrachten, id).afhankelijkVan].sort(vergelijkTekst),
      })),
    gebruikteBezetting: [...nodig]
      .sort(vergelijkTekst)
      .map(id => ({
        opdrachtId: id,
        specialistIds: [...zoekOpdracht(toestand.opdrachten, id).specialistIds].sort(vergelijkTekst),
      })),
    gebruikteTestperiode: kopieerTestperiode(toestand.verplichteTestperiode),
    gebruikteReserveringen: gebruikteReserveringenVoorRoute(toestand, stappen),
    reserveringTeLaatVoorEerstePeriode,
    teLateStap,
  }
}

function sorteerLevertijden(lijst: OnzekereLevertijd[]): OnzekereLevertijd[] {
  return [...lijst]
    .map(kopieerLevertijd)
    .sort((a, b) => vergelijkTekst(a.id, b.id))
}

export function bekijkSporen(waarde: unknown): SporenUitkomst {
  const toestand = eisToestand(waarde)
  return {
    spelregelVersie: toestand.spelregelVersie,
    bewerking: 'bekijkSporen',
    gegevens: ['sporen bekijken kost geen tijd', 'huidigeTijd ' + String(toestand.huidigeTijd)],
    sporen: [...toestand.sporen].map(kopieerSpoor).sort((a, b) => vergelijkTekst(a.id, b.id)),
    huidigeTijd: toestand.huidigeTijd,
  }
}

export function berekenVooruitblik(waarde: unknown): VooruitblikUitkomst {
  const toestand = eisToestand(waarde)
  const routes = [...toestand.routes]
    .sort((a, b) => vergelijkTekst(a.id, b.id))
    .map(route => planRoute(toestand, route))
  const haalbaar = routes.filter(route => route.haalbaar)
  const gekozen = [...haalbaar].sort((a, b) => {
    const eindA = a.vroegsteEinddatum ?? Number.POSITIVE_INFINITY
    const eindB = b.vroegsteEinddatum ?? Number.POSITIVE_INFINITY
    if (eindA !== eindB) return eindA - eindB
    return vergelijkTekst(a.routeId, b.routeId)
  })[0]
  const laatsteRouteWeggevallen = routes.length > 0 && haalbaar.length === 0
  const teLateStap = laatsteRouteWeggevallen
    ? ([...routes].sort((a, b) => vergelijkTekst(a.routeId, b.routeId)).find(route => route.teLateStap)?.teLateStap ?? {
      soort: 'route' as const,
      id: routes[0]?.routeId ?? 'route',
      vroegsteEind: null,
      horizonEind: toestand.planningshorizon.eind,
      gegevens: ['geen haalbare route'],
    })
    : null
  return {
    spelregelVersie: toestand.spelregelVersie,
    bewerking: 'berekenVooruitblik',
    gegevens: [
      'vooruitblik wijzigt de toestand niet',
      'boekingsmoment ' + String(toestand.huidigeTijd),
      'horizon ' + String(toestand.planningshorizon.eind),
    ],
    huidigeTijd: toestand.huidigeTijd,
    planningshorizon: {
      begin: toestand.planningshorizon.begin,
      eind: toestand.planningshorizon.eind,
    },
    routes,
    gekozenRouteId: gekozen?.routeId ?? null,
    vroegsteEinddatum: gekozen?.vroegsteEinddatum ?? null,
    onzekereLevertijden: sorteerLevertijden(toestand.onzekereLevertijden),
    laatsteRouteWeggevallen,
    teLateStap,
    keuzes: laatsteRouteWeggevallen
      ? (toestand.herstartpunten.length ? ['stoppen', 'terugkeren'] : ['stoppen'])
      : [],
  }
}

function bezettingVrij(
  toestand: PlannerToestand,
  specialistIds: string[],
  start: number,
  eind: number,
  eigenOpdracht: Opdracht | null,
): string | null {
  if (!pastInBeschikbaarheid(toestand, specialistIds, start, eind)) {
    return 'specialist niet beschikbaar'
  }
  for (const specialistId of specialistIds) {
    for (const periode of bezettePeriodes(toestand, specialistId, [], eigenOpdracht, toestand.huidigeTijd)) {
      if (overlap(start, eind, periode.start, periode.eind)) {
        return 'specialist ' + specialistId + ' is al bezet'
      }
    }
  }
  return null
}

export function planWerkIn(
  waarde: unknown,
  opdrachtIdWaarde: unknown,
  startWaarde: unknown,
): ToestandUitkomst {
  const toestand = eisToestand(waarde)
  eisNietGestopt(toestand)
  const opdrachtId = eisTekst(opdrachtIdWaarde, 'opdrachtId')
  const start = eisGeheel(startWaarde, 'start')
  const opdracht = toestand.opdrachten.find(item => item.id === opdrachtId)
  if (!opdracht) throw new Validatiefout('onbekende opdracht ' + opdrachtId)
  if (toestand.planning.some(item => item.opdrachtId === opdrachtId)) {
    throw new Planningsfout('opdracht ' + opdrachtId + ' is al ingepland')
  }
  for (const afhankelijk of opdracht.afhankelijkVan) {
    const eerder = toestand.planning.find(item => item.opdrachtId === afhankelijk)
    if (eerder && eerder.eind > start) {
      throw new Planningsfout('opdracht ' + opdrachtId + ' begint voor afhankelijkheid ' + afhankelijk)
    }
  }
  const duur = duurVan(toestand, opdracht)
  if (duur <= 0) throw new Planningsfout('tijdkosten van opdracht ' + opdrachtId + ' zijn niet positief')
  const eind = start + duur
  try {
    toetsGereserveerdePeriode(
      toestand.reserveringen,
      opdracht,
      start,
      eind,
      toestand.huidigeTijd,
      'opdracht ' + opdrachtId,
    )
  } catch (fout) {
    if (fout instanceof Validatiefout) throw new Planningsfout(fout.onderdeel)
    throw fout
  }
  const bezet = bezettingVrij(toestand, opdracht.specialistIds, start, eind, opdracht)
  if (bezet) throw new Planningsfout(bezet)
  if (!opdrachtEindigtOpTijdVoorAfhankelijkWerk(toestand, opdrachtId, eind, [])) {
    const afhankelijk = toestand.planning.find(gepland => {
      const andere = toestand.opdrachten.find(item => item.id === gepland.opdrachtId)
      return Boolean(andere?.afhankelijkVan.includes(opdrachtId) && eind > gepland.start)
    })
    throw new Planningsfout(
      'opdracht ' + (afhankelijk?.opdrachtId ?? opdrachtId) + ' begint voor afhankelijkheid ' + opdrachtId,
    )
  }
  const volgende = kopieerToestand(toestand)
  volgende.planning = [
    ...volgende.planning,
    {
      opdrachtId,
      start,
      eind,
      specialistIds: [...opdracht.specialistIds],
      boekingsmoment: toestand.huidigeTijd,
    },
  ].sort((a, b) => a.start - b.start || vergelijkTekst(a.opdrachtId, b.opdrachtId))
  return {
    spelregelVersie: volgende.spelregelVersie,
    bewerking: 'planWerkIn',
    gegevens: [
      'opdracht ' + opdrachtId,
      'start ' + String(start),
      'eind ' + String(eind),
      'tijdkosten ' + String(duur),
    ],
    toestand: volgende,
  }
}

function eisPlanningKlaarVoorUitvoeren(toestand: PlannerToestand): void {
  for (const gepland of toestand.planning) {
    const opdracht = zoekOpdracht(toestand.opdrachten, gepland.opdrachtId)
    for (const afhankelijk of opdracht.afhankelijkVan) {
      const eerder = toestand.planning.find(item => item.opdrachtId === afhankelijk)
      if (!eerder) {
        throw new Planningsfout(
          'afhankelijkheid ' + afhankelijk + ' van opdracht ' + gepland.opdrachtId + ' is niet klaar',
        )
      }
      if (eerder.eind > gepland.start) {
        throw new Planningsfout(
          'opdracht ' + gepland.opdrachtId + ' begint voor afhankelijkheid ' + afhankelijk,
        )
      }
    }
  }
}

export function voerPlanningUit(waarde: unknown): ToestandUitkomst {
  const toestand = eisToestand(waarde)
  eisNietGestopt(toestand)
  eisPlanningKlaarVoorUitvoeren(toestand)
  const volgende = kopieerToestand(toestand)
  let laatsteEind = toestand.huidigeTijd
  for (const gepland of toestand.planning) {
    if (gepland.eind > laatsteEind) laatsteEind = gepland.eind
  }
  volgende.huidigeTijd = laatsteEind
  return {
    spelregelVersie: volgende.spelregelVersie,
    bewerking: 'voerPlanningUit',
    gegevens: [
      'planning uitgevoerd',
      'huidigeTijd ' + String(volgende.huidigeTijd),
      'opdrachten ' + String(volgende.planning.length),
    ],
    toestand: volgende,
  }
}

export function bevestigActie(
  waarde: unknown,
  soortWaarde: unknown,
  specialistIdsWaarde: unknown,
): ToestandUitkomst {
  const toestand = eisToestand(waarde)
  eisNietGestopt(toestand)
  const soort = eisTekst(soortWaarde, 'actieSoort')
  const specialistIds = eisTekstLijst(specialistIdsWaarde, 'specialistIds')
  const actie = toestand.acties.find(item => item.soort === soort)
  if (!actie) throw new Validatiefout('onbekende actie ' + soort)
  if (specialistIds.length !== actie.bezetting) {
    throw new Validatiefout('bezetting actie ' + soort)
  }
  uniekeIds(specialistIds, 'specialistIds actie ' + soort)
  for (const specialistId of specialistIds) zoekSpecialist(toestand.specialisten, specialistId)
  const start = toestand.huidigeTijd
  const eind = start + actie.tijdkosten
  if (actie.tijdkosten > 0) {
    const bezet = bezettingVrij(toestand, specialistIds, start, eind, null)
    if (bezet) throw new Planningsfout(bezet)
  }
  const volgende = kopieerToestand(toestand)
  volgende.huidigeTijd = eind
  volgende.bevestigdeActies = [
    ...volgende.bevestigdeActies,
    {
      soort,
      start,
      eind,
      specialistIds: [...specialistIds].sort(vergelijkTekst),
    },
  ]
  return {
    spelregelVersie: volgende.spelregelVersie,
    bewerking: 'bevestigActie',
    gegevens: [
      'actie ' + soort,
      'tijdkosten ' + String(actie.tijdkosten),
      'bezetting ' + specialistIds.slice().sort(vergelijkTekst).join(','),
    ],
    toestand: volgende,
  }
}

export function werkKostenEnAfsprakenBij(
  waarde: unknown,
  kostenWaarde: unknown,
  afsprakenWaarde: unknown,
): ToestandUitkomst {
  const toestand = eisToestand(waarde)
  eisNietGestopt(toestand)
  const kosten = eisGeheel(kostenWaarde, 'kosten')
  const afspraken = eisLijst(afsprakenWaarde, 'afspraken')
    .map((item, index) => leesAfspraak(item, 'afspraken[' + index + ']'))
  uniekeIds(afspraken.map(item => item.id), 'afspraken')
  const volgende = kopieerToestand(toestand)
  volgende.kosten = kosten
  volgende.afspraken = afspraken.map(kopieerAfspraak)
  return {
    spelregelVersie: volgende.spelregelVersie,
    bewerking: 'werkKostenEnAfsprakenBij',
    gegevens: ['kosten ' + String(kosten), 'afspraken ' + afspraken.map(item => item.id).sort(vergelijkTekst).join(',')],
    toestand: volgende,
  }
}

export function werkRouteBij(
  waarde: unknown,
  routeIdWaarde: unknown,
  zelfstandigWaarde: unknown,
): ToestandUitkomst {
  const toestand = eisToestand(waarde)
  eisNietGestopt(toestand)
  const routeId = eisTekst(routeIdWaarde, 'routeId')
  const zelfstandig = eisBoolean(zelfstandigWaarde, 'zelfstandigeVolledigeDienstcyclus')
  if (!toestand.routes.some(item => item.id === routeId)) {
    throw new Validatiefout('onbekende route ' + routeId)
  }
  const volgende = kopieerToestand(toestand)
  volgende.routes = volgende.routes.map(route =>
    route.id === routeId ? { ...route, zelfstandigeVolledigeDienstcyclus: zelfstandig } : route,
  )
  return {
    spelregelVersie: volgende.spelregelVersie,
    bewerking: 'werkRouteBij',
    gegevens: ['route ' + routeId, 'zelfstandigeVolledigeDienstcyclus ' + String(zelfstandig)],
    toestand: volgende,
  }
}

export function bewaarHerstartpunt(
  waarde: unknown,
  missieWaarde: unknown,
  afgerondWaarde: unknown,
): HerstartUitkomst {
  const toestand = eisToestand(waarde)
  const missie = eisGeheel(missieWaarde, 'missie')
  const afgerond = eisBoolean(afgerondWaarde, 'afgerond')
  if (!afgerond) {
    return {
      spelregelVersie: toestand.spelregelVersie,
      bewerking: 'bewaarHerstartpunt',
      gegevens: ['missie ' + String(missie) + ' is niet afgerond', 'geen herstartpunt bewaard'],
      toestand: kopieerToestand(toestand),
      bewaard: false,
      missie,
    }
  }
  const volgende = kopieerToestand(toestand)
  volgende.herstartpunten = [
    ...volgende.herstartpunten,
    {
      missie,
      huidigeTijd: toestand.huidigeTijd,
      planning: kopieerLijst(toestand.planning, kopieerPlanning),
      bevestigdeActies: kopieerLijst(toestand.bevestigdeActies, kopieerBevestigdeActie),
      kosten: toestand.kosten,
      afspraken: kopieerLijst(toestand.afspraken, kopieerAfspraak),
      routes: kopieerLijst(toestand.routes, kopieerRoute),
      kritiekeTaken: kopieerLijst(toestand.kritiekeTaken, kopieerTaak),
      gestopt: toestand.gestopt,
    },
  ]
  return {
    spelregelVersie: volgende.spelregelVersie,
    bewerking: 'bewaarHerstartpunt',
    gegevens: [
      'missie ' + String(missie),
      'huidigeTijd ' + String(toestand.huidigeTijd),
      'kosten ' + String(toestand.kosten),
    ],
    toestand: volgende,
    bewaard: true,
    missie,
  }
}

export function keerTerugNaarHerstartpunt(waarde: unknown): ToestandUitkomst {
  const toestand = eisToestand(waarde)
  const laatste = toestand.herstartpunten[toestand.herstartpunten.length - 1]
  if (!laatste) throw new Planningsfout('geen herstartpunt beschikbaar')
  const volgende = kopieerToestand(toestand)
  volgende.huidigeTijd = laatste.huidigeTijd
  volgende.planning = kopieerLijst(laatste.planning, kopieerPlanning)
  volgende.bevestigdeActies = kopieerLijst(laatste.bevestigdeActies, kopieerBevestigdeActie)
  volgende.kosten = laatste.kosten
  volgende.afspraken = kopieerLijst(laatste.afspraken, kopieerAfspraak)
  volgende.routes = kopieerLijst(laatste.routes, kopieerRoute)
  volgende.kritiekeTaken = kopieerLijst(laatste.kritiekeTaken, kopieerTaak)
  volgende.gestopt = laatste.gestopt
  return {
    spelregelVersie: volgende.spelregelVersie,
    bewerking: 'keerTerugNaarHerstartpunt',
    gegevens: [
      'missie ' + String(laatste.missie),
      'huidigeTijd ' + String(laatste.huidigeTijd),
      'kosten ' + String(laatste.kosten),
    ],
    toestand: volgende,
  }
}

export function stopPlanning(waarde: unknown): ToestandUitkomst {
  const toestand = eisToestand(waarde)
  const volgende = kopieerToestand(toestand)
  volgende.gestopt = true
  return {
    spelregelVersie: volgende.spelregelVersie,
    bewerking: 'stopPlanning',
    gegevens: ['speler koos stoppen', 'huidigeTijd ' + String(volgende.huidigeTijd)],
    toestand: volgende,
  }
}

export function controleerLivegang(waarde: unknown): LivegangUitkomst {
  const toestand = eisToestand(waarde)
  const blokkerend = [...toestand.kritiekeTaken]
    .sort((a, b) => vergelijkTekst(a.id, b.id))
    .find(taak => taak.kritiek && !taak.opgevolgd && taak.terugvalrouteId === null)
  return {
    spelregelVersie: toestand.spelregelVersie,
    bewerking: 'controleerLivegang',
    gegevens: blokkerend
      ? ['niet-opgevolgde kritieke taak zonder terugvalroute ' + blokkerend.id]
      : ['geen blokkerende kritieke taak'],
    livegangGestopt: Boolean(blokkerend),
    taakId: blokkerend?.id ?? null,
  }
}

export function controleerEindtoestand(waarde: unknown): EindUitkomst {
  const toestand = eisToestand(waarde)
  const aanEindeHorizon = toestand.huidigeTijd >= toestand.planningshorizon.eind
  if (!aanEindeHorizon) {
    return {
      spelregelVersie: toestand.spelregelVersie,
      bewerking: 'controleerEindtoestand',
      gegevens: [
        'huidigeTijd ' + String(toestand.huidigeTijd),
        'horizonEind ' + String(toestand.planningshorizon.eind),
        'einde nog niet bereikt',
      ],
      aanEindeHorizon: false,
      verloren: false,
      reden: null,
    }
  }
  const geslaagd = toestand.routes.some(
    route => route.soort === 'definitief' && route.zelfstandigeVolledigeDienstcyclus,
  )
  return {
    spelregelVersie: toestand.spelregelVersie,
    bewerking: 'controleerEindtoestand',
    gegevens: [
      'huidigeTijd ' + String(toestand.huidigeTijd),
      'horizonEind ' + String(toestand.planningshorizon.eind),
      geslaagd
        ? 'definitieve route met zelfstandige volledige dienstcyclus'
        : 'geen definitieve route met zelfstandige volledige dienstcyclus',
    ],
    aanEindeHorizon: true,
    verloren: !geslaagd,
    reden: geslaagd ? null : 'geen definitieve route heeft zelfstandig een volledige dienstcyclus doorstaan',
  }
}
