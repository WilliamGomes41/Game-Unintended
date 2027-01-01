import {
  FACTOREN,
  Validatiefout,
  actorVan,
  beoordelingVan,
  berekenGewogenScore,
  heeftGeldigeDelegatie,
  kopieerFactorRecord,
  rolVanActor,
  sorteerBlokkades,
  sorteerBronnen,
  sorteerTeksten,
  uniekeTeksten,
  valideerInstemmingInvoer,
  vergelijkTekst,
  type ActorBeslissing,
  type BeoordelingActor,
  type Blokkade,
  type InstemmingInvoer,
  type Rangschikkingsregel,
  type TegenvoorstelKeuze,
  type Variant,
  type VoorstelVersie,
} from '../domain/instemming'

type BeoordeeldeVariant = {
  variant: Variant
  score: number
}

function heeftConflict(voorstel: VoorstelVersie, beoordeling: BeoordelingActor): boolean {
  return voorstel.strijdigeBevoegdheden.length > 0
    || beoordeling.blokkades.some(item => item.soort === 'strijdProfessioneleBevoegdheden')
}

function heeftOntbrekendMandaat(blokkades: readonly Blokkade[]): boolean {
  return blokkades.some(item => item.soort === 'ontbrekendMandaat')
}

function rolVoorBeslissing(
  voorstel: VoorstelVersie,
  actorId: string,
  namensActorId: string,
): ActorBeslissing['rol'] {
  if (actorId !== namensActorId) return 'vertegenwoordiger'
  return rolVanActor(voorstel, namensActorId) ?? 'betrokkene'
}

function basisBeslissing(
  invoer: InstemmingInvoer,
  actorId: string,
  namensActorId: string,
  beoordeling: BeoordelingActor,
): Omit<ActorBeslissing, 'soort' | 'gewogen' | 'bijdragen' | 'score' | 'reden' | 'tegenvoorstel' | 'bezwaar'> {
  const rol = rolVoorBeslissing(invoer.voorstel, actorId, namensActorId)
  const vetorecht = rol === 'uitvoerder' || rol === 'middelenbeheerder' || rol === 'vertegenwoordiger'
  return {
    spelregelVersie: invoer.spelregelVersie,
    actorId,
    namensActorId,
    voorstelId: invoer.voorstel.voorstelId,
    versieId: invoer.voorstel.versieId,
    rol,
    factoren: [...FACTOREN],
    factorscores: kopieerFactorRecord(beoordeling.factorscores),
    blokkades: sorteerBlokkades(beoordeling.blokkades),
    strijdigeBevoegdheden: sorteerBronnen(invoer.voorstel.strijdigeBevoegdheden),
    mandaatAanpasbaarDoor: null,
    afgesprokenTafel: null,
    vetorecht,
  }
}

function aanvaardbareVarianten(
  invoer: InstemmingInvoer,
  namensActorId: string,
): BeoordeeldeVariant[] {
  const actor = actorVan(invoer, namensActorId)
  const gekozen: BeoordeeldeVariant[] = []
  for (const variant of invoer.varianten) {
    if (!variant.toegestaan) continue
    if (!variant.paktBezwaarAanVoor.includes(namensActorId)) continue
    const beoordeling = beoordelingVan(variant.voorstel, namensActorId)
    if (heeftConflict(variant.voorstel, beoordeling)) continue
    if (beoordeling.blokkades.length > 0) continue
    const score = berekenGewogenScore(beoordeling.factorscores, actor.gewichten).totaal
    if (score < 0) continue
    gekozen.push({ variant, score })
  }
  return gekozen.sort((a, b) =>
    b.score - a.score
    || a.variant.afstand - b.variant.afstand
    || a.variant.variantId - b.variant.variantId,
  )
}

function rangschikkingsregel(kandidaten: readonly BeoordeeldeVariant[]): Rangschikkingsregel {
  if (kandidaten.length === 1) return 'enigeAanvaardbareVariant'
  const eerste = kandidaten[0]
  const tweede = kandidaten[1]
  if (!eerste || !tweede) return 'enigeAanvaardbareVariant'
  if (eerste.score !== tweede.score) return 'hoogsteScore'
  if (eerste.variant.afstand !== tweede.variant.afstand) return 'kleinsteAfstand'
  return 'laagsteVariantId'
}

function redenVoorRangschikking(regel: Rangschikkingsregel): string {
  if (regel === 'enigeAanvaardbareVariant') {
    return 'Enige toegestane variant die het bezwaar aanpakt, geen harde blokkade heeft en een score van nul of hoger haalt.'
  }
  if (regel === 'hoogsteScore') {
    return 'Hoogste aanvaardbare score onder de toegestane varianten die het bezwaar aanpakken.'
  }
  if (regel === 'kleinsteAfstand') {
    return 'Gelijke hoogste score; gekozen is de kleinste afstand tot het oorspronkelijke voorstel.'
  }
  return 'Gelijke score en afstand; gekozen is de laagste variant-ID.'
}

function kiesTegenvoorstel(
  invoer: InstemmingInvoer,
  namensActorId: string,
): TegenvoorstelKeuze | null {
  const kandidaten = aanvaardbareVarianten(invoer, namensActorId)
  const beste = kandidaten[0]
  if (!beste) return null
  const regel = rangschikkingsregel(kandidaten)
  return {
    variantId: beste.variant.variantId,
    afstand: beste.variant.afstand,
    score: beste.score,
    versieId: beste.variant.voorstel.versieId,
    rangschikkingsregel: regel,
    reden: redenVoorRangschikking(regel),
  }
}

function bronnenVanBlokkades(blokkades: readonly Blokkade[]): string {
  return blokkades
    .map(item => item.soort + ' via ' + item.bron.soort + ':' + item.bron.id)
    .join(', ')
}

function weigerOfStelVoor(
  invoer: InstemmingInvoer,
  basis: ReturnType<typeof basisBeslissing>,
  namensActorId: string,
  redenZonderVariant: string,
  alsBezwaar: boolean,
): ActorBeslissing {
  const tegenvoorstel = kiesTegenvoorstel(invoer, namensActorId)
  if (tegenvoorstel) {
    return {
      ...basis,
      soort: alsBezwaar ? 'bezwaar' : 'tegenvoorstel',
      gewogen: basis.blokkades.length === 0 && basis.strijdigeBevoegdheden.length === 0,
      bijdragen: null,
      score: null,
      reden: tegenvoorstel.reden,
      tegenvoorstel,
      bezwaar: alsBezwaar,
    }
  }
  return {
    ...basis,
    soort: alsBezwaar ? 'bezwaar' : 'afwijzing',
    gewogen: false,
    bijdragen: null,
    score: null,
    reden: redenZonderVariant,
    tegenvoorstel: null,
    bezwaar: alsBezwaar,
  }
}

export function bepaalActorBeslissing(
  ruweInvoer: unknown,
  actorId: string,
  namensActorId: string = actorId,
): ActorBeslissing {
  const invoer = valideerInstemmingInvoer(ruweInvoer)
  actorVan(invoer, actorId)
  actorVan(invoer, namensActorId)
  if (!heeftGeldigeDelegatie(invoer.bestuur, namensActorId, actorId)) {
    throw new Validatiefout(
      'delegatie van ' + namensActorId + ' naar ' + actorId + ' valt buiten het mandaat',
    )
  }
  const rol = rolVanActor(invoer.voorstel, namensActorId)
  if (!rol) {
    throw new Validatiefout('actor ' + namensActorId + ' is geen betrokken beslisser of betrokkene')
  }

  const beoordeling = beoordelingVan(invoer.voorstel, namensActorId)
  const actor = actorVan(invoer, namensActorId)
  const basis = basisBeslissing(invoer, actorId, namensActorId, beoordeling)
  const alsBezwaar = rol === 'betrokkene'
  const conflict = heeftConflict(invoer.voorstel, beoordeling)
  const geblokkeerd = beoordeling.blokkades.length > 0

  if (conflict) {
    return {
      ...basis,
      soort: 'escalatie',
      gewogen: false,
      bijdragen: null,
      score: null,
      reden: 'Strijdige bevoegdheden gaan naar de afgesproken tafel '
        + invoer.bestuur.afgesprokenTafel
        + '. Escalatie is geen instemming.',
      tegenvoorstel: null,
      mandaatAanpasbaarDoor: sorteerTeksten(invoer.bestuur.mandaatAanpasbaarDoor),
      afgesprokenTafel: invoer.bestuur.afgesprokenTafel,
      bezwaar: false,
    }
  }

  if (geblokkeerd) {
    const beslissing = weigerOfStelVoor(
      invoer,
      {
        ...basis,
        mandaatAanpasbaarDoor: heeftOntbrekendMandaat(beoordeling.blokkades)
          ? sorteerTeksten(invoer.bestuur.mandaatAanpasbaarDoor)
          : null,
      },
      namensActorId,
      'Harde blokkade zonder aanvaardbare variant: ' + bronnenVanBlokkades(basis.blokkades)
        + '. Het geblokkeerde voorstel is niet gewogen.',
      alsBezwaar,
    )
    return {
      ...beslissing,
      gewogen: false,
      bijdragen: null,
      score: null,
    }
  }

  const gewogen = berekenGewogenScore(beoordeling.factorscores, actor.gewichten)
  if (gewogen.totaal >= 0) {
    return {
      ...basis,
      soort: 'instemming',
      gewogen: true,
      bijdragen: gewogen.bijdragen,
      score: gewogen.totaal,
      reden: gewogen.totaal === 0
        ? 'Score is gelijk aan de huidige werkwijze; de actor stemt in.'
        : 'Score is positief ten opzichte van de huidige werkwijze; de actor stemt in.',
      tegenvoorstel: null,
      bezwaar: false,
    }
  }

  const beslissing = weigerOfStelVoor(
    invoer,
    basis,
    namensActorId,
    'Negatieve score zonder aanvaardbare variant; de actor wijst af.',
    alsBezwaar,
  )
  return {
    ...beslissing,
    gewogen: true,
    bijdragen: gewogen.bijdragen,
    score: gewogen.totaal,
    reden: beslissing.tegenvoorstel
      ? beslissing.tegenvoorstel.reden
      : (alsBezwaar
        ? 'Negatieve score zonder aanvaardbare variant; het bezwaar is vastgelegd en is geen veto.'
        : 'Negatieve score zonder aanvaardbare variant; de actor wijst af.'),
  }
}

export function bepaalAlleActorBeslissingen(ruweInvoer: unknown): ActorBeslissing[] {
  const invoer = valideerInstemmingInvoer(ruweInvoer)
  const actorIds = uniekeTeksten([
    ...invoer.voorstel.uitvoerders,
    ...invoer.voorstel.middelenbeheerders,
    ...invoer.voorstel.betrokkenen,
  ])
  return actorIds
    .map(actorId => bepaalActorBeslissing(invoer, actorId))
    .sort((a, b) =>
      vergelijkTekst(a.namensActorId, b.namensActorId) || vergelijkTekst(a.actorId, b.actorId),
    )
}
