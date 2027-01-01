export type ExtraActie = 'geen' | 'opnieuw' | 'verversen'

export type Mechanismen = {
  correctieVertrektNiet: boolean
  oudBerichtOverschrijft: boolean
  taakBlijftBijVorigTeam: boolean
  correctieVertraagd: boolean
}

export type Wereld = {
  id: string
  mechanismen: Mechanismen
}

export type Rooster = {
  id: string
  teamVoorWissel: string
  teamNaWissel: string
}

export type Gesprek = {
  id: string
  tijdstip: number
}

export type Missie2Scenario = {
  versie: string
  tijdstippen: {
    eersteVerzending: number
    wijzigingNaGesprek: number
    opnieuwVersturen: number
    schermVerversen: number
    waarneming: number
    aankomstDirect: number
    aankomstVertraagd: number
    dienstwissel: number
    taakWaarneming: number
  }
  gesprekken: Gesprek[]
  acties: ExtraActie[]
  inhoud: {
    voorWijziging: string
    naWijziging: string
  }
  bestemming: {
    verzender: string
    ontvanger: string
    scherm: string
  }
  roosters: Rooster[]
  werelden: Wereld[]
}

export type ProefInvoer = {
  id: string
  tijdstip: number
  wereldId: string
  gesprekId: string
  actie: ExtraActie
  roosterId: string
  seed?: number
  buitenModel?: string
}

export type Omstandigheid = {
  wereldId: string
  gesprekId: string
  actie: ExtraActie
  roosterId: string
}

export type Beginstand = {
  scenarioVersie: string
  wereldId: string
  gesprekId: string
  gesprekTijd: number
  actie: ExtraActie
  roosterId: string
  teamVoorWissel: string
  teamNaWissel: string
  mechanismen: Mechanismen
  inhoudVoor: string
  inhoudNa: string
  seed: number | null
}

export type Gebeurtenis = {
  tijdstip: number
  soort: string
  versie: string
  bestemming: string
  inhoud: string
}

export type Bericht = {
  tijdstip: number
  aankomst: number
  versie: string
  inhoud: string
  bestemming: string
}

export type Uitkomst = {
  uit: Bericht[]
  in: Bericht[]
  scherm: string
  taakBij: string
  juisteTeam: string
  fout: boolean
}

export type Proef = {
  id: string
  tijdstip: number
  versie: string
  bestemming: string
  inhoud: string
  beginstand: Beginstand
  omstandigheden: Omstandigheid
  gebeurtenissen: Gebeurtenis[]
  uitkomst: Uitkomst
  buitenModel: string | null
  seed: number | null
}

export type Vergelijking = {
  status: 'onderscheidend' | 'gelijk' | 'onbeslist' | 'onbeoordeelbaar'
  gewijzigd: string[]
  ontbrekendeWaarneming: string | null
}

export type Beoordeling = {
  afgerond: boolean
  herhaaldeFout: boolean
  onderscheidendeVergelijking: boolean
  onverwachteCombinatie: boolean
  reproduceerbaar: boolean
  onbeslist: boolean
  onbeoordeelbaar: boolean
  ontbrekendeWaarneming: string | null
  bewaardeProeven: Proef[]
}

export type Uitkomstcel = {
  wereldId: string
  gesprekId: string
  actie: ExtraActie
  uit: string[]
  in: string[]
  scherm: string
  taakBij: string
}

function eis<T>(waarde: T | undefined, naam: string): T {
  if (waarde === undefined) throw new Error('Ontbrekende invoer: ' + naam)
  return waarde
}

function wereldVan(scenario: Missie2Scenario, id: string): Wereld {
  return eis(scenario.werelden.find(item => item.id === id), 'wereld ' + id)
}

function gesprekVan(scenario: Missie2Scenario, id: string): Gesprek {
  return eis(scenario.gesprekken.find(item => item.id === id), 'gesprek ' + id)
}

function roosterVan(scenario: Missie2Scenario, id: string): Rooster {
  return eis(scenario.roosters.find(item => item.id === id), 'rooster ' + id)
}

function kopieerMechanismen(bron: Mechanismen): Mechanismen {
  return {
    correctieVertrektNiet: bron.correctieVertrektNiet,
    oudBerichtOverschrijft: bron.oudBerichtOverschrijft,
    taakBlijftBijVorigTeam: bron.taakBlijftBijVorigTeam,
    correctieVertraagd: bron.correctieVertraagd,
  }
}

function bericht(
  tijdstip: number,
  aankomst: number,
  versie: string,
  inhoud: string,
  bestemming: string,
): Bericht {
  return { tijdstip, aankomst, versie, inhoud, bestemming }
}

function gebeurtenis(
  tijdstip: number,
  soort: string,
  versie: string,
  bestemming: string,
  inhoud: string,
): Gebeurtenis {
  return { tijdstip, soort, versie, bestemming, inhoud }
}

function verzamelBerichten(scenario: Missie2Scenario, begin: Beginstand): Bericht[] {
  const tijden = scenario.tijdstippen
  const wijziging = begin.gesprekTijd + tijden.wijzigingNaGesprek
  const eersteInhoud = wijziging <= tijden.eersteVerzending
    ? begin.inhoudNa
    : begin.inhoudVoor
  const eersteVersie = wijziging <= tijden.eersteVerzending ? 'na-wijziging' : 'voor-wijziging'
  const verzonden: Bericht[] = [
    bericht(
      tijden.eersteVerzending,
      tijden.eersteVerzending,
      eersteVersie,
      eersteInhoud,
      scenario.bestemming.ontvanger,
    ),
  ]
  const lateWijziging = wijziging > tijden.eersteVerzending
  if (lateWijziging && !begin.mechanismen.correctieVertrektNiet) {
    const aankomst = begin.mechanismen.correctieVertraagd
      ? tijden.aankomstVertraagd
      : tijden.aankomstDirect
    verzonden.push(bericht(
      wijziging,
      aankomst,
      'na-wijziging',
      begin.inhoudNa,
      scenario.bestemming.ontvanger,
    ))
  }
  if (begin.actie === 'opnieuw') {
    verzonden.push(bericht(
      tijden.opnieuwVersturen,
      tijden.opnieuwVersturen,
      'na-wijziging',
      begin.inhoudNa,
      scenario.bestemming.ontvanger,
    ))
  }
  return verzonden.sort((a, b) => a.tijdstip - b.tijdstip || a.aankomst - b.aankomst)
}

function zichtbaarScherm(
  scenario: Missie2Scenario,
  begin: Beginstand,
  ontvangen: Bericht[],
): string {
  const eerste = ontvangen[0]
  if (!eerste) return begin.inhoudVoor
  if (!begin.mechanismen.oudBerichtOverschrijft) {
    return ontvangen[ontvangen.length - 1]?.inhoud ?? eerste.inhoud
  }
  if (begin.actie === 'verversen') {
    const bijVerversen = ontvangen.filter(
      item => item.aankomst <= scenario.tijdstippen.schermVerversen,
    )
    return bijVerversen[bijVerversen.length - 1]?.inhoud ?? eerste.inhoud
  }
  return eerste.inhoud
}

function teamVoorClient(scenario: Missie2Scenario, begin: Beginstand): string {
  if (scenario.tijdstippen.taakWaarneming >= scenario.tijdstippen.dienstwissel) {
    return begin.teamNaWissel
  }
  return begin.teamVoorWissel
}

function aankomstVanTaakbericht(
  scenario: Missie2Scenario,
  verzonden: Bericht[],
): number {
  const updates = verzonden.filter(item => item.versie === 'na-wijziging')
  if (!updates.length) return scenario.tijdstippen.taakWaarneming + 1
  return Math.min(...updates.map(item => item.aankomst))
}

function wijsTaakToe(
  scenario: Missie2Scenario,
  begin: Beginstand,
  verzonden: Bericht[],
): string {
  const juiste = teamVoorClient(scenario, begin)
  const aankomst = aankomstVanTaakbericht(scenario, verzonden)
  const wissel = scenario.tijdstippen.dienstwissel
  if (aankomst < wissel) return juiste
  if (begin.mechanismen.taakBlijftBijVorigTeam) return begin.teamVoorWissel
  return juiste
}

function bouwGebeurtenissen(
  scenario: Missie2Scenario,
  begin: Beginstand,
  verzonden: Bericht[],
  ontvangen: Bericht[],
  scherm: string,
  taakBij: string,
): Gebeurtenis[] {
  const tijden = scenario.tijdstippen
  const wijziging = begin.gesprekTijd + tijden.wijzigingNaGesprek
  const lijst: Gebeurtenis[] = [
    gebeurtenis(begin.gesprekTijd, 'gesprek', scenario.versie, scenario.bestemming.verzender, begin.inhoudNa),
    gebeurtenis(wijziging, 'dossier', scenario.versie, scenario.bestemming.verzender, begin.inhoudNa),
  ]
  for (const item of verzonden) {
    lijst.push(gebeurtenis(item.tijdstip, 'verzonden', item.versie, item.bestemming, item.inhoud))
  }
  for (const item of ontvangen) {
    lijst.push(gebeurtenis(item.aankomst, 'ontvangen', item.versie, item.bestemming, item.inhoud))
  }
  if (begin.actie === 'verversen') {
    lijst.push(gebeurtenis(
      tijden.schermVerversen,
      'verversen',
      scenario.versie,
      scenario.bestemming.scherm,
      scherm,
    ))
  }
  lijst.push(gebeurtenis(tijden.dienstwissel, 'rooster', scenario.versie, taakBij, begin.roosterId))
  lijst.push(gebeurtenis(tijden.waarneming, 'scherm', scenario.versie, scenario.bestemming.scherm, scherm))
  lijst.push(gebeurtenis(tijden.taakWaarneming, 'taak', scenario.versie, taakBij, taakBij))
  return lijst.sort((a, b) => a.tijdstip - b.tijdstip || a.soort.localeCompare(b.soort))
}

function maakBeginstand(scenario: Missie2Scenario, invoer: ProefInvoer): Beginstand {
  const wereld = wereldVan(scenario, invoer.wereldId)
  const gesprek = gesprekVan(scenario, invoer.gesprekId)
  const rooster = roosterVan(scenario, invoer.roosterId)
  return {
    scenarioVersie: scenario.versie,
    wereldId: wereld.id,
    gesprekId: gesprek.id,
    gesprekTijd: gesprek.tijdstip,
    actie: invoer.actie,
    roosterId: rooster.id,
    teamVoorWissel: rooster.teamVoorWissel,
    teamNaWissel: rooster.teamNaWissel,
    mechanismen: kopieerMechanismen(wereld.mechanismen),
    inhoudVoor: scenario.inhoud.voorWijziging,
    inhoudNa: scenario.inhoud.naWijziging,
    seed: invoer.seed ?? null,
  }
}

export function voerProefUit(scenario: Missie2Scenario, invoer: ProefInvoer): Proef {
  const beginstand = maakBeginstand(scenario, invoer)
  const verzonden = verzamelBerichten(scenario, beginstand)
  const uit = verzonden.filter(item => item.tijdstip <= scenario.tijdstippen.waarneming)
  const ontvangen = uit.filter(item => item.aankomst <= scenario.tijdstippen.waarneming)
  const scherm = zichtbaarScherm(scenario, beginstand, ontvangen)
  const juisteTeam = teamVoorClient(scenario, beginstand)
  const taakBij = wijsTaakToe(scenario, beginstand, verzonden)
  const fout = scherm === beginstand.inhoudVoor || taakBij !== juisteTeam
  return {
    id: invoer.id,
    tijdstip: invoer.tijdstip,
    versie: scenario.versie,
    bestemming: scenario.bestemming.ontvanger,
    inhoud: scherm,
    beginstand,
    omstandigheden: {
      wereldId: invoer.wereldId,
      gesprekId: invoer.gesprekId,
      actie: invoer.actie,
      roosterId: invoer.roosterId,
    },
    gebeurtenissen: bouwGebeurtenissen(scenario, beginstand, uit, ontvangen, scherm, taakBij),
    uitkomst: { uit, in: ontvangen, scherm, taakBij, juisteTeam, fout },
    buitenModel: invoer.buitenModel ?? null,
    seed: invoer.seed ?? null,
  }
}

export function kopieerProef(proef: Proef): Proef {
  return {
    ...proef,
    beginstand: {
      ...proef.beginstand,
      mechanismen: kopieerMechanismen(proef.beginstand.mechanismen),
    },
    omstandigheden: { ...proef.omstandigheden },
    gebeurtenissen: proef.gebeurtenissen.map(item => ({ ...item })),
    uitkomst: {
      ...proef.uitkomst,
      uit: proef.uitkomst.uit.map(item => ({ ...item })),
      in: proef.uitkomst.in.map(item => ({ ...item })),
    },
  }
}

export function herhaalKopie(
  scenario: Missie2Scenario,
  oorsprong: Proef,
  wijziging: Partial<Omstandigheid>,
  nieuwId: string,
  tijdstip: number,
): { oorsprong: Proef; kopie: Proef } {
  const bewaard = kopieerProef(oorsprong)
  const kopie = voerProefUit(scenario, {
    id: nieuwId,
    tijdstip,
    wereldId: wijziging.wereldId ?? oorsprong.omstandigheden.wereldId,
    gesprekId: wijziging.gesprekId ?? oorsprong.omstandigheden.gesprekId,
    actie: wijziging.actie ?? oorsprong.omstandigheden.actie,
    roosterId: wijziging.roosterId ?? oorsprong.omstandigheden.roosterId,
    seed: oorsprong.seed ?? undefined,
    buitenModel: oorsprong.buitenModel ?? undefined,
  })
  return { oorsprong: bewaard, kopie }
}

function gewijzigdeOmstandigheden(a: Proef, b: Proef): string[] {
  const velden: (keyof Omstandigheid)[] = ['wereldId', 'gesprekId', 'actie', 'roosterId']
  return velden.filter(veld => a.omstandigheden[veld] !== b.omstandigheden[veld])
}

function zelfdeUitkomst(a: Proef, b: Proef): boolean {
  return a.uitkomst.scherm === b.uitkomst.scherm && a.uitkomst.taakBij === b.uitkomst.taakBij
}

export function vergelijkProeven(a: Proef, b: Proef): Vergelijking {
  if (a.buitenModel || b.buitenModel) {
    return {
      status: 'onbeoordeelbaar',
      gewijzigd: gewijzigdeOmstandigheden(a, b),
      ontbrekendeWaarneming: a.buitenModel ?? b.buitenModel,
    }
  }
  const gewijzigd = gewijzigdeOmstandigheden(a, b)
  if (gewijzigd.length > 1) {
    return { status: 'onbeslist', gewijzigd, ontbrekendeWaarneming: null }
  }
  if (gewijzigd.length === 1 && !zelfdeUitkomst(a, b)) {
    return { status: 'onderscheidend', gewijzigd, ontbrekendeWaarneming: null }
  }
  return { status: 'gelijk', gewijzigd, ontbrekendeWaarneming: null }
}

function zelfdeOmstandigheden(a: Proef, b: Proef): boolean {
  return gewijzigdeOmstandigheden(a, b).length === 0
}

function aantalActieveMechanismen(proef: Proef): number {
  const m = proef.beginstand.mechanismen
  return [m.correctieVertrektNiet, m.oudBerichtOverschrijft, m.taakBlijftBijVorigTeam, m.correctieVertraagd]
    .filter(Boolean).length
}

export function beoordeelMissie2(proeven: Proef[]): Beoordeling {
  const bewaardeProeven = proeven.map(kopieerProef)
  const buiten = bewaardeProeven.find(proef => proef.buitenModel)
  if (buiten) {
    return {
      afgerond: false,
      herhaaldeFout: false,
      onderscheidendeVergelijking: false,
      onverwachteCombinatie: false,
      reproduceerbaar: false,
      onbeslist: false,
      onbeoordeelbaar: true,
      ontbrekendeWaarneming: buiten.buitenModel,
      bewaardeProeven,
    }
  }

  let herhaaldeFout = false
  let onderscheidendeVergelijking = false
  let onbeslist = false
  let onverwachteCombinatie = false
  let reproduceerbaar = false

  for (let i = 0; i < bewaardeProeven.length; i++) {
    const links = bewaardeProeven[i]
    if (!links) continue
    for (let j = i + 1; j < bewaardeProeven.length; j++) {
      const rechts = bewaardeProeven[j]
      if (!rechts) continue
      if (zelfdeOmstandigheden(links, rechts) && links.uitkomst.fout && rechts.uitkomst.fout) {
        herhaaldeFout = true
        if (aantalActieveMechanismen(links) > 1) {
          onverwachteCombinatie = true
          reproduceerbaar = zelfdeUitkomst(links, rechts)
        }
      }
      const vergelijking = vergelijkProeven(links, rechts)
      if (vergelijking.status === 'onderscheidend') onderscheidendeVergelijking = true
      if (vergelijking.status === 'onbeslist') onbeslist = true
    }
  }

  const viaVergelijking = herhaaldeFout && onderscheidendeVergelijking
  const viaCombinatie = onverwachteCombinatie && reproduceerbaar && herhaaldeFout
  return {
    afgerond: viaVergelijking || viaCombinatie,
    herhaaldeFout,
    onderscheidendeVergelijking,
    onverwachteCombinatie,
    reproduceerbaar,
    onbeslist,
    onbeoordeelbaar: false,
    ontbrekendeWaarneming: null,
    bewaardeProeven,
  }
}

export function berekenUitkomstcellen(
  scenario: Missie2Scenario,
  roosterId: string,
  tijdstip: number,
): Uitkomstcel[] {
  const cellen: Uitkomstcel[] = []
  for (const wereld of scenario.werelden) {
    for (const gesprek of scenario.gesprekken) {
      for (const actie of scenario.acties) {
        const proef = voerProefUit(scenario, {
          id: [wereld.id, gesprek.id, actie].join(':'),
          tijdstip,
          wereldId: wereld.id,
          gesprekId: gesprek.id,
          actie,
          roosterId,
        })
        cellen.push({
          wereldId: wereld.id,
          gesprekId: gesprek.id,
          actie,
          uit: proef.uitkomst.uit.map(item => item.inhoud),
          in: proef.uitkomst.in.map(item => item.inhoud),
          scherm: proef.uitkomst.scherm,
          taakBij: proef.uitkomst.taakBij,
        })
      }
    }
  }
  return cellen
}

export function herhaalKeuze(
  scenario: Missie2Scenario,
  invoer: ProefInvoer,
): { eerste: Proef; tweede: Proef } {
  return {
    eerste: voerProefUit(scenario, invoer),
    tweede: voerProefUit(scenario, { ...invoer }),
  }
}
