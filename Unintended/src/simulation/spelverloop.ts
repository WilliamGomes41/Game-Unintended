/**
 * Spelverloop voor missie 2 zonder scherm.
 * Koppelt de motor, de planner en het beslismodel.
 * Scenariodata komt als argument binnen. Deze module importeert src/scenarios niet.
 *
 * Klokregel: inplannen laat de klok ongewijzigd. Alleen voerPlanningUit zet de klok vooruit.
 * Ontbrekende bronwaarden blijven open. Een ontbrekende factorscore telt niet als nul of als neutraal.
 */

import { bepaalAlleActorBeslissingen } from '../actors/instemming'
import { bepaalGezamenlijkeBeslissing } from '../agreements/instemming'
import {
  FACTOREN,
  type ActorBeslissing,
  type Factor,
  type GezamenlijkeBeslissing,
} from '../domain/instemming'
import {
  berekenUitkomstcellen,
  voerProefUit,
  type ExtraActie,
  type Missie2Scenario,
  type Proef,
  type ProefInvoer,
  type Uitkomstcel,
} from './missie2'
import {
  Planningsfout,
  berekenVooruitblik,
  kopieerToestand,
  maakPlannerToestand,
  planWerkIn,
  voerPlanningUit as voerPlannerPlanningUit,
  type PlannerInvoer,
  type PlannerToestand,
  type VooruitblikUitkomst,
} from './planner'

export const ONTBREKEND = 'ontbreekt' as const

export const OPEN_PUNT_VOORUITBLIK_AFHANKELIJKHEID_ELDERS =
  'De vooruitblik kan een route haalbaar noemen terwijl elders in de planning een afhankelijkheid ontbreekt en het uitvoeren daardoor stopt. Dit is alleen in de planner te herstellen.'

export const OPEN_PUNT_TRAGE_PLANNER =
  'De planner is traag bij veel opdrachten. Deze opdracht wijzigt de planner niet.'

export const OPEN_PUNT_AFSPRAKEN_EN_TOEZICHT =
  'overigeVastgesteldeAfspraken en gezamenlijkToezicht hebben geen effect op de beslissing. Deze opdracht wijzigt het beslismodel niet.'

export const OPEN_PUNT_GEDRAGSREGELS_MISSIE2 =
  'De gedragsregels voor aparte waarneming om 17.05, controle om 17.15, handmatige herverdeling, structurele oplossing en bevestiging door de ontvangende partij staan alleen als scenariodata. De uitvoering in het speelbare verloop vraagt een aparte opdracht. De motor kent één rooster voor teamwissel en geen bevestiging of herverdeling.'

export type Ontbrekend = {
  readonly status: typeof ONTBREKEND
  readonly vraag: string
}

export type OpenPunt = {
  readonly id: string
  readonly tekst: string
}

export type SpelverloopInvoer = {
  missie2Scenario: Missie2Scenario
  planner: PlannerInvoer | PlannerToestand
}

export type SpelverloopToestand = {
  missie2Scenario: Missie2Scenario
  planner: PlannerToestand
  proeven: Proef[]
}

export type GeweigerdeBeoordeling = {
  soort: 'geweigerd'
  reden: string
  ontbrekendeWaarden: string[]
}

export type GeslaagdeBeoordeling = {
  soort: 'beoordeeld'
  individueleBeslissingen: ActorBeslissing[]
  gezamenlijkeBeslissing: GezamenlijkeBeslissing
}

export type BeoordelingUitslag = GeweigerdeBeoordeling | GeslaagdeBeoordeling

export type SchermUitkomst =
  | { soort: 'berekend'; inhoud: string }
  | { soort: 'open'; vraag: string }

export type DoorgespeeldeCel = {
  wereldId: string
  gesprekId: string
  actie: ExtraActie
  uit: string[]
  in: string[]
  scherm: SchermUitkomst
}

export type Ac7RijBron = {
  id: string
  dienstwissel: boolean
  nieuwTeam: boolean
  vertraging: boolean
  taakKomtBij: string
}

export type Ac7Uitslag =
  | {
    soort: 'open'
    rijen: Ac7RijBron[]
    ontbrekendeWaarden: string[]
  }
  | {
    soort: 'berekend'
    rijen: Array<Ac7RijBron & { berekendTaakKomtBij: string; berekendTeam: string }>
  }

export type Missie2Doorloop = {
  cellen: DoorgespeeldeCel[]
  ac7: Ac7Uitslag
  openVelden: string[]
}

export type VooruitblikVergelijking = {
  vooruitblik: VooruitblikUitkomst
  gekozenRouteHaalbaar: boolean
  uitvoerenGeslaagd: boolean
  uitvoerenFout: string | null
  verschil: boolean
  openPunt: string | null
}

export type MotorAanvulling = {
  schermVerversen?: number
  dienstwissel?: number
  taakWaarneming?: number
  bestemming?: Missie2Scenario['bestemming']
  roosters?: Missie2Scenario['roosters']
  taakBlijftBijVorigTeam?: boolean
}

const FACTOR_VAN_SCENARIO: Record<string, Factor> = {
  'kwaliteit en continuïteit van zorg': 'kwaliteitEnContinuiteit',
  werkbelasting: 'werkbelasting',
  'professionele autonomie': 'professioneleAutonomie',
  'verdeling van lasten en baten': 'verdelingLastenBaten',
  'vertrouwen op basis van eerdere ervaringen': 'vertrouwen',
}

export function isOntbrekend(waarde: unknown): waarde is Ontbrekend {
  return typeof waarde === 'object'
    && waarde !== null
    && (waarde as Ontbrekend).status === ONTBREKEND
    && typeof (waarde as Ontbrekend).vraag === 'string'
}

export function openPunten(): OpenPunt[] {
  return [
    { id: 'vooruitblik-afhankelijkheid-elders', tekst: OPEN_PUNT_VOORUITBLIK_AFHANKELIJKHEID_ELDERS },
    { id: 'trage-planner', tekst: OPEN_PUNT_TRAGE_PLANNER },
    { id: 'afspraken-en-toezicht', tekst: OPEN_PUNT_AFSPRAKEN_EN_TOEZICHT },
    { id: 'gedragsregels-missie2', tekst: OPEN_PUNT_GEDRAGSREGELS_MISSIE2 },
  ]
}

function isObject(waarde: unknown): waarde is Record<string, unknown> {
  return typeof waarde === 'object' && waarde !== null && !Array.isArray(waarde)
}

function kopieerMissie2Scenario(scenario: Missie2Scenario): Missie2Scenario {
  return {
    versie: scenario.versie,
    tijdstippen: { ...scenario.tijdstippen },
    gesprekken: scenario.gesprekken.map(item => ({ ...item })),
    acties: [...scenario.acties],
    inhoud: { ...scenario.inhoud },
    bestemming: { ...scenario.bestemming },
    roosters: scenario.roosters.map(item => ({ ...item })),
    werelden: scenario.werelden.map(wereld => ({
      id: wereld.id,
      mechanismen: { ...wereld.mechanismen },
    })),
  }
}

function kopieerProefLijst(proeven: readonly Proef[]): Proef[] {
  return proeven.map(proef => ({
    ...proef,
    beginstand: {
      ...proef.beginstand,
      mechanismen: { ...proef.beginstand.mechanismen },
    },
    omstandigheden: { ...proef.omstandigheden },
    gebeurtenissen: proef.gebeurtenissen.map(item => ({ ...item })),
    uitkomst: {
      ...proef.uitkomst,
      uit: proef.uitkomst.uit.map(item => ({ ...item })),
      in: proef.uitkomst.in.map(item => ({ ...item })),
    },
  }))
}

function kopieerSpelverloop(toestand: SpelverloopToestand): SpelverloopToestand {
  return {
    missie2Scenario: kopieerMissie2Scenario(toestand.missie2Scenario),
    planner: kopieerToestand(toestand.planner),
    proeven: kopieerProefLijst(toestand.proeven),
  }
}

function alsPlannerToestand(waarde: PlannerInvoer | PlannerToestand): PlannerToestand {
  if ('gestopt' in waarde && 'herstartpunten' in waarde && 'bevestigdeActies' in waarde) {
    return kopieerToestand(waarde)
  }
  return maakPlannerToestand(waarde)
}

export function maakSpelverloop(invoer: SpelverloopInvoer): SpelverloopToestand {
  return {
    missie2Scenario: kopieerMissie2Scenario(invoer.missie2Scenario),
    planner: alsPlannerToestand(invoer.planner),
    proeven: [],
  }
}

export function kiesProef(
  toestand: SpelverloopToestand,
  invoer: ProefInvoer,
): { toestand: SpelverloopToestand; proef: Proef } {
  const volgende = kopieerSpelverloop(toestand)
  const proef = voerProefUit(volgende.missie2Scenario, invoer)
  volgende.proeven = [...volgende.proeven, proef]
  return { toestand: volgende, proef }
}

export function planWerk(
  toestand: SpelverloopToestand,
  opdrachtId: string,
  start: number,
): SpelverloopToestand {
  const volgende = kopieerSpelverloop(toestand)
  const gepland = planWerkIn(volgende.planner, opdrachtId, start)
  volgende.planner = gepland.toestand
  return volgende
}

export function voerPlanningUit(toestand: SpelverloopToestand): SpelverloopToestand {
  const volgende = kopieerSpelverloop(toestand)
  const uitgevoerd = voerPlannerPlanningUit(volgende.planner)
  volgende.planner = uitgevoerd.toestand
  return volgende
}

export function bekijkVooruitblik(toestand: SpelverloopToestand): VooruitblikUitkomst {
  return berekenVooruitblik(toestand.planner)
}

function ontbrekendeAfhankelijkhedenInPlanning(planner: PlannerToestand): string[] {
  const ontbrekend: string[] = []
  for (const gepland of planner.planning) {
    const opdracht = planner.opdrachten.find(item => item.id === gepland.opdrachtId)
    if (!opdracht) continue
    for (const afhankelijk of opdracht.afhankelijkVan) {
      const eerder = planner.planning.find(item => item.opdrachtId === afhankelijk)
      if (!eerder) ontbrekend.push(afhankelijk + ' van ' + gepland.opdrachtId)
    }
  }
  return ontbrekend
}

export function vergelijkVooruitblikEnUitvoeren(
  toestand: SpelverloopToestand,
): VooruitblikVergelijking {
  const vooruitblik = bekijkVooruitblik(toestand)
  const gekozen = vooruitblik.routes.find(route => route.routeId === vooruitblik.gekozenRouteId)
  const gekozenRouteHaalbaar = Boolean(gekozen?.haalbaar)
  let uitvoerenGeslaagd = false
  let uitvoerenFout: string | null = null
  try {
    voerPlannerPlanningUit(toestand.planner)
    uitvoerenGeslaagd = true
  } catch (fout) {
    uitvoerenFout = fout instanceof Error ? fout.message : String(fout)
  }
  const ontbrekendElders = ontbrekendeAfhankelijkhedenInPlanning(toestand.planner)
  const verschil = gekozenRouteHaalbaar && !uitvoerenGeslaagd
  const openPunt = verschil && ontbrekendElders.length > 0
    ? OPEN_PUNT_VOORUITBLIK_AFHANKELIJKHEID_ELDERS
    : null
  return {
    vooruitblik,
    gekozenRouteHaalbaar,
    uitvoerenGeslaagd,
    uitvoerenFout,
    verschil,
    openPunt,
  }
}

function ontbrekendeFactorvelden(waarde: unknown, pad: string): string[] {
  if (isOntbrekend(waarde) || waarde === null || waarde === undefined) {
    return [pad]
  }
  if (!isObject(waarde)) return [pad]
  const ontbrekend: string[] = []
  for (const factor of FACTOREN) {
    const score = waarde[factor]
    if (isOntbrekend(score) || score === null || score === undefined || typeof score !== 'number') {
      ontbrekend.push(pad + '.' + factor)
    }
  }
  return ontbrekend
}

export function ontbrekendeFactorscores(ruweInvoer: unknown): string[] {
  if (!isObject(ruweInvoer) || !isObject(ruweInvoer.voorstel)) {
    return ['voorstel']
  }
  const beoordelingen = ruweInvoer.voorstel.beoordelingen
  if (!Array.isArray(beoordelingen)) return ['voorstel.beoordelingen']
  const ontbrekend: string[] = []
  beoordelingen.forEach((item, index) => {
    if (!isObject(item)) {
      ontbrekend.push('voorstel.beoordelingen[' + index + ']')
      return
    }
    ontbrekend.push(...ontbrekendeFactorvelden(
      item.factorscores,
      'voorstel.beoordelingen[' + index + '].factorscores',
    ))
  })
  if (Array.isArray(ruweInvoer.varianten)) {
    ruweInvoer.varianten.forEach((variant, variantIndex) => {
      if (!isObject(variant) || !isObject(variant.voorstel)) return
      const variantBeoordelingen = variant.voorstel.beoordelingen
      if (!Array.isArray(variantBeoordelingen)) return
      variantBeoordelingen.forEach((item, index) => {
        if (!isObject(item)) return
        ontbrekend.push(...ontbrekendeFactorvelden(
          item.factorscores,
          'varianten[' + variantIndex + '].voorstel.beoordelingen[' + index + '].factorscores',
        ))
      })
    })
  }
  return ontbrekend
}

export function beoordeelVoorstel(ruweInvoer: unknown): BeoordelingUitslag {
  const ontbrekend = ontbrekendeFactorscores(ruweInvoer)
  if (ontbrekend.length > 0) {
    return {
      soort: 'geweigerd',
      reden: 'Ontbrekende factorscore is niet neutraal en wordt niet ingevuld.',
      ontbrekendeWaarden: ontbrekend,
    }
  }
  const individueleBeslissingen = bepaalAlleActorBeslissingen(ruweInvoer)
  const gezamenlijkeBeslissing = bepaalGezamenlijkeBeslissing(ruweInvoer, individueleBeslissingen)
  return {
    soort: 'beoordeeld',
    individueleBeslissingen,
    gezamenlijkeBeslissing,
  }
}

export function voorlopigeGewichtenNaarModel(
  basis: readonly { factor: string; percentage: number }[],
): Record<Factor, number> {
  const gewichten = {
    kwaliteitEnContinuiteit: Number.NaN,
    werkbelasting: Number.NaN,
    professioneleAutonomie: Number.NaN,
    verdelingLastenBaten: Number.NaN,
    vertrouwen: Number.NaN,
  }
  for (const item of basis) {
    const factor = FACTOR_VAN_SCENARIO[item.factor]
    if (!factor) {
      throw new Error('Onbekende factor in voorlopige gewichten: ' + item.factor)
    }
    if (!Number.isInteger(item.percentage) || item.percentage < 0) {
      throw new Error('Ongeldig voorlopig gewicht voor ' + item.factor)
    }
    gewichten[factor] = item.percentage * 100
  }
  const som = FACTOREN.reduce((totaal, factor) => totaal + gewichten[factor], 0)
  if (som !== 10000) {
    throw new Error('Voorlopige gewichten sommeren niet tot 100 procent')
  }
  return gewichten
}

function minutenVan(waarde: unknown): number | null {
  if (typeof waarde === 'number' && Number.isFinite(waarde)) return waarde
  if (isObject(waarde) && typeof waarde.minutenNaMiddernacht === 'number') {
    return waarde.minutenNaMiddernacht
  }
  return null
}

function tekstOfOpen(waarde: unknown): string | null {
  return typeof waarde === 'string' && waarde.trim().length > 0 ? waarde : null
}

function leesAc7Rijen(bron: Record<string, unknown>): Ac7RijBron[] {
  const ac7 = isObject(bron.ac7) ? bron.ac7 : null
  const rijen = ac7 && Array.isArray(ac7.rijen) ? ac7.rijen : []
  return rijen.map((rij, index) => {
    if (!isObject(rij)) throw new Error('Ongeldige AC7-rij ' + index)
    if (typeof rij.id !== 'string') throw new Error('AC7-rij mist id')
    if (typeof rij.dienstwissel !== 'boolean') throw new Error('AC7-rij mist dienstwissel')
    if (typeof rij.nieuwTeam !== 'boolean') throw new Error('AC7-rij mist nieuwTeam')
    if (typeof rij.vertraging !== 'boolean') throw new Error('AC7-rij mist vertraging')
    if (typeof rij.taakKomtBij !== 'string') throw new Error('AC7-rij mist taakKomtBij')
    return {
      id: rij.id,
      dienstwissel: rij.dienstwissel,
      nieuwTeam: rij.nieuwTeam,
      vertraging: rij.vertraging,
      taakKomtBij: rij.taakKomtBij,
    }
  })
}

function openVeldenVanBron(bron: Record<string, unknown>): string[] {
  const open: string[] = []
  const tijden = isObject(bron.tijdstippen) ? bron.tijdstippen : {}
  if (isOntbrekend(tijden.schermVerversen) || minutenVan(tijden.schermVerversen) === null) {
    open.push('schermVerversen')
  }
  if (isOntbrekend(tijden.dienstwissel) || minutenVan(tijden.dienstwissel) === null) {
    open.push('dienstwissel')
  }
  if (isOntbrekend(tijden.taakWaarneming) || minutenVan(tijden.taakWaarneming) === null) {
    open.push('taakWaarneming')
  }
  const bestemming = isObject(bron.bestemming) ? bron.bestemming : {}
  if (isOntbrekend(bestemming.verzender) || tekstOfOpen(bestemming.verzender) === null) {
    open.push('dossiersystemen')
  }
  const roosters = bron.roosters
  if (Array.isArray(roosters)) {
    const eerste = roosters[0]
    if (
      !isObject(eerste)
      || tekstOfOpen(eerste.teamVoorWissel) === null
      || tekstOfOpen(eerste.teamNaWissel) === null
    ) {
      open.push('teamnamen')
    }
  } else if (isObject(roosters)) {
    if (
      isOntbrekend(roosters.teamVoorWissel)
      || tekstOfOpen(roosters.teamVoorWissel) === null
      || isOntbrekend(roosters.teamNaWissel)
      || tekstOfOpen(roosters.teamNaWissel) === null
    ) {
      open.push('teamnamen')
    }
  } else {
    open.push('teamnamen')
  }
  const tijdenAc7 = isObject(bron.tijdstippen) ? bron.tijdstippen : {}
  const ac7Bron = isObject(bron.ac7) ? bron.ac7 : {}
  if (
    minutenVan(tijdenAc7.nieuweWijzigingBinnengekomen) === null
    && minutenVan(ac7Bron.aankomstDirect) === null
    && minutenVan(ac7Bron.nieuweWijzigingBinnengekomen) === null
  ) {
    open.push('nieuweWijzigingBinnengekomen')
  }
  const overdracht = isObject(bron.overdracht) ? bron.overdracht : null
  const fouttoestand = overdracht && isObject(overdracht.fout) ? overdracht.fout : null
  if (!fouttoestand || typeof fouttoestand.taakBlijftBijVorigTeam !== 'boolean') {
    if (!open.includes('taakBlijftBijVorigTeam')) open.push('taakBlijftBijVorigTeam')
  }
  const gewichten = isObject(bron.gewichten) ? bron.gewichten : {}
  if (isOntbrekend(gewichten.factorscoresPerActor) || gewichten.factorscoresPerActor === undefined) {
    open.push('factorscoresPerActor')
  }
  if (
    isOntbrekend(gewichten.persoonlijkeGewichtenPerActor)
    || gewichten.persoonlijkeGewichtenPerActor === undefined
  ) {
    open.push('persoonlijkeGewichtenPerActor')
  }
  if (Array.isArray(bron.werelden)) {
    for (const wereld of bron.werelden) {
      if (!isObject(wereld) || !isObject(wereld.mechanismen)) continue
      if (isOntbrekend(wereld.mechanismen.taakBlijftBijVorigTeam)) {
        open.push('taakBlijftBijVorigTeam')
        break
      }
    }
  }
  return open
}

function schermHangtAfVanVerversen(
  motorScenario: Missie2Scenario,
  wereldId: string,
  gesprekId: string,
  actie: ExtraActie,
): boolean {
  if (actie !== 'verversen') return false
  const wereld = motorScenario.werelden.find(item => item.id === wereldId)
  if (!wereld?.mechanismen.oudBerichtOverschrijft) return false
  const gesprek = motorScenario.gesprekken.find(item => item.id === gesprekId)
  if (!gesprek) return false
  const wijziging = gesprek.tijdstip + motorScenario.tijdstippen.wijzigingNaGesprek
  return wijziging > motorScenario.tijdstippen.eersteVerzending
}

function eisMotorScenario(
  bron: Record<string, unknown>,
  aanvulling: MotorAanvulling,
): Missie2Scenario {
  const tijden = isObject(bron.tijdstippen) ? bron.tijdstippen : {}
  const eersteVerzending = minutenVan(tijden.eersteVerzending)
  const opnieuwVersturen = minutenVan(tijden.opnieuwVersturen)
  const waarneming = minutenVan(tijden.waarneming)
  const aankomstDirect = minutenVan(tijden.aankomstDirect)
  const aankomstVertraagd = minutenVan(tijden.aankomstVertraagd)
  const wijzigingNaGesprek = typeof tijden.wijzigingNaGesprekMinuten === 'number'
    ? tijden.wijzigingNaGesprekMinuten
    : typeof tijden.wijzigingNaGesprek === 'number'
      ? tijden.wijzigingNaGesprek
      : null
  if (
    eersteVerzending === null
    || opnieuwVersturen === null
    || waarneming === null
    || aankomstDirect === null
    || aankomstVertraagd === null
    || wijzigingNaGesprek === null
  ) {
    throw new Error('Onvolledige bekende tijden voor de uitkomstcellen')
  }

  const schermVerversen = minutenVan(tijden.schermVerversen) ?? aanvulling.schermVerversen
  const dienstwissel = minutenVan(tijden.dienstwissel) ?? aanvulling.dienstwissel
  const taakWaarneming = minutenVan(tijden.taakWaarneming) ?? aanvulling.taakWaarneming
  if (schermVerversen === undefined || dienstwissel === undefined || taakWaarneming === undefined) {
    throw new Error('Motor heeft tijden nodig die in de bron ontbreken; geef ze expliciet als aanvulling, niet als bronwaarde')
  }

  const bestemmingBron = isObject(bron.bestemming) ? bron.bestemming : {}
  const bestemming = aanvulling.bestemming ?? (
    tekstOfOpen(bestemmingBron.verzender)
    && tekstOfOpen(bestemmingBron.ontvanger)
    && tekstOfOpen(bestemmingBron.scherm)
      ? {
        verzender: String(bestemmingBron.verzender),
        ontvanger: String(bestemmingBron.ontvanger),
        scherm: String(bestemmingBron.scherm),
      }
      : null
  )
  if (!bestemming) {
    throw new Error('Namen van dossiersystemen ontbreken; geef ze expliciet als aanvulling, niet als bronwaarde')
  }

  let roosters = aanvulling.roosters
  if (!roosters) {
    roosters = leesRoostersUitBron(bron.roosters) ?? undefined
  }
  if (!roosters || roosters.length === 0) {
    throw new Error('Teamnamen ontbreken; geef roosters expliciet als aanvulling, niet als bronwaarde')
  }

  if (!Array.isArray(bron.gesprekken) || !Array.isArray(bron.werelden) || !Array.isArray(bron.acties)) {
    throw new Error('Scenario mist gesprekken, werelden of acties')
  }
  if (!isObject(bron.inhoud) || typeof bron.versie !== 'string') {
    throw new Error('Scenario mist versie of inhoud')
  }

  return {
    versie: bron.versie,
    tijdstippen: {
      eersteVerzending,
      wijzigingNaGesprek,
      opnieuwVersturen,
      schermVerversen,
      waarneming,
      aankomstDirect,
      aankomstVertraagd,
      dienstwissel,
      taakWaarneming,
    },
    gesprekken: bron.gesprekken.map((gesprek, index) => {
      if (!isObject(gesprek) || typeof gesprek.id !== 'string') {
        throw new Error('Ongeldig gesprek ' + index)
      }
      const tijdstip = minutenVan(gesprek.tijdstip)
      if (tijdstip === null) throw new Error('Gesprek mist tijdstip')
      return { id: gesprek.id, tijdstip }
    }),
    acties: bron.acties.map(actie => {
      if (actie !== 'geen' && actie !== 'opnieuw' && actie !== 'verversen') {
        throw new Error('Ongeldige extra actie')
      }
      return actie
    }),
    inhoud: {
      voorWijziging: String(bron.inhoud.voorWijziging),
      naWijziging: String(bron.inhoud.naWijziging),
    },
    bestemming,
    roosters: roosters.map(item => ({ ...item })),
    werelden: bron.werelden.map((wereld, index) => {
      if (!isObject(wereld) || typeof wereld.id !== 'string' || !isObject(wereld.mechanismen)) {
        throw new Error('Ongeldige wereld ' + index)
      }
      const mechanismen = wereld.mechanismen
      const taakBlijft = typeof mechanismen.taakBlijftBijVorigTeam === 'boolean'
        ? mechanismen.taakBlijftBijVorigTeam
        : aanvulling.taakBlijftBijVorigTeam
      if (typeof taakBlijft !== 'boolean') {
        throw new Error('taakBlijftBijVorigTeam ontbreekt; geef die expliciet als aanvulling, niet als bronwaarde')
      }
      if (
        typeof mechanismen.correctieVertrektNiet !== 'boolean'
        || typeof mechanismen.oudBerichtOverschrijft !== 'boolean'
        || typeof mechanismen.correctieVertraagd !== 'boolean'
      ) {
        throw new Error('Wereld mist bekende mechanismen')
      }
      return {
        id: wereld.id,
        mechanismen: {
          correctieVertrektNiet: mechanismen.correctieVertrektNiet,
          oudBerichtOverschrijft: mechanismen.oudBerichtOverschrijft,
          taakBlijftBijVorigTeam: taakBlijft,
          correctieVertraagd: mechanismen.correctieVertraagd,
        },
      }
    }),
  }
}

function alsBronObject(bron: unknown): Record<string, unknown> {
  if (!isObject(bron)) throw new Error('Scenariodata ontbreekt')
  return bron
}

function isEindigGetal(waarde: unknown): waarde is number {
  return typeof waarde === 'number' && Number.isFinite(waarde)
}

function isCompleetMotorScenario(bron: Record<string, unknown>): bron is Record<string, unknown> & Missie2Scenario {
  const tijden = bron.tijdstippen
  if (!isObject(tijden)) return false
  const tijdvelden = [
    'eersteVerzending',
    'wijzigingNaGesprek',
    'opnieuwVersturen',
    'schermVerversen',
    'waarneming',
    'aankomstDirect',
    'aankomstVertraagd',
    'dienstwissel',
    'taakWaarneming',
  ] as const
  if (!tijdvelden.every(veld => isEindigGetal(tijden[veld]))) return false
  if (typeof bron.versie !== 'string') return false
  if (!isObject(bron.inhoud)) return false
  if (typeof bron.inhoud.voorWijziging !== 'string' || typeof bron.inhoud.naWijziging !== 'string') {
    return false
  }
  if (!isObject(bron.bestemming)) return false
  if (
    typeof bron.bestemming.verzender !== 'string'
    || typeof bron.bestemming.ontvanger !== 'string'
    || typeof bron.bestemming.scherm !== 'string'
  ) {
    return false
  }
  if (!Array.isArray(bron.gesprekken) || bron.gesprekken.length === 0) return false
  if (!bron.gesprekken.every(gesprek =>
    isObject(gesprek) && typeof gesprek.id === 'string' && isEindigGetal(gesprek.tijdstip),
  )) {
    return false
  }
  if (!Array.isArray(bron.acties) || bron.acties.length === 0) return false
  if (!bron.acties.every(actie => actie === 'geen' || actie === 'opnieuw' || actie === 'verversen')) {
    return false
  }
  if (!Array.isArray(bron.roosters) || bron.roosters.length === 0) return false
  if (!bron.roosters.every(rooster =>
    isObject(rooster)
    && typeof rooster.id === 'string'
    && typeof rooster.teamVoorWissel === 'string'
    && typeof rooster.teamNaWissel === 'string',
  )) {
    return false
  }
  if (!Array.isArray(bron.werelden) || bron.werelden.length === 0) return false
  return bron.werelden.every(wereld => {
    if (!isObject(wereld) || typeof wereld.id !== 'string' || !isObject(wereld.mechanismen)) {
      return false
    }
    const mechanismen = wereld.mechanismen
    return typeof mechanismen.correctieVertrektNiet === 'boolean'
      && typeof mechanismen.oudBerichtOverschrijft === 'boolean'
      && typeof mechanismen.taakBlijftBijVorigTeam === 'boolean'
      && typeof mechanismen.correctieVertraagd === 'boolean'
  })
}

function leesRoostersUitBron(waarde: unknown): Missie2Scenario['roosters'] | null {
  if (Array.isArray(waarde) && waarde.length > 0) {
    const roosters: Missie2Scenario['roosters'] = []
    for (const item of waarde) {
      if (
        !isObject(item)
        || typeof item.id !== 'string'
        || tekstOfOpen(item.teamVoorWissel) === null
        || tekstOfOpen(item.teamNaWissel) === null
      ) {
        return null
      }
      roosters.push({
        id: item.id,
        teamVoorWissel: String(item.teamVoorWissel),
        teamNaWissel: String(item.teamNaWissel),
      })
    }
    return roosters
  }
  if (
    isObject(waarde)
    && tekstOfOpen(waarde.teamVoorWissel)
    && tekstOfOpen(waarde.teamNaWissel)
  ) {
    return [{
      id: typeof waarde.id === 'string' && waarde.id.trim().length > 0 ? waarde.id : 'wijkteams',
      teamVoorWissel: String(waarde.teamVoorWissel),
      teamNaWissel: String(waarde.teamNaWissel),
    }]
  }
  return null
}

function leesFouttoestand(bron: Record<string, unknown>): boolean | null {
  const overdracht = isObject(bron.overdracht) ? bron.overdracht : null
  if (!overdracht || !isObject(overdracht.fout)) return null
  return typeof overdracht.fout.taakBlijftBijVorigTeam === 'boolean'
    ? overdracht.fout.taakBlijftBijVorigTeam
    : null
}

function avondAankomstDirect(bron: Record<string, unknown>): number | null {
  const tijden = isObject(bron.tijdstippen) ? bron.tijdstippen : {}
  const ac7 = isObject(bron.ac7) ? bron.ac7 : {}
  return minutenVan(tijden.nieuweWijzigingBinnengekomen)
    ?? minutenVan(ac7.aankomstDirect)
    ?? minutenVan(ac7.nieuweWijzigingBinnengekomen)
}

function avondDienstwissel(bron: Record<string, unknown>, motorScenario: Missie2Scenario): number | null {
  const tijden = isObject(bron.tijdstippen) ? bron.tijdstippen : {}
  const ac7 = isObject(bron.ac7) ? bron.ac7 : {}
  return minutenVan(tijden.dienstwissel)
    ?? minutenVan(ac7.dienstwissel)
    ?? (Number.isFinite(motorScenario.tijdstippen.dienstwissel)
      ? motorScenario.tijdstippen.dienstwissel
      : null)
}

function avondTaakWaarneming(bron: Record<string, unknown>, motorScenario: Missie2Scenario): number | null {
  const tijden = isObject(bron.tijdstippen) ? bron.tijdstippen : {}
  const ac7 = isObject(bron.ac7) ? bron.ac7 : {}
  return minutenVan(tijden.taakWaarneming)
    ?? minutenVan(ac7.taakWaarneming)
    ?? (Number.isFinite(motorScenario.tijdstippen.taakWaarneming)
      ? motorScenario.tijdstippen.taakWaarneming
      : null)
}

function lateGesprekId(motorScenario: Missie2Scenario): string {
  const eersteVerzending = motorScenario.tijdstippen.eersteVerzending
  const late = motorScenario.gesprekken.find(
    gesprek => gesprek.tijdstip + motorScenario.tijdstippen.wijzigingNaGesprek > eersteVerzending,
  )
  if (!late) throw new Error('Avondberekening mist een late wijziging na de eerste verzending')
  return late.id
}

/**
 * Aparte avondberekening voor AC7. De middagtijdlijn blijft ongewijzigd.
 * Vertraagde aankomst heeft geen eigen kloktijd: zij valt op of na de dienstwissel.
 * Geen dienstwissel gebruikt geen nieuw kloktijdstip; de wissel valt dan buiten de waarneming.
 */
function berekenAc7Rij(
  bron: Record<string, unknown>,
  motorScenario: Missie2Scenario,
  rij: Ac7RijBron,
  taakBlijftBijVorigTeam: boolean,
  roosterId: string,
  tijdstip: number,
): { berekendTaakKomtBij: string; berekendTeam: string } {
  const dienstwissel = avondDienstwissel(bron, motorScenario)
  const taakWaarneming = avondTaakWaarneming(bron, motorScenario)
  const aankomstDirect = avondAankomstDirect(bron)
  if (dienstwissel === null || taakWaarneming === null || aankomstDirect === null) {
    throw new Error('AC7-avondtijden ontbreken')
  }
  const basisRooster = motorScenario.roosters.find(item => item.id === roosterId)
    ?? motorScenario.roosters[0]
  if (!basisRooster) throw new Error('AC7 mist een rooster')
  const teamVoorWissel = basisRooster.teamVoorWissel
  const teamNaWissel = rij.nieuwTeam ? basisRooster.teamNaWissel : basisRooster.teamVoorWissel
  const avondRoosterId = basisRooster.id
  const avondScenario: Missie2Scenario = {
    ...motorScenario,
    tijdstippen: {
      ...motorScenario.tijdstippen,
      dienstwissel: rij.dienstwissel ? dienstwissel : Number.MAX_SAFE_INTEGER,
      taakWaarneming,
      aankomstDirect,
      aankomstVertraagd: dienstwissel,
    },
    roosters: [{
      id: avondRoosterId,
      teamVoorWissel,
      teamNaWissel,
    }],
    werelden: [{
      id: 'ac7-avond',
      mechanismen: {
        correctieVertrektNiet: false,
        oudBerichtOverschrijft: false,
        taakBlijftBijVorigTeam,
        correctieVertraagd: rij.vertraging,
      },
    }],
  }
  const proef = voerProefUit(avondScenario, {
    id: 'ac7-' + rij.id,
    tijdstip,
    wereldId: 'ac7-avond',
    gesprekId: lateGesprekId(motorScenario),
    actie: 'geen',
    roosterId: avondRoosterId,
  })
  return {
    berekendTeam: proef.uitkomst.taakBij,
    berekendTaakKomtBij: proef.uitkomst.taakBij === proef.uitkomst.juisteTeam
      ? 'Juiste team'
      : 'Oud team',
  }
}

export function naarMotorScenario(
  bron: unknown,
  aanvulling: MotorAanvulling = {},
): Missie2Scenario {
  const object = alsBronObject(bron)
  if (isCompleetMotorScenario(object)) {
    return kopieerMissie2Scenario(object)
  }
  return eisMotorScenario(object, aanvulling)
}

export function speelMissie2Door(
  bron: unknown,
  aanvulling: MotorAanvulling = {},
  roosterId: string,
  tijdstip: number,
): Missie2Doorloop {
  const object = alsBronObject(bron)
  const openVelden = openVeldenVanBron(object)
  const motorScenario = naarMotorScenario(object, aanvulling)
  const motorCellen = berekenUitkomstcellen(motorScenario, roosterId, tijdstip)
  const vraagVerversen = isObject(object.tijdstippen) && isOntbrekend(object.tijdstippen.schermVerversen)
    ? object.tijdstippen.schermVerversen.vraag
    : 'Het tijdstip waarop Karim ververst in de oorspronkelijke casus staat niet in de bronnen.'

  const cellen: DoorgespeeldeCel[] = motorCellen.map(cel => {
    const schermOpen = openVelden.includes('schermVerversen')
      && schermHangtAfVanVerversen(motorScenario, cel.wereldId, cel.gesprekId, cel.actie)
    return {
      wereldId: cel.wereldId,
      gesprekId: cel.gesprekId,
      actie: cel.actie,
      uit: [...cel.uit],
      in: [...cel.in],
      scherm: schermOpen
        ? { soort: 'open', vraag: vraagVerversen }
        : { soort: 'berekend', inhoud: cel.scherm },
    }
  })

  const ac7Rijen = leesAc7Rijen(object)
  const ac7Open = [
    'dienstwissel',
    'taakWaarneming',
    'teamnamen',
    'taakBlijftBijVorigTeam',
    'nieuweWijzigingBinnengekomen',
  ].filter(veld => openVelden.includes(veld))
  let ac7: Ac7Uitslag
  if (ac7Open.length > 0) {
    ac7 = { soort: 'open', rijen: ac7Rijen, ontbrekendeWaarden: ac7Open }
  } else {
    const fouttoestand = leesFouttoestand(object)
    if (fouttoestand === null) {
      ac7 = {
        soort: 'open',
        rijen: ac7Rijen,
        ontbrekendeWaarden: ['taakBlijftBijVorigTeam'],
      }
    } else {
      ac7 = {
        soort: 'berekend',
        rijen: ac7Rijen.map(rij => ({
          ...rij,
          ...berekenAc7Rij(object, motorScenario, rij, fouttoestand, roosterId, tijdstip),
        })),
      }
    }
  }

  return { cellen, ac7, openVelden }
}

export function berekenAc7VoorToestand(
  bron: unknown,
  taakBlijftBijVorigTeam: boolean,
  roosterId: string,
  tijdstip: number,
  aanvulling: MotorAanvulling = {},
): Ac7Uitslag {
  const object = alsBronObject(bron)
  const openVelden = openVeldenVanBron(object)
  const ac7Rijen = leesAc7Rijen(object)
  const ac7Open = [
    'dienstwissel',
    'taakWaarneming',
    'teamnamen',
    'nieuweWijzigingBinnengekomen',
  ].filter(veld => openVelden.includes(veld))
  if (ac7Open.length > 0) {
    return { soort: 'open', rijen: ac7Rijen, ontbrekendeWaarden: ac7Open }
  }
  const motorScenario = naarMotorScenario(object, aanvulling)
  return {
    soort: 'berekend',
    rijen: ac7Rijen.map(rij => ({
      ...rij,
      ...berekenAc7Rij(object, motorScenario, rij, taakBlijftBijVorigTeam, roosterId, tijdstip),
    })),
  }
}

export function berekenCellenViaMotor(
  scenario: Missie2Scenario,
  roosterId: string,
  tijdstip: number,
): Uitkomstcel[] {
  return berekenUitkomstcellen(scenario, roosterId, tijdstip)
}

export function huidigeTijd(toestand: SpelverloopToestand): number {
  return toestand.planner.huidigeTijd
}

export { Planningsfout }
