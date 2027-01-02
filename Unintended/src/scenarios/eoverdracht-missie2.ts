/**
 * Scenario eOverdracht missie 2.
 *
 * Tijdweergave: de motor gebruikt getallen. Kloktijden staan hier als minuten na middernacht, bijvoorbeeld 13.10 als 790. Dat is een weergave, geen nieuwe inhoud.
 *
 * Ontbrekende bronwaarden blijven open tot de eigenaar ze invult. Een open
 * waarde is geen standaardwaarde en telt niet als nul of als neutraal.
 *
 * Bron per waarde: Linear of besluit eigenaar 2027-01-02. Zie `bronnen`.
 */

export const ONTBREKEND = 'ontbreekt' as const

export const BRON_LINEAR = 'Linear' as const
export const BRON_BESLUIT_EIGENAAR = 'besluit eigenaar 2027-01-02' as const

export type Bronvermelding = typeof BRON_LINEAR | typeof BRON_BESLUIT_EIGENAAR

export type Ontbrekend = {
  readonly status: typeof ONTBREKEND
  readonly vraag: string
}

export function isOntbrekend(waarde: unknown): waarde is Ontbrekend {
  return typeof waarde === 'object'
    && waarde !== null
    && (waarde as Ontbrekend).status === ONTBREKEND
}

export type ExtraActie = 'geen' | 'opnieuw' | 'verversen'

export type WereldId = 'N' | 'D' | 'S'

export type LogkaartId = '1' | '2' | '3' | '4' | '5' | '6'

export type SchermkaartId = 'M' | 'A'

export type Adresstand = 'oud' | 'nieuw'

export type Kloktijd = {
  readonly klok: string
  readonly minutenNaMiddernacht: number
}

export type Logbericht = {
  readonly tijdstip: Kloktijd
  readonly inhoud: string
}

export type UitkomstcelBron = {
  readonly evaBelt: Kloktijd
  readonly extraActie: ExtraActie
  readonly uit: Record<WereldId, LogkaartId>
  readonly in: Record<WereldId, LogkaartId>
  readonly scherm: Record<WereldId, SchermkaartId>
}

export type VoorspelUitkomst = {
  readonly laatstVerzondenAdres: Adresstand
  readonly laatstOntvangenAdres: Adresstand
  readonly getoondAdres: Adresstand
}

const vraagFactorscores: Ontbrekend = {
  status: ONTBREKEND,
  vraag: 'Factorscores per actor staan niet in de bronnen.',
}

const vraagPersoonlijkeGewichten: Ontbrekend = {
  status: ONTBREKEND,
  vraag: 'Persoonlijke gewichten per actor staan niet in de bronnen.',
}

function tijd(klok: string, minutenNaMiddernacht: number): Kloktijd {
  return { klok, minutenNaMiddernacht }
}

export const eoverdrachtMissie2 = {
  versie: 'eoverdracht-missie-2',
  tijdweergave: 'minuten-na-middernacht',
  missie: {
    nummer: 2,
    opdracht: 'Reproduceer het verschil en sluit een andere oorzaak uit.',
    oefendossierDoor: 'Noor',
    testsessie: {
      duurDagen: 3,
      aantalVarianten: 3,
      beschikbaarheid: 'De ziekenhuisbeheerder heeft deze week één testsessie van drie dagen vrij.',
      extraSessie: 'Een extra sessie schuift door naar de week waarin het ontwikkelvenster vervalt.',
    },
    voorwaardeDoorgaan: 'Een herhaalde fout én een onderscheidende vergelijking openen de regiotafel.',
  },
  tijdlijn: [
    {
      tijdstip: tijd('12.30', 750),
      tekst: 'Sophie bespreekt het ontslag met mevrouw De Wit en noteert de afspraak met Eva.',
    },
    {
      tijdstip: tijd('13.10', 790),
      tekst: 'Sophie verstuurt de overdracht.',
    },
    {
      tijdstip: tijd('13.25', 805),
      tekst: 'Eva belt de afdeling. Ze kan pas vanavond komen. Sophie neemt de wijziging aan.',
    },
    {
      tijdstip: tijd('13.30', 810),
      tekst: 'Sophie past de afspraak aan in het ziekenhuisdossier.',
    },
    {
      tijdstip: tijd('13.38', 818),
      tekst: 'Karim ververst het scherm handmatig.',
    },
    {
      tijdstip: tijd('13.40', 820),
      tekst: 'Karim opent zijn tablet om het huisbezoek voor te bereiden.',
    },
    {
      tijdstip: tijd('14.00', 840),
      tekst: 'Karim vertrekt.',
    },
  ],
  inhoud: {
    voorWijziging: 'Eva komt vanmiddag.',
    naWijziging: 'Eva komt vanavond.',
  },
  tijdstippen: {
    gesprekOntslag: tijd('12.30', 750),
    vroegeOproep: tijd('12.55', 775),
    wijzigingNaVroegeOproep: tijd('13.00', 780),
    eersteVerzending: tijd('13.10', 790),
    lateOproep: tijd('13.25', 805),
    wijzigingNaLateOproep: tijd('13.30', 810),
    opnieuwVersturen: tijd('13.35', 815),
    schermVerversen: tijd('13.38', 818),
    waarneming: tijd('13.40', 820),
    vertrekKarim: tijd('14.00', 840),
    aankomstVertraagd: tijd('14.05', 845),
    aankomstDirect: tijd('13.30', 810),
    wijzigingNaGesprekMinuten: 5,
    transferbalieSluit: tijd('16.55', 1015),
    nieuweWijzigingBinnengekomen: tijd('16.59', 1019),
    dienstwissel: tijd('17.00', 1020),
    controleWerkvoorraad: tijd('17.05', 1025),
    taakWaarneming: tijd('17.05', 1025),
    controleOnbevestigdeTaken: tijd('17.15', 1035),
  },
  genoemdeTijdenBuitenAc7: [
    {
      tijdstip: tijd('17.15', 1035),
      tekst: 'controle op onbevestigde taken',
      hoortBijAc7: false,
    },
  ],
  gesprekken: [
    { id: 'vroeg-12.55', tijdstip: tijd('12.55', 775) },
    { id: 'laat-13.25', tijdstip: tijd('13.25', 805) },
  ],
  acties: ['geen', 'opnieuw', 'verversen'] as const,
  werelden: [
    {
      id: 'N' as const,
      naam: 'Geen nieuw bericht',
      omschrijving: 'Het ziekenhuis verstuurt alleen op verzoek opnieuw. Nieuwe berichten verschijnen direct op de tablet.',
      mechanismen: {
        correctieVertrektNiet: true,
        oudBerichtOverschrijft: false,
        correctieVertraagd: false,
        taakBlijftBijVorigTeam: false,
      },
    },
    {
      id: 'D' as const,
      naam: 'Vertraagde correctie',
      omschrijving: 'De automatische correctie van 13.30 komt pas om 14.05 aan. Een handmatig bericht komt wel direct aan.',
      mechanismen: {
        correctieVertrektNiet: false,
        oudBerichtOverschrijft: false,
        correctieVertraagd: true,
        taakBlijftBijVorigTeam: false,
      },
    },
    {
      id: 'S' as const,
      naam: 'Oud scherm',
      omschrijving: 'De correctie komt direct aan. De tablet houdt de eerste versie vast tot Karim ververst, ook bij opnieuw versturen.',
      mechanismen: {
        correctieVertrektNiet: false,
        oudBerichtOverschrijft: true,
        correctieVertraagd: false,
        taakBlijftBijVorigTeam: false,
      },
    },
  ],
  digitaleMissie2: {
    speelbareWerelden: ['N', 'D', 'S'] as const,
    besluit: 'De speler krijgt in de digitale missie 2 alle drie de werelden: N, D en S.',
  },
  logkaarten: {
    '1': [{ tijdstip: tijd('13.10', 790), inhoud: 'Eva komt vanmiddag.' }],
    '2': [
      { tijdstip: tijd('13.10', 790), inhoud: 'Eva komt vanmiddag.' },
      { tijdstip: tijd('13.30', 810), inhoud: 'Eva komt vanavond.' },
    ],
    '3': [
      { tijdstip: tijd('13.10', 790), inhoud: 'Eva komt vanmiddag.' },
      { tijdstip: tijd('13.35', 815), inhoud: 'Eva komt vanavond.' },
    ],
    '4': [
      { tijdstip: tijd('13.10', 790), inhoud: 'Eva komt vanmiddag.' },
      { tijdstip: tijd('13.30', 810), inhoud: 'Eva komt vanavond.' },
      { tijdstip: tijd('13.35', 815), inhoud: 'Eva komt vanavond.' },
    ],
    '5': [{ tijdstip: tijd('13.10', 790), inhoud: 'Eva komt vanavond.' }],
    '6': [
      { tijdstip: tijd('13.10', 790), inhoud: 'Eva komt vanavond.' },
      { tijdstip: tijd('13.35', 815), inhoud: 'Eva komt vanavond.' },
    ],
  } satisfies Record<LogkaartId, readonly Logbericht[]>,
  schermkaarten: {
    M: { tijdstip: tijd('13.40', 820), inhoud: 'Eva komt vanmiddag.', betekenis: 'vanmiddag' },
    A: { tijdstip: tijd('13.40', 820), inhoud: 'Eva komt vanavond.', betekenis: 'vanavond' },
  },
  uitkomstentabel: [
    {
      evaBelt: tijd('13.25', 805),
      extraActie: 'geen',
      uit: { N: '1', D: '2', S: '2' },
      in: { N: '1', D: '1', S: '2' },
      scherm: { N: 'M', D: 'M', S: 'M' },
    },
    {
      evaBelt: tijd('13.25', 805),
      extraActie: 'opnieuw',
      uit: { N: '3', D: '4', S: '4' },
      in: { N: '3', D: '3', S: '4' },
      scherm: { N: 'A', D: 'A', S: 'M' },
    },
    {
      evaBelt: tijd('13.25', 805),
      extraActie: 'verversen',
      uit: { N: '1', D: '2', S: '2' },
      in: { N: '1', D: '1', S: '2' },
      scherm: { N: 'M', D: 'M', S: 'A' },
    },
    {
      evaBelt: tijd('12.55', 775),
      extraActie: 'geen',
      uit: { N: '5', D: '5', S: '5' },
      in: { N: '5', D: '5', S: '5' },
      scherm: { N: 'A', D: 'A', S: 'A' },
    },
    {
      evaBelt: tijd('12.55', 775),
      extraActie: 'opnieuw',
      uit: { N: '6', D: '6', S: '6' },
      in: { N: '6', D: '6', S: '6' },
      scherm: { N: 'A', D: 'A', S: 'A' },
    },
    {
      evaBelt: tijd('12.55', 775),
      extraActie: 'verversen',
      uit: { N: '5', D: '5', S: '5' },
      in: { N: '5', D: '5', S: '5' },
      scherm: { N: 'A', D: 'A', S: 'A' },
    },
  ] as const satisfies readonly UitkomstcelBron[],
  uitkomsttoelichting: {
    schermM: 'M betekent vanmiddag',
    schermA: 'A betekent vanavond',
    logtijden: 'Alle logtijden zijn tijden van verzending.',
    inBetekenis: 'IN toont welke van die berichten om 13.40 zijn aangekomen.',
    vroegeOproep: 'Bij een vroege oproep wijzigt Sophie de afspraak al om 13.00. Er volgt dan geen automatische correctie na 13.10.',
  },
  bewijsregel: {
    geldigeReconstructie: 'Een geldige reconstructie bevat het oorspronkelijke verschil bij de late oproep zonder extra actie, plus een vergelijking waarin de speler één instelling wijzigt.',
    logboekkeuze: 'De keuze van het logboek is een meting en telt niet als wijziging.',
    missieGehaald: 'De missie is gehaald als de speler de fout toont, de vergelijking maakt en met een gezien spoor onderbouwt waarom een andere verklaring afvalt.',
    gedeeltelijkeDiagnose: 'Blijven er twee mogelijkheden, dan telt een juiste afbakening met een concrete vervolgmeting. Noteer dit als gedeeltelijke diagnose.',
    losseGok: 'Een losse gok telt niet.',
  },
  voorspelcasussen: [
    {
      id: 'A' as const,
      tekst: 'De wijkzorg kreeg om 09.00 uur het oude adres. Om 09.10 uur corrigeert Sophie het adres. Om 09.15 uur ververst Karim de tablet. Hij kijkt om 09.20 uur. De automatische correctie zou bij vertraging pas om 09.45 uur aankomen.',
      eersteVerzending: tijd('09.00', 540),
      correctie: tijd('09.10', 550),
      verversen: tijd('09.15', 555),
      opnieuwVersturen: null,
      waarneming: tijd('09.20', 560),
      aankomstVertraagd: tijd('09.45', 585),
      kijktZonderVerversen: false,
      uitkomsten: {
        N: { laatstVerzondenAdres: 'oud', laatstOntvangenAdres: 'oud', getoondAdres: 'oud' },
        D: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'oud', getoondAdres: 'oud' },
        S: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'nieuw' },
      },
    },
    {
      id: 'B' as const,
      tekst: 'De wijkzorg kreeg om 11.00 uur het oude adres. Om 11.10 uur corrigeert Sophie het adres. Om 11.15 uur verstuurt ze handmatig opnieuw. Karim kijkt om 11.20 uur zonder verversen. De automatische correctie zou bij vertraging pas om 11.45 uur aankomen.',
      eersteVerzending: tijd('11.00', 660),
      correctie: tijd('11.10', 670),
      verversen: null,
      opnieuwVersturen: tijd('11.15', 675),
      waarneming: tijd('11.20', 680),
      aankomstVertraagd: tijd('11.45', 705),
      kijktZonderVerversen: true,
      uitkomsten: {
        N: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'nieuw' },
        D: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'nieuw' },
        S: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'oud' },
      },
    },
    {
      id: 'C' as const,
      tekst: 'De wijkzorg kreeg om 15.00 uur het oude adres. Sophie corrigeert het adres om 15.10 uur. De automatische correctie zou bij vertraging pas om 15.45 uur aankomen. Karim kijkt om 15.50 uur zonder verversen. Sophie stuurt niets handmatig na.',
      eersteVerzending: tijd('15.00', 900),
      correctie: tijd('15.10', 910),
      verversen: null,
      opnieuwVersturen: null,
      waarneming: tijd('15.50', 950),
      aankomstVertraagd: tijd('15.45', 945),
      kijktZonderVerversen: true,
      uitkomsten: {
        N: { laatstVerzondenAdres: 'oud', laatstOntvangenAdres: 'oud', getoondAdres: 'oud' },
        D: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'nieuw' },
        S: { laatstVerzondenAdres: 'nieuw', laatstOntvangenAdres: 'nieuw', getoondAdres: 'oud' },
      },
    },
  ],
  ac7: {
    kolommen: ['Dienstwissel', 'Nieuw team', 'Vertraging', 'Taak komt bij'] as const,
    rijen: [
      { id: 'Start', dienstwissel: true, nieuwTeam: true, vertraging: true, taakKomtBij: 'Oud team' },
      { id: 'Proef A', dienstwissel: false, nieuwTeam: true, vertraging: true, taakKomtBij: 'Juiste team' },
      { id: 'Proef B', dienstwissel: true, nieuwTeam: false, vertraging: true, taakKomtBij: 'Juiste team' },
      { id: 'Proef C', dienstwissel: true, nieuwTeam: true, vertraging: false, taakKomtBij: 'Juiste team' },
      { id: 'Controle', dienstwissel: true, nieuwTeam: true, vertraging: true, taakKomtBij: 'Oud team' },
    ],
    toelichting: 'In deze beginstand verdwijnt de fout als één van de drie omstandigheden wegvalt. Geen van de drie is daarmee afzonderlijk als voldoende oorzaak aangetoond. Houd de overige gebeurtenissen gelijk. Verandert ook de bezetting, dan markeert de motor de vergelijking als onbeslist. Een effect buiten het model blijft onbeoordeelbaar.',
    transferbalieSluit: tijd('16.55', 1015),
    nieuweWijzigingBinnengekomen: tijd('16.59', 1019),
    dienstwissel: tijd('17.00', 1020),
    controleWerkvoorraad: tijd('17.05', 1025),
    taakWaarneming: tijd('17.05', 1025),
    controleOnbevestigdeTaken: tijd('17.15', 1035),
    aankomstDirect: tijd('16.59', 1019),
    aankomstVertraagdVolgorde: 'op of na de dienstwissel, nadat de cliënt van wijkteam is gewisseld',
    gebruiktFouttoestand: true,
  },
  betrokkenen: {
    zelfstandigReagerend: ['Sophie', 'Karim', 'Noor', 'Aïsha'] as const,
    dossiersystemen: {
      ziekenhuisdossier: 'Mediora',
      wijkzorgdossier: 'Carevia',
    },
    aantalDossiersystemen: 2,
    clienten: 1,
    rollen: [
      { naam: 'Sophie', rol: 'transferverpleegkundige' },
      { naam: 'Karim', rol: 'wijkverpleegkundige' },
      { naam: 'Aïsha', rol: 'teamleider wijkzorg' },
      { naam: 'Noor', rol: 'verpleegkundig informaticus' },
      { naam: 'Eva', rol: 'dochter en mantelzorger' },
      { naam: 'mevrouw De Wit', rol: 'cliënt' },
    ],
    fictief: true,
  },
  organisaties: {
    ziekenhuis: 'Stadshospitaal Middenwaard',
    vvt: 'Stichting Zorg aan de Waard',
  },
  teams: {
    verzendend: 'Transferteam Middenwaard',
    ontvangend: 'Wijkteam Noord',
    alternatief: 'Wijkteam Zuid',
  },
  diensten: {
    overdag: 'Dagdienst',
    avond: 'Avonddienst',
  },
  roosters: [
    {
      id: 'wijkteams',
      teamVoorWissel: 'Wijkteam Noord',
      teamNaWissel: 'Wijkteam Zuid',
    },
  ],
  bestemming: {
    verzender: 'Mediora',
    ontvanger: 'Carevia',
    scherm: 'Carevia',
  },
  overdracht: {
    normaal: {
      taakBlijftBijVorigTeam: false,
      omschrijving: 'Normale overdracht: de taak volgt het verantwoordelijke team.',
    },
    fout: {
      taakBlijftBijVorigTeam: true,
      omschrijving: 'Foutscenario: de taak blijft gekoppeld aan het vorige team.',
    },
  },
  gedragsregels: {
    controleWerkvoorraadApartVanWaarneming: {
      controleWerkvoorraad: tijd('17.05', 1025),
      daadwerkelijkeWaarnemingApart: true,
      tekst: 'Controle werkvoorraad en daadwerkelijke waarneming van de taak zijn aparte gebeurtenissen: als de taak verkeerd is toegewezen ziet de avonddienst haar om 17.05 mogelijk niet.',
    },
    controleOnbevestigdeTaken: {
      tijdstip: tijd('17.15', 1035),
      tekst: 'Controle op onbevestigde taken om 17.15.',
    },
    handmatigeHerverdeling: {
      tekst: 'Een bevoegde medewerker kan de taak overdragen.',
    },
    structureleOplossing: {
      tekst: 'Correcte automatische herroutering na succesvolle beproeving.',
    },
    bevestigingOntvangendePartij: {
      vereist: true,
      tekst: 'Een taak geldt pas als overgenomen wanneer de ontvangende partij de verantwoordelijkheid daadwerkelijk heeft bevestigd.',
    },
  },
  gewichten: {
    basis: [
      { factor: 'kwaliteit en continuïteit van zorg', percentage: 30 },
      { factor: 'werkbelasting', percentage: 25 },
      { factor: 'professionele autonomie', percentage: 15 },
      { factor: 'verdeling van lasten en baten', percentage: 15 },
      { factor: 'vertrouwen op basis van eerdere ervaringen', percentage: 15 },
    ],
    factorscoresBereik: { min: -100, max: 100 },
    instemmingVanaf: 0,
    persoonlijkeGewichtenPerActor: vraagPersoonlijkeGewichten,
    factorscoresPerActor: vraagFactorscores,
  },
  planning: {
    projectweken: 12,
    klokregel: 'eerst plannen, dan uitvoeren. Inplannen laat de tijd niet lopen.',
    acties: [
      { naam: 'Bestaande sporen bekijken', duur: 'direct', bezetting: 'niemand bezet' },
      { naam: 'Een dienst observeren', duurWerkdagen: 2, bezetting: 'een verpleegkundige' },
      { naam: 'De technische oorzaak onderzoeken', duurWerkdagen: 4, bezetting: 'Noor' },
      { naam: 'Testsessie met drie varianten', duurWerkdagen: 3, bezetting: 'beide beheerders en de diensten' },
      { naam: 'Onderzoek door de leverancier', duurWerkdagen: 7, bezetting: 'Elias' },
    ],
    reserveringElias: {
      tot: 'vrijdag in week 3',
      plekVrij: 'week zes',
      daarnaRuimte: 'week tien',
      tekst: 'tot vrijdag in week 3 blijft een plek in week zes vrij, daarna is er pas ruimte in week tien.',
    },
  },
  bronnen: {
    'tijdstippen.gesprekOntslag': BRON_LINEAR,
    'tijdstippen.vroegeOproep': BRON_LINEAR,
    'tijdstippen.wijzigingNaVroegeOproep': BRON_LINEAR,
    'tijdstippen.eersteVerzending': BRON_LINEAR,
    'tijdstippen.lateOproep': BRON_LINEAR,
    'tijdstippen.wijzigingNaLateOproep': BRON_LINEAR,
    'tijdstippen.opnieuwVersturen': BRON_LINEAR,
    'tijdstippen.schermVerversen': BRON_BESLUIT_EIGENAAR,
    'tijdstippen.waarneming': BRON_LINEAR,
    'tijdstippen.vertrekKarim': BRON_LINEAR,
    'tijdstippen.aankomstVertraagd': BRON_LINEAR,
    'tijdstippen.aankomstDirect': BRON_LINEAR,
    'tijdstippen.wijzigingNaGesprekMinuten': BRON_LINEAR,
    'tijdstippen.transferbalieSluit': BRON_LINEAR,
    'tijdstippen.nieuweWijzigingBinnengekomen': BRON_LINEAR,
    'tijdstippen.dienstwissel': BRON_LINEAR,
    'tijdstippen.controleWerkvoorraad': BRON_BESLUIT_EIGENAAR,
    'tijdstippen.taakWaarneming': BRON_BESLUIT_EIGENAAR,
    'tijdstippen.controleOnbevestigdeTaken': BRON_BESLUIT_EIGENAAR,
    'tijdlijn.schermVerversen': BRON_BESLUIT_EIGENAAR,
    'organisaties.ziekenhuis': BRON_BESLUIT_EIGENAAR,
    'organisaties.vvt': BRON_BESLUIT_EIGENAAR,
    'betrokkenen.dossiersystemen.ziekenhuisdossier': BRON_BESLUIT_EIGENAAR,
    'betrokkenen.dossiersystemen.wijkzorgdossier': BRON_BESLUIT_EIGENAAR,
    'teams.verzendend': BRON_BESLUIT_EIGENAAR,
    'teams.ontvangend': BRON_BESLUIT_EIGENAAR,
    'teams.alternatief': BRON_BESLUIT_EIGENAAR,
    'diensten.overdag': BRON_BESLUIT_EIGENAAR,
    'diensten.avond': BRON_BESLUIT_EIGENAAR,
    'roosters.wijkteams.teamVoorWissel': BRON_BESLUIT_EIGENAAR,
    'roosters.wijkteams.teamNaWissel': BRON_BESLUIT_EIGENAAR,
    'bestemming.verzender': BRON_BESLUIT_EIGENAAR,
    'bestemming.ontvanger': BRON_BESLUIT_EIGENAAR,
    'bestemming.scherm': BRON_BESLUIT_EIGENAAR,
    'overdracht.normaal': BRON_BESLUIT_EIGENAAR,
    'overdracht.fout': BRON_LINEAR,
    'werelden.taakBlijftBijVorigTeam': BRON_BESLUIT_EIGENAAR,
    'ac7.rijen': BRON_LINEAR,
    'ac7.aankomstVertraagdVolgorde': BRON_LINEAR,
    'gedragsregels.controleWerkvoorraadApartVanWaarneming': BRON_BESLUIT_EIGENAAR,
    'gedragsregels.controleOnbevestigdeTaken': BRON_BESLUIT_EIGENAAR,
    'gedragsregels.handmatigeHerverdeling': BRON_BESLUIT_EIGENAAR,
    'gedragsregels.structureleOplossing': BRON_BESLUIT_EIGENAAR,
    'gedragsregels.bevestigingOntvangendePartij': BRON_BESLUIT_EIGENAAR,
    'gewichten.basis': BRON_LINEAR,
    'gewichten.factorscoresPerActor': BRON_LINEAR,
    'gewichten.persoonlijkeGewichtenPerActor': BRON_LINEAR,
    inhoud: BRON_LINEAR,
    logkaarten: BRON_LINEAR,
    schermkaarten: BRON_LINEAR,
    uitkomstentabel: BRON_LINEAR,
    voorspelcasussen: BRON_LINEAR,
    werelden: BRON_LINEAR,
    planning: BRON_LINEAR,
    betrokkenen: BRON_LINEAR,
  } as const satisfies Record<string, Bronvermelding>,
  open: {
    factorscoresPerActor: vraagFactorscores,
    persoonlijkeGewichtenPerActor: vraagPersoonlijkeGewichten,
  },
} as const
