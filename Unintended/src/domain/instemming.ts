export const FACTOREN = [
  'kwaliteitEnContinuiteit',
  'werkbelasting',
  'professioneleAutonomie',
  'verdelingLastenBaten',
  'vertrouwen',
] as const

export type Factor = (typeof FACTOREN)[number]

export type BronSoort = 'mandaat' | 'rooster' | 'afsprakenlog' | 'technischeBeperking'

export type Bron = {
  soort: BronSoort
  id: string
}

export type BlokkadeSoort =
  | 'ontbrekendMandaat'
  | 'strijdProfessioneleBevoegdheden'
  | 'ontbrekendeBezetting'
  | 'capaciteitOverschreden'
  | 'veiligheidGeschonden'
  | 'technischOnuitvoerbaar'

export type Blokkade = {
  soort: BlokkadeSoort
  bron: Bron
}

export type ActorInvoer = {
  actorId: string
  gewichten: Record<Factor, number>
}

export type BeoordelingActor = {
  actorId: string
  blokkades: Blokkade[]
  factorscores: Record<Factor, number>
}

export type VoorstelVersie = {
  voorstelId: string
  versieId: string
  uitvoerders: string[]
  middelenbeheerders: string[]
  betrokkenen: string[]
  geldtVanaf: number
  herzienDoor: string[]
  strijdigeBevoegdheden: Bron[]
  beoordelingen: BeoordelingActor[]
}

export type Variant = {
  variantId: number
  afstand: number
  toegestaan: boolean
  paktBezwaarAanVoor: string[]
  voorstel: VoorstelVersie
}

export type Delegatie = {
  vanActorId: string
  naarActorId: string
  binnenMandaat: boolean
}

export type AfspraakSoort =
  | 'lokaleUitzondering'
  | 'verdelingLasten'
  | 'geschilbeslechting'
  | 'herziening'

export type VastgesteldeAfspraak = {
  soort: AfspraakSoort
  id: string
}

export type Bestuur = {
  delegaties: Delegatie[]
  gezamenlijkToezicht: string[]
  afgesprokenTafel: string
  mandaatAanpasbaarDoor: string[]
  overigeVastgesteldeAfspraken: VastgesteldeAfspraak[]
}

export type Instemming = {
  actorId: string
  namensActorId: string
  voorstelId: string
  versieId: string
}

export type Afspraak = {
  voorstelId: string
  versieId: string
  ingestemdDoor: Instemming[]
  geldtVanaf: number
  herzienDoor: string[]
}

export type InstemmingInvoer = {
  spelregelVersie: string
  actors: ActorInvoer[]
  voorstel: VoorstelVersie
  varianten: Variant[]
  bestuur: Bestuur
  bestaandeAfspraak: Afspraak | null
}

export type GewogenBijdrage = {
  factor: Factor
  factorscore: number
  gewicht: number
  bijdrage: number
}

export type GewogenScore = {
  bijdragen: GewogenBijdrage[]
  totaal: number
}

export type BeslissingSoort =
  | 'instemming'
  | 'tegenvoorstel'
  | 'afwijzing'
  | 'escalatie'
  | 'bezwaar'

export type Rangschikkingsregel =
  | 'enigeAanvaardbareVariant'
  | 'hoogsteScore'
  | 'kleinsteAfstand'
  | 'laagsteVariantId'

export type TegenvoorstelKeuze = {
  variantId: number
  afstand: number
  score: number
  versieId: string
  rangschikkingsregel: Rangschikkingsregel
  reden: string
}

export type ActorBeslissing = {
  spelregelVersie: string
  actorId: string
  namensActorId: string
  voorstelId: string
  versieId: string
  soort: BeslissingSoort
  rol: 'uitvoerder' | 'middelenbeheerder' | 'betrokkene' | 'vertegenwoordiger'
  factoren: Factor[]
  factorscores: Record<Factor, number>
  gewogen: boolean
  bijdragen: GewogenBijdrage[] | null
  score: number | null
  blokkades: Blokkade[]
  strijdigeBevoegdheden: Bron[]
  reden: string
  tegenvoorstel: TegenvoorstelKeuze | null
  mandaatAanpasbaarDoor: string[] | null
  afgesprokenTafel: string | null
  bezwaar: boolean
}

export type GezamenlijkeBeslissing = {
  spelregelVersie: string
  voorstelId: string
  versieId: string
  vereisteBeslissers: string[]
  individueleBeslissingen: ActorBeslissing[]
  bezwaren: ActorBeslissing[]
  actief: boolean
  reden: string
  afspraak: Afspraak | null
  geldendeAfspraak: Afspraak | null
  escalatie: {
    afgesprokenTafel: string
    mandaatAanpasbaarDoor: string[]
  } | null
  bestuur: {
    afgesprokenTafel: string
    mandaatAanpasbaarDoor: string[]
    gezamenlijkToezicht: string[]
  }
}

const BRONSOORTEN: readonly BronSoort[] = [
  'mandaat',
  'rooster',
  'afsprakenlog',
  'technischeBeperking',
]

const BLOKKADESOORTEN: readonly BlokkadeSoort[] = [
  'ontbrekendMandaat',
  'strijdProfessioneleBevoegdheden',
  'ontbrekendeBezetting',
  'capaciteitOverschreden',
  'veiligheidGeschonden',
  'technischOnuitvoerbaar',
]

const AFSPRAAKSOORTEN: readonly AfspraakSoort[] = [
  'lokaleUitzondering',
  'verdelingLasten',
  'geschilbeslechting',
  'herziening',
]

export class Validatiefout extends Error {
  readonly onderdeel: string

  constructor(onderdeel: string) {
    super('Validatiefout: ' + onderdeel)
    this.name = 'Validatiefout'
    this.onderdeel = onderdeel
  }
}

export function vergelijkTekst(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

export function sorteerTeksten(waarden: readonly string[]): string[] {
  return [...waarden].sort(vergelijkTekst)
}

export function uniekeTeksten(waarden: readonly string[]): string[] {
  return sorteerTeksten([...new Set(waarden)])
}

function isObject(waarde: unknown): waarde is Record<string, unknown> {
  return typeof waarde === 'object' && waarde !== null && !Array.isArray(waarde)
}

function eisAanwezig(bron: Record<string, unknown>, veld: string, pad: string): unknown {
  if (!(veld in bron) || bron[veld] === undefined) {
    throw new Validatiefout('ontbrekend veld ' + pad + '.' + veld)
  }
  if (bron[veld] === null && veld !== 'bestaandeAfspraak') {
    throw new Validatiefout('veld ' + pad + '.' + veld + ' is null')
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

function eisEindigGetal(waarde: unknown, pad: string): number {
  if (typeof waarde !== 'number' || !Number.isFinite(waarde)) {
    throw new Validatiefout('ongeldig getal ' + pad)
  }
  return waarde
}

function eisBoolean(waarde: unknown, pad: string): boolean {
  if (typeof waarde !== 'boolean') throw new Validatiefout('ongeldige boolean ' + pad)
  return waarde
}

function eisLijst(waarde: unknown, pad: string): unknown[] {
  if (!Array.isArray(waarde)) throw new Validatiefout('ongeldige lijst ' + pad)
  return waarde
}

function eisKeuze<T extends string>(waarde: unknown, pad: string, keuzes: readonly T[]): T {
  if (typeof waarde !== 'string' || !keuzes.includes(waarde as T)) {
    throw new Validatiefout('ongeldige waarde ' + pad)
  }
  return waarde as T
}

function leesBron(waarde: unknown, pad: string): Bron {
  const bron = eisObject(waarde, pad)
  return {
    soort: eisKeuze(eisAanwezig(bron, 'soort', pad), pad + '.soort', BRONSOORTEN),
    id: eisTekst(eisAanwezig(bron, 'id', pad), pad + '.id'),
  }
}

function leesBlokkade(waarde: unknown, pad: string): Blokkade {
  const blokkade = eisObject(waarde, pad)
  return {
    soort: eisKeuze(eisAanwezig(blokkade, 'soort', pad), pad + '.soort', BLOKKADESOORTEN),
    bron: leesBron(eisAanwezig(blokkade, 'bron', pad), pad + '.bron'),
  }
}

function leesFactorRecord(
  waarde: unknown,
  pad: string,
  controleer: (getal: number, factorPad: string) => number,
): Record<Factor, number> {
  const record = eisObject(waarde, pad)
  const gelezen = {} as Record<Factor, number>
  for (const factor of FACTOREN) {
    if (!(factor in record) || record[factor] === undefined) {
      throw new Validatiefout('ontbrekend veld ' + pad + '.' + factor)
    }
    if (record[factor] === null) {
      throw new Validatiefout('veld ' + pad + '.' + factor + ' is null')
    }
    gelezen[factor] = controleer(eisEindigGetal(record[factor], pad + '.' + factor), pad + '.' + factor)
  }
  return gelezen
}

function leesGewicht(getal: number, pad: string): number {
  if (!Number.isInteger(getal) || getal < 0) {
    throw new Validatiefout('ongeldig gewicht ' + pad)
  }
  return getal
}

function leesFactorscore(getal: number, pad: string): number {
  if (getal < -100 || getal > 100) {
    throw new Validatiefout('factorscore buiten bereik ' + pad)
  }
  return getal
}

function leesTekstlijst(waarde: unknown, pad: string): string[] {
  return eisLijst(waarde, pad).map((item, index) => eisTekst(item, pad + '[' + index + ']'))
}

function eisUniek(waarden: readonly string[], pad: string): void {
  if (new Set(waarden).size !== waarden.length) {
    throw new Validatiefout('dubbele waarde in ' + pad)
  }
}

function leesActor(waarde: unknown, pad: string): ActorInvoer {
  const actor = eisObject(waarde, pad)
  const gewichten = leesFactorRecord(
    eisAanwezig(actor, 'gewichten', pad),
    pad + '.gewichten',
    leesGewicht,
  )
  const som = FACTOREN.reduce((totaal, factor) => totaal + gewichten[factor], 0)
  if (som !== 10000) {
    throw new Validatiefout('gewichten som is niet exact 10000 voor ' + pad)
  }
  return {
    actorId: eisTekst(eisAanwezig(actor, 'actorId', pad), pad + '.actorId'),
    gewichten,
  }
}

function leesBeoordeling(waarde: unknown, pad: string): BeoordelingActor {
  const beoordeling = eisObject(waarde, pad)
  return {
    actorId: eisTekst(eisAanwezig(beoordeling, 'actorId', pad), pad + '.actorId'),
    blokkades: eisLijst(eisAanwezig(beoordeling, 'blokkades', pad), pad + '.blokkades')
      .map((item, index) => leesBlokkade(item, pad + '.blokkades[' + index + ']')),
    factorscores: leesFactorRecord(
      eisAanwezig(beoordeling, 'factorscores', pad),
      pad + '.factorscores',
      leesFactorscore,
    ),
  }
}

function betrokkenActorIds(voorstel: VoorstelVersie): string[] {
  return uniekeTeksten([
    ...voorstel.uitvoerders,
    ...voorstel.middelenbeheerders,
    ...voorstel.betrokkenen,
  ])
}

function leesVoorstel(waarde: unknown, pad: string, actorIds: ReadonlySet<string>): VoorstelVersie {
  const voorstel = eisObject(waarde, pad)
  const gelezen: VoorstelVersie = {
    voorstelId: eisTekst(eisAanwezig(voorstel, 'voorstelId', pad), pad + '.voorstelId'),
    versieId: eisTekst(eisAanwezig(voorstel, 'versieId', pad), pad + '.versieId'),
    uitvoerders: leesTekstlijst(eisAanwezig(voorstel, 'uitvoerders', pad), pad + '.uitvoerders'),
    middelenbeheerders: leesTekstlijst(
      eisAanwezig(voorstel, 'middelenbeheerders', pad),
      pad + '.middelenbeheerders',
    ),
    betrokkenen: leesTekstlijst(eisAanwezig(voorstel, 'betrokkenen', pad), pad + '.betrokkenen'),
    geldtVanaf: eisEindigGetal(eisAanwezig(voorstel, 'geldtVanaf', pad), pad + '.geldtVanaf'),
    herzienDoor: leesTekstlijst(eisAanwezig(voorstel, 'herzienDoor', pad), pad + '.herzienDoor'),
    strijdigeBevoegdheden: eisLijst(
      eisAanwezig(voorstel, 'strijdigeBevoegdheden', pad),
      pad + '.strijdigeBevoegdheden',
    ).map((item, index) => leesBron(item, pad + '.strijdigeBevoegdheden[' + index + ']')),
    beoordelingen: eisLijst(
      eisAanwezig(voorstel, 'beoordelingen', pad),
      pad + '.beoordelingen',
    ).map((item, index) => leesBeoordeling(item, pad + '.beoordelingen[' + index + ']')),
  }
  eisUniek(gelezen.uitvoerders, pad + '.uitvoerders')
  eisUniek(gelezen.middelenbeheerders, pad + '.middelenbeheerders')
  eisUniek(gelezen.betrokkenen, pad + '.betrokkenen')
  eisUniek(gelezen.herzienDoor, pad + '.herzienDoor')
  eisUniek(gelezen.beoordelingen.map(item => item.actorId), pad + '.beoordelingen')
  for (const actorId of betrokkenActorIds(gelezen)) {
    if (!actorIds.has(actorId)) {
      throw new Validatiefout('ontbrekende actor ' + actorId + ' in actors voor ' + pad)
    }
    if (!gelezen.beoordelingen.some(item => item.actorId === actorId)) {
      throw new Validatiefout('ontbrekende beoordeling van vereiste actor ' + actorId + ' in ' + pad)
    }
  }
  for (const beoordeling of gelezen.beoordelingen) {
    if (!actorIds.has(beoordeling.actorId)) {
      throw new Validatiefout('beoordeling zonder actor ' + beoordeling.actorId + ' in ' + pad)
    }
  }
  return gelezen
}

function leesVariant(
  waarde: unknown,
  pad: string,
  actorIds: ReadonlySet<string>,
  voorstelId: string,
): Variant {
  const variant = eisObject(waarde, pad)
  const variantId = eisEindigGetal(eisAanwezig(variant, 'variantId', pad), pad + '.variantId')
  if (!Number.isInteger(variantId) || variantId < 0) {
    throw new Validatiefout('ongeldige variantId ' + pad + '.variantId')
  }
  const afstand = eisEindigGetal(eisAanwezig(variant, 'afstand', pad), pad + '.afstand')
  if (afstand < 0) throw new Validatiefout('negatieve afstand ' + pad + '.afstand')
  const voorstel = leesVoorstel(eisAanwezig(variant, 'voorstel', pad), pad + '.voorstel', actorIds)
  if (voorstel.voorstelId !== voorstelId) {
    throw new Validatiefout('variant hoort bij een ander voorstel ' + pad)
  }
  const gelezen: Variant = {
    variantId,
    afstand,
    toegestaan: eisBoolean(eisAanwezig(variant, 'toegestaan', pad), pad + '.toegestaan'),
    paktBezwaarAanVoor: leesTekstlijst(
      eisAanwezig(variant, 'paktBezwaarAanVoor', pad),
      pad + '.paktBezwaarAanVoor',
    ),
    voorstel,
  }
  for (const actorId of gelezen.paktBezwaarAanVoor) {
    if (!actorIds.has(actorId)) {
      throw new Validatiefout(
        'variant ' + String(variantId) + ' in ' + pad
          + ' noemt onbekende actor ' + actorId + ' in paktBezwaarAanVoor',
      )
    }
    if (!gelezen.voorstel.beoordelingen.some(item => item.actorId === actorId)) {
      throw new Validatiefout(
        'variant ' + String(variantId) + ' in ' + pad
          + ' mist beoordeling van actor ' + actorId,
      )
    }
  }
  return gelezen
}

function leesDelegatie(waarde: unknown, pad: string, actorIds: ReadonlySet<string>): Delegatie {
  const delegatie = eisObject(waarde, pad)
  const gelezen: Delegatie = {
    vanActorId: eisTekst(eisAanwezig(delegatie, 'vanActorId', pad), pad + '.vanActorId'),
    naarActorId: eisTekst(eisAanwezig(delegatie, 'naarActorId', pad), pad + '.naarActorId'),
    binnenMandaat: eisBoolean(eisAanwezig(delegatie, 'binnenMandaat', pad), pad + '.binnenMandaat'),
  }
  if (!actorIds.has(gelezen.vanActorId) || !actorIds.has(gelezen.naarActorId)) {
    throw new Validatiefout('delegatie verwijst naar onbekende actor in ' + pad)
  }
  return gelezen
}

function leesBestuur(waarde: unknown, pad: string, actorIds: ReadonlySet<string>): Bestuur {
  const bestuur = eisObject(waarde, pad)
  return {
    delegaties: eisLijst(eisAanwezig(bestuur, 'delegaties', pad), pad + '.delegaties')
      .map((item, index) => leesDelegatie(item, pad + '.delegaties[' + index + ']', actorIds)),
    gezamenlijkToezicht: leesTekstlijst(
      eisAanwezig(bestuur, 'gezamenlijkToezicht', pad),
      pad + '.gezamenlijkToezicht',
    ),
    afgesprokenTafel: eisTekst(
      eisAanwezig(bestuur, 'afgesprokenTafel', pad),
      pad + '.afgesprokenTafel',
    ),
    mandaatAanpasbaarDoor: leesTekstlijst(
      eisAanwezig(bestuur, 'mandaatAanpasbaarDoor', pad),
      pad + '.mandaatAanpasbaarDoor',
    ),
    overigeVastgesteldeAfspraken: eisLijst(
      eisAanwezig(bestuur, 'overigeVastgesteldeAfspraken', pad),
      pad + '.overigeVastgesteldeAfspraken',
    ).map((item, index) => {
      const afspraakPad = pad + '.overigeVastgesteldeAfspraken[' + index + ']'
      const afspraak = eisObject(item, afspraakPad)
      return {
        soort: eisKeuze(eisAanwezig(afspraak, 'soort', afspraakPad), afspraakPad + '.soort', AFSPRAAKSOORTEN),
        id: eisTekst(eisAanwezig(afspraak, 'id', afspraakPad), afspraakPad + '.id'),
      }
    }),
  }
}

function leesInstemming(waarde: unknown, pad: string): Instemming {
  const instemming = eisObject(waarde, pad)
  return {
    actorId: eisTekst(eisAanwezig(instemming, 'actorId', pad), pad + '.actorId'),
    namensActorId: eisTekst(eisAanwezig(instemming, 'namensActorId', pad), pad + '.namensActorId'),
    voorstelId: eisTekst(eisAanwezig(instemming, 'voorstelId', pad), pad + '.voorstelId'),
    versieId: eisTekst(eisAanwezig(instemming, 'versieId', pad), pad + '.versieId'),
  }
}

function leesAfspraak(waarde: unknown, pad: string): Afspraak {
  const afspraak = eisObject(waarde, pad)
  return {
    voorstelId: eisTekst(eisAanwezig(afspraak, 'voorstelId', pad), pad + '.voorstelId'),
    versieId: eisTekst(eisAanwezig(afspraak, 'versieId', pad), pad + '.versieId'),
    ingestemdDoor: eisLijst(eisAanwezig(afspraak, 'ingestemdDoor', pad), pad + '.ingestemdDoor')
      .map((item, index) => leesInstemming(item, pad + '.ingestemdDoor[' + index + ']')),
    geldtVanaf: eisEindigGetal(eisAanwezig(afspraak, 'geldtVanaf', pad), pad + '.geldtVanaf'),
    herzienDoor: leesTekstlijst(eisAanwezig(afspraak, 'herzienDoor', pad), pad + '.herzienDoor'),
  }
}

export function valideerInstemmingInvoer(waarde: unknown): InstemmingInvoer {
  const invoer = eisObject(waarde, 'invoer')
  if (!('spelregelVersie' in invoer) || invoer.spelregelVersie === undefined) {
    throw new Validatiefout('ontbrekend veld invoer.spelregelVersie')
  }
  if (invoer.spelregelVersie === null) {
    throw new Validatiefout('veld invoer.spelregelVersie is null')
  }
  const actors = eisLijst(eisAanwezig(invoer, 'actors', 'invoer'), 'invoer.actors')
    .map((item, index) => leesActor(item, 'invoer.actors[' + index + ']'))
  eisUniek(actors.map(actor => actor.actorId), 'invoer.actors')
  const actorIds = new Set(actors.map(actor => actor.actorId))
  const voorstel = leesVoorstel(eisAanwezig(invoer, 'voorstel', 'invoer'), 'invoer.voorstel', actorIds)
  const varianten = eisLijst(eisAanwezig(invoer, 'varianten', 'invoer'), 'invoer.varianten')
    .map((item, index) => leesVariant(item, 'invoer.varianten[' + index + ']', actorIds, voorstel.voorstelId))
  const variantIds = varianten.map(variant => variant.variantId)
  if (new Set(variantIds).size !== variantIds.length) {
    throw new Validatiefout('dubbele variant-ID')
  }
  if ('eerdereInstemmingen' in invoer) {
    throw new Validatiefout('geschrapt veld invoer.eerdereInstemmingen')
  }
  const bestaande = eisAanwezig(invoer, 'bestaandeAfspraak', 'invoer')
  return {
    spelregelVersie: eisTekst(invoer.spelregelVersie, 'invoer.spelregelVersie'),
    actors,
    voorstel,
    varianten,
    bestuur: leesBestuur(eisAanwezig(invoer, 'bestuur', 'invoer'), 'invoer.bestuur', actorIds),
    bestaandeAfspraak: bestaande === null ? null : leesAfspraak(bestaande, 'invoer.bestaandeAfspraak'),
  }
}

export function actorVan(invoer: InstemmingInvoer, actorId: string): ActorInvoer {
  const actor = invoer.actors.find(item => item.actorId === actorId)
  if (!actor) throw new Validatiefout('onbekende actor ' + actorId)
  return actor
}

export function beoordelingVan(voorstel: VoorstelVersie, actorId: string): BeoordelingActor {
  const beoordeling = voorstel.beoordelingen.find(item => item.actorId === actorId)
  if (!beoordeling) throw new Validatiefout('ontbrekende beoordeling van vereiste actor ' + actorId)
  return beoordeling
}

type Breuk = {
  teller: bigint
  noemer: bigint
}

function grootsteGemeneDeler(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a
  let y = b < 0n ? -b : b
  while (y !== 0n) {
    const rest = x % y
    x = y
    y = rest
  }
  return x === 0n ? 1n : x
}

function vereenvoudigBreuk(breuk: Breuk): Breuk {
  const deler = grootsteGemeneDeler(breuk.teller, breuk.noemer)
  const teken = breuk.noemer < 0n ? -1n : 1n
  return {
    teller: (breuk.teller / deler) * teken,
    noemer: (breuk.noemer / deler) * teken,
  }
}

function doubleNaarBreuk(waarde: number): Breuk {
  if (!Number.isFinite(waarde)) {
    throw new Validatiefout('ongeldig getal voor exacte score')
  }
  if (waarde === 0) return { teller: 0n, noemer: 1n }
  const buffer = new ArrayBuffer(8)
  const zicht = new DataView(buffer)
  zicht.setFloat64(0, waarde)
  const bits = zicht.getBigUint64(0)
  const teken = bits >> 63n === 1n ? -1n : 1n
  const exponentBits = Number((bits >> 52n) & 0x7ffn)
  const fractie = bits & 0xfffffffffffffn
  let teller: bigint
  let macht: number
  if (exponentBits === 0) {
    teller = fractie
    macht = -1022 - 52
  } else {
    teller = fractie | (1n << 52n)
    macht = exponentBits - 1023 - 52
  }
  teller *= teken
  if (macht >= 0) return vereenvoudigBreuk({ teller: teller << BigInt(macht), noemer: 1n })
  return vereenvoudigBreuk({ teller, noemer: 1n << BigInt(-macht) })
}

function telBreukenOp(a: Breuk, b: Breuk): Breuk {
  return vereenvoudigBreuk({
    teller: a.teller * b.noemer + b.teller * a.noemer,
    noemer: a.noemer * b.noemer,
  })
}

function vermenigvuldigBreuken(a: Breuk, b: Breuk): Breuk {
  return vereenvoudigBreuk({
    teller: a.teller * b.teller,
    noemer: a.noemer * b.noemer,
  })
}

function breukNaarGetal(breuk: Breuk): number {
  const vereenvoudigd = vereenvoudigBreuk(breuk)
  if (vereenvoudigd.teller === 0n) return 0
  const negatief = vereenvoudigd.teller < 0n
  let teller = negatief ? -vereenvoudigd.teller : vereenvoudigd.teller
  let noemer = vereenvoudigd.noemer
  const tellerBits = teller.toString(2).length
  const noemerBits = noemer.toString(2).length
  const maxBits = tellerBits > noemerBits ? tellerBits : noemerBits
  if (maxBits > 53) {
    const verschuif = BigInt(maxBits - 53)
    teller >>= verschuif
    noemer >>= verschuif
    if (noemer === 0n) return negatief ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY
    if (teller === 0n) return negatief ? -Number.MIN_VALUE : Number.MIN_VALUE
  }
  const waarde = Number(teller) / Number(noemer)
  if (waarde === 0) return negatief ? -Number.MIN_VALUE : Number.MIN_VALUE
  return negatief ? -waarde : waarde
}

function exacteGewogenProductSom(
  factorscores: Record<Factor, number>,
  gewichten: Record<Factor, number>,
): Breuk {
  return FACTOREN.reduce(
    (som, factor) => telBreukenOp(
      som,
      vermenigvuldigBreuken(
        doubleNaarBreuk(factorscores[factor]),
        { teller: BigInt(gewichten[factor]), noemer: 1n },
      ),
    ),
    { teller: 0n, noemer: 1n },
  )
}

export function berekenGewogenScore(
  factorscores: Record<Factor, number>,
  gewichten: Record<Factor, number>,
): GewogenScore {
  const bijdragen = FACTOREN.map(factor => {
    const factorscore = factorscores[factor]
    const gewicht = gewichten[factor]
    return {
      factor,
      factorscore,
      gewicht,
      bijdrage: factorscore * (gewicht / 10000),
    }
  })
  const productSom = exacteGewogenProductSom(factorscores, gewichten)
  return {
    bijdragen,
    totaal: productSom.teller === 0n
      ? 0
      : breukNaarGetal(vermenigvuldigBreuken(productSom, { teller: 1n, noemer: 10000n })),
  }
}

export function sorteerBronnen(bronnen: readonly Bron[]): Bron[] {
  return [...bronnen].sort((a, b) => vergelijkTekst(a.soort, b.soort) || vergelijkTekst(a.id, b.id))
}

export function sorteerBlokkades(blokkades: readonly Blokkade[]): Blokkade[] {
  return [...blokkades].sort((a, b) =>
    vergelijkTekst(a.soort, b.soort)
    || vergelijkTekst(a.bron.soort, b.bron.soort)
    || vergelijkTekst(a.bron.id, b.bron.id),
  )
}

export function kopieerFactorRecord(bron: Record<Factor, number>): Record<Factor, number> {
  return {
    kwaliteitEnContinuiteit: bron.kwaliteitEnContinuiteit,
    werkbelasting: bron.werkbelasting,
    professioneleAutonomie: bron.professioneleAutonomie,
    verdelingLastenBaten: bron.verdelingLastenBaten,
    vertrouwen: bron.vertrouwen,
  }
}

export function heeftGeldigeDelegatie(
  bestuur: Bestuur,
  vanActorId: string,
  naarActorId: string,
): boolean {
  if (vanActorId === naarActorId) return true
  return bestuur.delegaties.some(delegatie =>
    delegatie.vanActorId === vanActorId
    && delegatie.naarActorId === naarActorId
    && delegatie.binnenMandaat,
  )
}

export function rolVanActor(
  voorstel: VoorstelVersie,
  actorId: string,
): 'uitvoerder' | 'middelenbeheerder' | 'betrokkene' | null {
  if (voorstel.uitvoerders.includes(actorId)) return 'uitvoerder'
  if (voorstel.middelenbeheerders.includes(actorId)) return 'middelenbeheerder'
  if (voorstel.betrokkenen.includes(actorId)) return 'betrokkene'
  return null
}

export function vereisteBeslisserIds(voorstel: VoorstelVersie): string[] {
  return uniekeTeksten([...voorstel.uitvoerders, ...voorstel.middelenbeheerders])
}

export function sorteerInstemmingen(instemmingen: readonly Instemming[]): Instemming[] {
  return [...instemmingen].sort((a, b) =>
    vergelijkTekst(a.namensActorId, b.namensActorId)
    || vergelijkTekst(a.actorId, b.actorId)
    || vergelijkTekst(a.versieId, b.versieId),
  )
}

export function sorteerBeslissingen(beslissingen: readonly ActorBeslissing[]): ActorBeslissing[] {
  return [...beslissingen].sort((a, b) =>
    vergelijkTekst(a.namensActorId, b.namensActorId) || vergelijkTekst(a.actorId, b.actorId),
  )
}
