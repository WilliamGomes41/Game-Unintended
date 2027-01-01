import {
  Validatiefout,
  heeftGeldigeDelegatie,
  sorteerInstemmingen,
  sorteerTeksten,
  uniekeTeksten,
  valideerInstemmingInvoer,
  vereisteBeslisserIds,
  vergelijkTekst,
  type ActorBeslissing,
  type Afspraak,
  type GezamenlijkeBeslissing,
  type Instemming,
  type InstemmingInvoer,
} from '../domain/instemming'

function sorteerBeslissingen(beslissingen: readonly ActorBeslissing[]): ActorBeslissing[] {
  return [...beslissingen].sort((a, b) =>
    vergelijkTekst(a.namensActorId, b.namensActorId) || vergelijkTekst(a.actorId, b.actorId),
  )
}

function leesBeslissingen(waarde: unknown): ActorBeslissing[] {
  if (!Array.isArray(waarde)) throw new Validatiefout('ongeldige lijst individuele beslissingen')
  return waarde.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      throw new Validatiefout('ongeldige individuele beslissing ' + index)
    }
    const beslissing = item as ActorBeslissing
    if (typeof beslissing.actorId !== 'string' || typeof beslissing.namensActorId !== 'string') {
      throw new Validatiefout('individuele beslissing mist actorId of namensActorId')
    }
    if (typeof beslissing.versieId !== 'string' || typeof beslissing.voorstelId !== 'string') {
      throw new Validatiefout('individuele beslissing mist voorstelId of versieId')
    }
    if (typeof beslissing.soort !== 'string' || typeof beslissing.spelregelVersie !== 'string') {
      throw new Validatiefout('individuele beslissing mist soort of spelregelVersie')
    }
    return beslissing
  })
}

function instemmingVan(beslissing: ActorBeslissing): Instemming {
  return {
    actorId: beslissing.actorId,
    namensActorId: beslissing.namensActorId,
    voorstelId: beslissing.voorstelId,
    versieId: beslissing.versieId,
  }
}

function teltAlsInstemming(
  invoer: InstemmingInvoer,
  beslissing: ActorBeslissing,
  vereisteActorId: string,
): boolean {
  if (beslissing.soort !== 'instemming') return false
  if (beslissing.namensActorId !== vereisteActorId) return false
  if (beslissing.voorstelId !== invoer.voorstel.voorstelId) return false
  if (beslissing.versieId !== invoer.voorstel.versieId) return false
  if (beslissing.spelregelVersie !== invoer.spelregelVersie) return false
  return heeftGeldigeDelegatie(invoer.bestuur, beslissing.namensActorId, beslissing.actorId)
}

function kopieerAfspraak(afspraak: Afspraak | null): Afspraak | null {
  if (!afspraak) return null
  return {
    voorstelId: afspraak.voorstelId,
    versieId: afspraak.versieId,
    ingestemdDoor: sorteerInstemmingen(afspraak.ingestemdDoor),
    geldtVanaf: afspraak.geldtVanaf,
    herzienDoor: sorteerTeksten(afspraak.herzienDoor),
  }
}

function heeftEscalatie(invoer: InstemmingInvoer, beslissingen: readonly ActorBeslissing[]): boolean {
  if (invoer.voorstel.strijdigeBevoegdheden.length > 0) return true
  return beslissingen.some(beslissing => beslissing.soort === 'escalatie')
}

export function bepaalVereisteBeslissers(ruweInvoer: unknown): string[] {
  const invoer = valideerInstemmingInvoer(ruweInvoer)
  return vereisteBeslisserIds(invoer.voorstel)
}

export function bepaalGezamenlijkeBeslissing(
  ruweInvoer: unknown,
  ruweBeslissingen: unknown,
): GezamenlijkeBeslissing {
  const invoer = valideerInstemmingInvoer(ruweInvoer)
  const beslissingen = sorteerBeslissingen(leesBeslissingen(ruweBeslissingen))
  const vereisteBeslissers = vereisteBeslisserIds(invoer.voorstel)
  const bezwaren = beslissingen.filter(beslissing =>
    beslissing.bezwaar || beslissing.soort === 'bezwaar',
  )
  const bestuur = {
    afgesprokenTafel: invoer.bestuur.afgesprokenTafel,
    mandaatAanpasbaarDoor: sorteerTeksten(invoer.bestuur.mandaatAanpasbaarDoor),
    gezamenlijkToezicht: sorteerTeksten(invoer.bestuur.gezamenlijkToezicht),
  }
  const basis = {
    spelregelVersie: invoer.spelregelVersie,
    voorstelId: invoer.voorstel.voorstelId,
    versieId: invoer.voorstel.versieId,
    vereisteBeslissers,
    individueleBeslissingen: beslissingen,
    bezwaren,
    bestuur,
  }

  if (heeftEscalatie(invoer, beslissingen)) {
    return {
      ...basis,
      actief: false,
      reden: 'Strijdige bevoegdheden gaan naar de afgesproken tafel '
        + invoer.bestuur.afgesprokenTafel
        + '. De afspraak blijft inactief tot een bevoegd besluit. Escalatie is geen instemming.',
      afspraak: null,
      geldendeAfspraak: kopieerAfspraak(invoer.bestaandeAfspraak),
      escalatie: {
        afgesprokenTafel: invoer.bestuur.afgesprokenTafel,
        mandaatAanpasbaarDoor: sorteerTeksten(invoer.bestuur.mandaatAanpasbaarDoor),
      },
    }
  }

  const ingestemdDoor: Instemming[] = []
  const ontbrekend: string[] = []
  for (const vereiste of vereisteBeslissers) {
    const instemming = beslissingen.find(beslissing => teltAlsInstemming(invoer, beslissing, vereiste))
    if (!instemming) {
      ontbrekend.push(vereiste)
      continue
    }
    ingestemdDoor.push(instemmingVan(instemming))
  }

  const versies = uniekeTeksten(
    beslissingen
      .filter(beslissing => beslissing.soort === 'instemming')
      .map(beslissing => beslissing.versieId),
  )
  if (versies.length > 1) {
    return {
      ...basis,
      actief: false,
      reden: 'Instemmingen zijn over verschillende versies verdeeld; de afspraak wordt niet actief.',
      afspraak: null,
      geldendeAfspraak: kopieerAfspraak(invoer.bestaandeAfspraak),
      escalatie: null,
    }
  }

  if (vereisteBeslissers.length === 0) {
    return {
      ...basis,
      actief: false,
      reden: 'Er zijn geen vereiste beslissers; de afspraak wordt niet actief.',
      afspraak: null,
      geldendeAfspraak: kopieerAfspraak(invoer.bestaandeAfspraak),
      escalatie: null,
    }
  }

  if (ontbrekend.length > 0) {
    const tegenvoorstellen = beslissingen.filter(beslissing => beslissing.soort === 'tegenvoorstel')
    const reden = tegenvoorstellen.length > 0
      ? 'Niet alle vereiste beslissers hebben dezelfde versie aanvaard. Een tegenvoorstel wijzigt de bestaande afspraak niet; de huidige werkwijze blijft gelden.'
      : 'Niet alle vereiste beslissers hebben dezelfde versie aanvaard: ' + ontbrekend.join(', ') + '.'
    return {
      ...basis,
      actief: false,
      reden,
      afspraak: null,
      geldendeAfspraak: kopieerAfspraak(invoer.bestaandeAfspraak),
      escalatie: null,
    }
  }

  const afspraak: Afspraak = {
    voorstelId: invoer.voorstel.voorstelId,
    versieId: invoer.voorstel.versieId,
    ingestemdDoor: sorteerInstemmingen(ingestemdDoor),
    geldtVanaf: invoer.voorstel.geldtVanaf,
    herzienDoor: sorteerTeksten(invoer.voorstel.herzienDoor),
  }
  return {
    ...basis,
    actief: true,
    reden: 'Alle vereiste beslissers hebben dezelfde versie aanvaard. De afspraak is actief vanaf '
      + String(afspraak.geldtVanaf)
      + ' en mag worden herzien door '
      + afspraak.herzienDoor.join(', ')
      + '.',
    afspraak,
    geldendeAfspraak: afspraak,
    escalatie: null,
  }
}
