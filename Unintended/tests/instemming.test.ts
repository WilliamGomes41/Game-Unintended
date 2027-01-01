import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { bepaalActorBeslissing, bepaalAlleActorBeslissingen } from '../src/actors/instemming'
import {
  bepaalGezamenlijkeBeslissing,
  bepaalVereisteBeslissers,
} from '../src/agreements/instemming'
import {
  FACTOREN,
  Validatiefout,
  berekenGewogenScore,
  sorteerBeslissingen,
  valideerInstemmingInvoer,
  type ActorBeslissing,
  type ActorInvoer,
  type BeoordelingActor,
  type Bestuur,
  type Blokkade,
  type BlokkadeSoort,
  type Bron,
  type Factor,
  type InstemmingInvoer,
  type Variant,
  type VoorstelVersie,
} from '../src/domain/instemming'

/**
 * SYNTHETISCHE TESTGEGEVENS
 * Alle waarden in dit bestand zijn verzonnen testdata met het voorvoegsel TEST-.
 * Ze zijn geen spelparameters, gewichten, scores of personages uit CAR-104.
 * Het gedragsmodel en de kalibratie vallen buiten deze opdracht.
 */

const SPELREGELVERSIE = 'TEST-spelregels-synthetisch-1'

function gewichten(
  kwaliteitEnContinuiteit: number,
  werkbelasting: number,
  professioneleAutonomie: number,
  verdelingLastenBaten: number,
  vertrouwen: number,
): Record<Factor, number> {
  return {
    kwaliteitEnContinuiteit,
    werkbelasting,
    professioneleAutonomie,
    verdelingLastenBaten,
    vertrouwen,
  }
}

function scores(
  kwaliteitEnContinuiteit: number,
  werkbelasting: number,
  professioneleAutonomie: number,
  verdelingLastenBaten: number,
  vertrouwen: number,
): Record<Factor, number> {
  return {
    kwaliteitEnContinuiteit,
    werkbelasting,
    professioneleAutonomie,
    verdelingLastenBaten,
    vertrouwen,
  }
}

const GELIJKE_TESTGEWICHTEN = gewichten(2000, 2000, 2000, 2000, 2000)
const ONGELIJKE_TESTGEWICHTEN = gewichten(4000, 3000, 2000, 500, 500)
const NULSCORES = scores(0, 0, 0, 0, 0)
const POSITIEVE_SCORES = scores(40, 40, 40, 40, 40)
const NEGATIEVE_SCORES = scores(-40, -40, -40, -40, -40)

function bron(soort: Bron['soort'], id: string): Bron {
  return { soort, id }
}

function blokkade(soort: BlokkadeSoort, bronSoort: Bron['soort'], id: string): Blokkade {
  return { soort, bron: bron(bronSoort, id) }
}

function actor(actorId: string, actorGewichten: Record<Factor, number> = GELIJKE_TESTGEWICHTEN): ActorInvoer {
  return { actorId, gewichten: { ...actorGewichten } }
}

function beoordeling(
  actorId: string,
  factorscores: Record<Factor, number> = POSITIEVE_SCORES,
  blokkades: Blokkade[] = [],
): BeoordelingActor {
  return { actorId, blokkades: blokkades.map(item => ({ ...item, bron: { ...item.bron } })), factorscores: { ...factorscores } }
}

function bestuur(partial: Partial<Bestuur> = {}): Bestuur {
  return {
    delegaties: [],
    gezamenlijkToezicht: ['TEST-toezicht'],
    afgesprokenTafel: 'TEST-tafel-alfa',
    mandaatAanpasbaarDoor: ['TEST-mandaatpartij-alfa'],
    overigeVastgesteldeAfspraken: [
      { soort: 'lokaleUitzondering', id: 'TEST-uitzondering-1' },
    ],
    ...partial,
  }
}

function voorstel(partial: Partial<VoorstelVersie> = {}): VoorstelVersie {
  const uitvoerders = partial.uitvoerders ?? ['TEST-uitvoerder-a']
  const middelenbeheerders = partial.middelenbeheerders ?? ['TEST-beheerder-b']
  const betrokkenen = partial.betrokkenen ?? []
  const actorIds = [...new Set([...uitvoerders, ...middelenbeheerders, ...betrokkenen])]
  return {
    voorstelId: 'TEST-voorstel-1',
    versieId: 'TEST-versie-1',
    uitvoerders,
    middelenbeheerders,
    betrokkenen,
    geldtVanaf: 12,
    herzienDoor: ['TEST-herziener-a'],
    strijdigeBevoegdheden: [],
    beoordelingen: actorIds.map(actorId => beoordeling(actorId)),
    ...partial,
  }
}

function variant(partial: Partial<Variant> & Pick<Variant, 'variantId'>): Variant {
  return {
    afstand: 1,
    toegestaan: true,
    paktBezwaarAanVoor: ['TEST-uitvoerder-a'],
    voorstel: voorstel({ versieId: 'TEST-versie-variant-' + partial.variantId }),
    ...partial,
  }
}

function invoer(partial: Partial<InstemmingInvoer> = {}): InstemmingInvoer {
  const voorstelWaarde = partial.voorstel ?? voorstel()
  const actorIds = [...new Set([
    ...voorstelWaarde.uitvoerders,
    ...voorstelWaarde.middelenbeheerders,
    ...voorstelWaarde.betrokkenen,
    'TEST-vertegenwoordiger-c',
  ])]
  return {
    spelregelVersie: SPELREGELVERSIE,
    actors: actorIds.map(actorId => actor(
      actorId,
      actorId === 'TEST-uitvoerder-a' ? ONGELIJKE_TESTGEWICHTEN : GELIJKE_TESTGEWICHTEN,
    )),
    voorstel: voorstelWaarde,
    varianten: [],
    bestuur: bestuur(),
    bestaandeAfspraak: {
      voorstelId: 'TEST-voorstel-bestaand',
      versieId: 'TEST-versie-bestaand',
      ingestemdDoor: [{
        actorId: 'TEST-uitvoerder-a',
        namensActorId: 'TEST-uitvoerder-a',
        voorstelId: 'TEST-voorstel-bestaand',
        versieId: 'TEST-versie-bestaand',
      }],
      geldtVanaf: 1,
      herzienDoor: ['TEST-herziener-a'],
    },
    ...partial,
  }
}

function beslis(invoerWaarde: InstemmingInvoer, actorId = 'TEST-uitvoerder-a'): ActorBeslissing {
  return bepaalActorBeslissing(invoerWaarde, actorId)
}

function gezamenlijk(invoerWaarde: InstemmingInvoer) {
  return bepaalGezamenlijkeBeslissing(invoerWaarde, bepaalAlleActorBeslissingen(invoerWaarde))
}

function kloon<T>(waarde: T): T {
  return JSON.parse(JSON.stringify(waarde)) as T
}

function zonderVeld(bron: Record<string, unknown>, veld: string): Record<string, unknown> {
  const kopie = { ...bron }
  delete kopie[veld]
  return kopie
}

test('AC1 harde grenzen blokkeren instemming', () => {
  const gevallen: { soort: BlokkadeSoort; bronSoort: Bron['soort']; id: string }[] = [
    { soort: 'ontbrekendMandaat', bronSoort: 'mandaat', id: 'TEST-bron-mandaat' },
    { soort: 'strijdProfessioneleBevoegdheden', bronSoort: 'afsprakenlog', id: 'TEST-bron-strijd' },
    { soort: 'ontbrekendeBezetting', bronSoort: 'rooster', id: 'TEST-bron-rooster' },
    { soort: 'capaciteitOverschreden', bronSoort: 'rooster', id: 'TEST-bron-capaciteit' },
    { soort: 'veiligheidGeschonden', bronSoort: 'afsprakenlog', id: 'TEST-bron-veiligheid' },
    { soort: 'technischOnuitvoerbaar', bronSoort: 'technischeBeperking', id: 'TEST-bron-techniek' },
  ]

  for (const geval of gevallen) {
    const geblokkeerd = invoer({
      voorstel: voorstel({
        beoordelingen: [
          beoordeling('TEST-uitvoerder-a', POSITIEVE_SCORES, [
            blokkade(geval.soort, geval.bronSoort, geval.id),
          ]),
          beoordeling('TEST-beheerder-b'),
        ],
      }),
    })
    const beslissing = beslis(geblokkeerd)
    expect(beslissing.soort).not.toBe('instemming')
    expect(beslissing.gewogen).toBe(false)
    expect(beslissing.score).toBeNull()
    expect(beslissing.bijdragen).toBeNull()
    expect(beslissing.blokkades).toEqual([
      blokkade(geval.soort, geval.bronSoort, geval.id),
    ])
    if (geval.soort === 'strijdProfessioneleBevoegdheden') {
      expect(beslissing.soort).toBe('escalatie')
    } else {
      expect(beslissing.soort).toBe('afwijzing')
      expect(beslissing.reden).toContain(geval.bronSoort)
      expect(beslissing.reden).toContain(geval.id)
    }
    if (geval.soort === 'ontbrekendMandaat') {
      expect(beslissing.mandaatAanpasbaarDoor).toEqual(['TEST-mandaatpartij-alfa'])
    }
    expect(gezamenlijk(geblokkeerd).actief).toBe(false)
  }

  const metVariant = invoer({
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', POSITIEVE_SCORES, [
          blokkade('capaciteitOverschreden', 'rooster', 'TEST-bron-capaciteit'),
        ]),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
    varianten: [
      variant({
        variantId: 3,
        paktBezwaarAanVoor: ['TEST-uitvoerder-a'],
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-3',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', POSITIEVE_SCORES),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  const tegen = beslis(metVariant)
  expect(tegen.soort).toBe('tegenvoorstel')
  expect(tegen.gewogen).toBe(false)
  expect(tegen.tegenvoorstel?.variantId).toBe(3)
})

test('AC2 strijdige bevoegdheden', () => {
  const conflict = invoer({
    voorstel: voorstel({
      strijdigeBevoegdheden: [bron('afsprakenlog', 'TEST-conflict-1')],
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', POSITIEVE_SCORES, [
          blokkade('capaciteitOverschreden', 'rooster', 'TEST-bron-capaciteit'),
        ]),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
  })
  const beslissing = beslis(conflict)
  expect(beslissing.soort).toBe('escalatie')
  expect(beslissing.afgesprokenTafel).toBe('TEST-tafel-alfa')
  expect(beslissing.mandaatAanpasbaarDoor).toEqual(['TEST-mandaatpartij-alfa'])
  expect(beslissing.soort).not.toBe('instemming')

  const samen = gezamenlijk(conflict)
  expect(samen.actief).toBe(false)
  expect(samen.escalatie?.afgesprokenTafel).toBe('TEST-tafel-alfa')
  expect(samen.escalatie?.mandaatAanpasbaarDoor).toEqual(['TEST-mandaatpartij-alfa'])
  expect(samen.geldendeAfspraak?.versieId).toBe('TEST-versie-bestaand')
  expect(samen.reden).toContain('Escalatie is geen instemming')
})

test('AC3 afweging binnen de harde grenzen', () => {
  const binnenCapaciteit = invoer({
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', scores(20, -10, -5, -15, 10)),
        beoordeling('TEST-beheerder-b', scores(10, -8, 0, -4, 6)),
      ],
    }),
  })
  const beslissing = beslis(binnenCapaciteit)
  expect(beslissing.blokkades).toEqual([])
  expect(beslissing.gewogen).toBe(true)
  expect(beslissing.bijdragen).not.toBeNull()
  // Onafhankelijk nagerekend: 20*0.4 + -10*0.3 + -5*0.2 + -15*0.05 + 10*0.05 = 3.75
  expect(beslissing.score).toBe(3.75)
  expect(beslissing.soort).toBe('instemming')

  const gelijkeGewichten = invoer({
    actors: [
      actor('TEST-uitvoerder-a', GELIJKE_TESTGEWICHTEN),
      actor('TEST-beheerder-b', GELIJKE_TESTGEWICHTEN),
      actor('TEST-vertegenwoordiger-c', GELIJKE_TESTGEWICHTEN),
    ],
    voorstel: binnenCapaciteit.voorstel,
  })
  const andere = beslis(gelijkeGewichten)
  // Onafhankelijk nagerekend: (20-10-5-15+10)/5 = 0
  expect(andere.score).toBe(0)
  expect(andere.score).not.toBe(beslissing.score)
})

test('AC4 instemming bij nul en afwijzing onder nul', () => {
  const positief = invoer({
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', POSITIEVE_SCORES),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
  })
  expect(beslis(positief).soort).toBe('instemming')
  expect(beslis(positief).score).toBe(40)

  const nul = invoer({
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', NULSCORES),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
  })
  expect(beslis(nul).score).toBe(0)
  expect(beslis(nul).soort).toBe('instemming')

  const kleinNegatief = invoer({
    actors: [
      actor('TEST-uitvoerder-a', gewichten(1, 9999, 0, 0, 0)),
      actor('TEST-beheerder-b'),
      actor('TEST-vertegenwoordiger-c'),
    ],
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', scores(-1, 0, 0, 0, 0)),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
  })
  const klein = beslis(kleinNegatief)
  expect(klein.score).toBe(-0.0001)
  expect(klein.score).toBeLessThan(0)
  expect(klein.soort).toBe('afwijzing')

  const negatief = invoer({
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', NEGATIEVE_SCORES),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
  })
  expect(beslis(negatief).soort).toBe('afwijzing')
  expect(beslis(negatief).score).toBe(-40)
})

test('AC5 selectie en rangschikking van tegenvoorstellen', () => {
  const afwijzendVoorstel = voorstel({
    beoordelingen: [
      beoordeling('TEST-uitvoerder-a', NEGATIEVE_SCORES),
      beoordeling('TEST-beheerder-b'),
    ],
  })

  const zonderAanpak = invoer({
    voorstel: afwijzendVoorstel,
    varianten: [
      variant({
        variantId: 1,
        paktBezwaarAanVoor: ['TEST-beheerder-b'],
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-1',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', POSITIEVE_SCORES),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  expect(beslis(zonderAanpak).soort).toBe('afwijzing')

  const geblokkeerdeVariant = invoer({
    voorstel: afwijzendVoorstel,
    varianten: [
      variant({
        variantId: 2,
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-2',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', POSITIEVE_SCORES, [
              blokkade('veiligheidGeschonden', 'afsprakenlog', 'TEST-bron-veiligheid'),
            ]),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  expect(beslis(geblokkeerdeVariant).soort).toBe('afwijzing')

  const negatieveVariant = invoer({
    voorstel: afwijzendVoorstel,
    varianten: [
      variant({
        variantId: 4,
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-4',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', NEGATIEVE_SCORES),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  expect(beslis(negatieveVariant).soort).toBe('afwijzing')

  const hoogsteScore = invoer({
    voorstel: afwijzendVoorstel,
    varianten: [
      variant({
        variantId: 8,
        afstand: 1,
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-8',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(10, 10, 10, 10, 10)),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
      variant({
        variantId: 5,
        afstand: 4,
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-5',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(30, 30, 30, 30, 30)),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  const gekozenScore = beslis(hoogsteScore)
  expect(gekozenScore.soort).toBe('tegenvoorstel')
  expect(gekozenScore.tegenvoorstel?.variantId).toBe(5)
  expect(gekozenScore.tegenvoorstel?.rangschikkingsregel).toBe('hoogsteScore')

  const kleinsteAfstand = invoer({
    voorstel: afwijzendVoorstel,
    varianten: [
      variant({
        variantId: 1,
        afstand: 5,
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-afstand-1',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(20, 20, 20, 20, 20)),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
      variant({
        variantId: 9,
        afstand: 2,
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-afstand-9',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(20, 20, 20, 20, 20)),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  const gekozenAfstand = beslis(kleinsteAfstand)
  expect(gekozenAfstand.tegenvoorstel?.variantId).toBe(9)
  expect(gekozenAfstand.tegenvoorstel?.rangschikkingsregel).toBe('kleinsteAfstand')

  const laagsteId = invoer({
    voorstel: afwijzendVoorstel,
    varianten: [
      variant({
        variantId: 7,
        afstand: 3,
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-id-7',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(15, 15, 15, 15, 15)),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
      variant({
        variantId: 2,
        afstand: 3,
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-id-2',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(15, 15, 15, 15, 15)),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  const gekozenId = beslis(laagsteId)
  expect(gekozenId.tegenvoorstel?.variantId).toBe(2)
  expect(gekozenId.tegenvoorstel?.rangschikkingsregel).toBe('laagsteVariantId')
})

test('AC6 iedere uitvoerder en beheerder beslist zelf', () => {
  const metBetrokkene = invoer({
    voorstel: voorstel({
      uitvoerders: ['TEST-uitvoerder-a', 'TEST-uitvoerder-d'],
      middelenbeheerders: ['TEST-beheerder-b'],
      betrokkenen: ['TEST-betrokkene-e'],
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a'),
        beoordeling('TEST-uitvoerder-d'),
        beoordeling('TEST-beheerder-b'),
        beoordeling('TEST-betrokkene-e', NEGATIEVE_SCORES),
      ],
    }),
  })
  expect(bepaalVereisteBeslissers(metBetrokkene)).toEqual([
    'TEST-beheerder-b',
    'TEST-uitvoerder-a',
    'TEST-uitvoerder-d',
  ])
  const bezwaar = beslis(metBetrokkene, 'TEST-betrokkene-e')
  expect(bezwaar.soort).toBe('bezwaar')
  expect(bezwaar.bezwaar).toBe(true)
  expect('vetorecht' in bezwaar).toBe(false)
  const samen = gezamenlijk(metBetrokkene)
  expect(samen.bezwaren.map(item => item.namensActorId)).toEqual(['TEST-betrokkene-e'])
  expect(samen.actief).toBe(true)

  const binnenMandaat = invoer({
    bestuur: bestuur({
      delegaties: [{
        vanActorId: 'TEST-uitvoerder-a',
        naarActorId: 'TEST-vertegenwoordiger-c',
        binnenMandaat: true,
      }],
    }),
  })
  const namens = bepaalActorBeslissing(binnenMandaat, 'TEST-vertegenwoordiger-c', 'TEST-uitvoerder-a')
  expect(namens.soort).toBe('instemming')
  expect(namens.namensActorId).toBe('TEST-uitvoerder-a')
  const viaDelegatie = bepaalGezamenlijkeBeslissing(binnenMandaat, [
    namens,
    beslis(binnenMandaat, 'TEST-beheerder-b'),
  ])
  expect(viaDelegatie.actief).toBe(true)

  const buitenMandaat = invoer({
    bestuur: bestuur({
      delegaties: [{
        vanActorId: 'TEST-uitvoerder-a',
        naarActorId: 'TEST-vertegenwoordiger-c',
        binnenMandaat: false,
      }],
    }),
  })
  expect(() => bepaalActorBeslissing(
    buitenMandaat,
    'TEST-vertegenwoordiger-c',
    'TEST-uitvoerder-a',
  )).toThrow(Validatiefout)
  const eigen = beslis(buitenMandaat, 'TEST-uitvoerder-a')
  const beheerder = beslis(buitenMandaat, 'TEST-beheerder-b')
  const genegeerd = bepaalGezamenlijkeBeslissing(buitenMandaat, [
    {
      ...eigen,
      actorId: 'TEST-vertegenwoordiger-c',
      namensActorId: 'TEST-uitvoerder-a',
    },
    beheerder,
  ])
  expect(genegeerd.actief).toBe(false)
})

test('AC7 gezamenlijke instemming op dezelfde versie', () => {
  const driePlusTegen = invoer({
    voorstel: voorstel({
      uitvoerders: ['TEST-uitvoerder-a', 'TEST-uitvoerder-d', 'TEST-uitvoerder-f'],
      middelenbeheerders: ['TEST-beheerder-b'],
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a'),
        beoordeling('TEST-uitvoerder-d'),
        beoordeling('TEST-uitvoerder-f', NEGATIEVE_SCORES),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
    varianten: [
      variant({
        variantId: 6,
        paktBezwaarAanVoor: ['TEST-uitvoerder-f'],
        voorstel: voorstel({
          versieId: 'TEST-versie-variant-6',
          uitvoerders: ['TEST-uitvoerder-a', 'TEST-uitvoerder-d', 'TEST-uitvoerder-f'],
          middelenbeheerders: ['TEST-beheerder-b'],
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a'),
            beoordeling('TEST-uitvoerder-d'),
            beoordeling('TEST-uitvoerder-f', POSITIEVE_SCORES),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  const beslissingen = bepaalAlleActorBeslissingen(driePlusTegen)
  expect(beslissingen.filter(item => item.soort === 'instemming')).toHaveLength(3)
  expect(beslissingen.find(item => item.namensActorId === 'TEST-uitvoerder-f')?.soort).toBe('tegenvoorstel')
  const open = bepaalGezamenlijkeBeslissing(driePlusTegen, beslissingen)
  expect(open.actief).toBe(false)
  expect(open.geldendeAfspraak?.versieId).toBe('TEST-versie-bestaand')
  expect(open.reden).toContain('tegenvoorstel')

  const allen = invoer({
    voorstel: voorstel({
      uitvoerders: ['TEST-uitvoerder-a', 'TEST-uitvoerder-d', 'TEST-uitvoerder-f'],
      middelenbeheerders: ['TEST-beheerder-b'],
      geldtVanaf: 44,
      herzienDoor: ['TEST-herziener-b', 'TEST-herziener-a'],
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a'),
        beoordeling('TEST-uitvoerder-d'),
        beoordeling('TEST-uitvoerder-f'),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
  })
  const actief = gezamenlijk(allen)
  expect(actief.actief).toBe(true)
  expect(actief.afspraak?.geldtVanaf).toBe(44)
  expect(actief.afspraak?.herzienDoor).toEqual(['TEST-herziener-a', 'TEST-herziener-b'])
  expect(actief.afspraak?.ingestemdDoor.map(item => item.namensActorId)).toEqual([
    'TEST-beheerder-b',
    'TEST-uitvoerder-a',
    'TEST-uitvoerder-d',
    'TEST-uitvoerder-f',
  ])

  const gemengd = bepaalAlleActorBeslissingen(allen).map((item, index) =>
    index === 0 ? { ...item, versieId: 'TEST-versie-anders' } : item,
  )
  const verdeeld = bepaalGezamenlijkeBeslissing(allen, gemengd)
  expect(verdeeld.actief).toBe(false)
  expect(verdeeld.reden).toContain('verschillende versies')
})

test('AC8 wijziging van uitvoerder', () => {
  const eerste = invoer()
  const eersteSamen = gezamenlijk(eerste)
  expect(eersteSamen.actief).toBe(true)

  const zelfdeActorenNieuweVersie = invoer({
    voorstel: voorstel({ versieId: 'TEST-versie-2' }),
  })
  const overgenomen = bepaalGezamenlijkeBeslissing(
    zelfdeActorenNieuweVersie,
    eersteSamen.individueleBeslissingen,
  )
  expect(overgenomen.actief).toBe(false)
  expect(overgenomen.versieId).toBe('TEST-versie-2')

  const nieuweVersie = invoer({
    voorstel: voorstel({
      versieId: 'TEST-versie-3',
      uitvoerders: ['TEST-uitvoerder-d'],
      middelenbeheerders: ['TEST-beheerder-b'],
      beoordelingen: [
        beoordeling('TEST-uitvoerder-d'),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
  })
  expect(bepaalVereisteBeslissers(nieuweVersie)).toEqual(['TEST-beheerder-b', 'TEST-uitvoerder-d'])
  const zonderNieuwe = bepaalGezamenlijkeBeslissing(
    nieuweVersie,
    eersteSamen.individueleBeslissingen,
  )
  expect(zonderNieuwe.actief).toBe(false)

  const opnieuw = gezamenlijk(nieuweVersie)
  expect(opnieuw.actief).toBe(true)
  expect(opnieuw.versieId).toBe('TEST-versie-3')
  expect(opnieuw.afspraak?.ingestemdDoor.map(item => item.namensActorId)).toContain('TEST-uitvoerder-d')
  expect(opnieuw.individueleBeslissingen.every(item => item.versieId === 'TEST-versie-3')).toBe(true)
})

test('AC9 vastgestelde afspraken werken door', () => {
  const oorspronkelijk = invoer({
    bestuur: bestuur({
      delegaties: [{
        vanActorId: 'TEST-uitvoerder-a',
        naarActorId: 'TEST-vertegenwoordiger-c',
        binnenMandaat: false,
      }],
      afgesprokenTafel: 'TEST-tafel-alfa',
      mandaatAanpasbaarDoor: ['TEST-mandaatpartij-alfa'],
    }),
    voorstel: voorstel({
      strijdigeBevoegdheden: [bron('mandaat', 'TEST-conflict-2')],
    }),
  })
  const eerste = gezamenlijk(oorspronkelijk)
  expect(eerste.escalatie?.afgesprokenTafel).toBe('TEST-tafel-alfa')
  expect(() => bepaalActorBeslissing(
    oorspronkelijk,
    'TEST-vertegenwoordiger-c',
    'TEST-uitvoerder-a',
  )).toThrow(Validatiefout)

  const gewijzigd = invoer({
    bestuur: bestuur({
      delegaties: [{
        vanActorId: 'TEST-uitvoerder-a',
        naarActorId: 'TEST-vertegenwoordiger-c',
        binnenMandaat: true,
      }],
      afgesprokenTafel: 'TEST-tafel-beta',
      mandaatAanpasbaarDoor: ['TEST-mandaatpartij-beta'],
    }),
    voorstel: voorstel({
      strijdigeBevoegdheden: [bron('mandaat', 'TEST-conflict-2')],
      geldtVanaf: 77,
      herzienDoor: ['TEST-herziener-c'],
    }),
  })
  const kopieVoor = JSON.stringify(gewijzigd)
  const tweede = gezamenlijk(gewijzigd)
  expect(JSON.stringify(gewijzigd)).toBe(kopieVoor)
  expect(tweede.escalatie?.afgesprokenTafel).toBe('TEST-tafel-beta')
  expect(tweede.escalatie?.mandaatAanpasbaarDoor).toEqual(['TEST-mandaatpartij-beta'])
  expect(tweede.escalatie?.afgesprokenTafel).not.toBe(eerste.escalatie?.afgesprokenTafel)

  const zonderConflict = invoer({
    bestuur: gewijzigd.bestuur,
    voorstel: voorstel({
      geldtVanaf: 77,
      herzienDoor: ['TEST-herziener-c'],
    }),
  })
  const namens = bepaalActorBeslissing(zonderConflict, 'TEST-vertegenwoordiger-c', 'TEST-uitvoerder-a')
  const actief = bepaalGezamenlijkeBeslissing(zonderConflict, [
    namens,
    beslis(zonderConflict, 'TEST-beheerder-b'),
  ])
  expect(actief.actief).toBe(true)
  expect(actief.afspraak?.geldtVanaf).toBe(77)
  expect(actief.afspraak?.herzienDoor).toEqual(['TEST-herziener-c'])
})

test('AC10 scores buiten het bereik', () => {
  const grens = invoer({
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', scores(-100, 100, -100, 100, 0)),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
    varianten: [
      variant({
        variantId: 1,
        voorstel: voorstel({
          versieId: 'TEST-versie-grens',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(100, -100, 100, -100, 0)),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  expect(() => valideerInstemmingInvoer(grens)).not.toThrow()

  const teLaag = kloon(grens)
  teLaag.voorstel.beoordelingen[0]!.factorscores.kwaliteitEnContinuiteit = -100.1
  expect(() => valideerInstemmingInvoer(teLaag)).toThrow(/buiten bereik/)

  const teHoog = kloon(grens)
  teHoog.voorstel.beoordelingen[0]!.factorscores.werkbelasting = 100.1
  expect(() => valideerInstemmingInvoer(teHoog)).toThrow(/buiten bereik/)

  const variantTeLaag = kloon(grens)
  variantTeLaag.varianten[0]!.voorstel.beoordelingen[0]!.factorscores.vertrouwen = -101
  expect(() => valideerInstemmingInvoer(variantTeLaag)).toThrow(/buiten bereik/)

  const variantTeHoog = kloon(grens)
  variantTeHoog.varianten[0]!.voorstel.beoordelingen[0]!.factorscores.vertrouwen = 101
  expect(() => valideerInstemmingInvoer(variantTeHoog)).toThrow(/buiten bereik/)
})

test('AC11 gewichten zijn exact honderd procent', () => {
  const geldig = invoer({
    actors: [
      actor('TEST-uitvoerder-a', gewichten(2500, 2500, 2500, 1500, 1000)),
      actor('TEST-beheerder-b'),
      actor('TEST-vertegenwoordiger-c'),
    ],
  })
  expect(() => valideerInstemmingInvoer(geldig)).not.toThrow()

  const teLaag = kloon(geldig)
  teLaag.actors[0]!.gewichten.vertrouwen = 999
  expect(() => valideerInstemmingInvoer(teLaag)).toThrow(/10000/)

  const teHoog = kloon(geldig)
  teHoog.actors[0]!.gewichten.vertrouwen = 1001
  expect(() => valideerInstemmingInvoer(teHoog)).toThrow(/10000/)

  const negatief = kloon(geldig)
  negatief.actors[0]!.gewichten.vertrouwen = -1
  negatief.actors[0]!.gewichten.kwaliteitEnContinuiteit = 2501
  expect(() => valideerInstemmingInvoer(negatief)).toThrow(/gewicht/)

  const nietGeheel = kloon(geldig)
  nietGeheel.actors[0]!.gewichten.vertrouwen = 1000.5
  nietGeheel.actors[0]!.gewichten.verdelingLastenBaten = 1499.5
  expect(() => valideerInstemmingInvoer(nietGeheel)).toThrow(/gewicht/)
})

test('AC12 ontbrekende verplichte invoer', () => {
  const geldig = invoer({
    actors: [
      actor('TEST-uitvoerder-a', gewichten(0, 4000, 3000, 2000, 1000)),
      actor('TEST-beheerder-b'),
      actor('TEST-vertegenwoordiger-c'),
    ],
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', NULSCORES),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
    varianten: [],
  })
  expect(beslis(geldig).soort).toBe('instemming')
  expect(geldig.actors[0]?.gewichten.kwaliteitEnContinuiteit).toBe(0)
  expect(geldig.voorstel.beoordelingen[0]?.blokkades).toEqual([])
  expect(geldig.varianten).toEqual([])

  const basis = kloon(geldig) as unknown as Record<string, unknown>
  expect(() => valideerInstemmingInvoer(zonderVeld(basis, 'spelregelVersie'))).toThrow(/spelregelVersie/)
  expect(() => valideerInstemmingInvoer({ ...basis, spelregelVersie: null })).toThrow(/spelregelVersie/)
  expect(() => valideerInstemmingInvoer(zonderVeld(basis, 'actors'))).toThrow(/actors/)
  expect(() => valideerInstemmingInvoer({ ...basis, actors: null })).toThrow(/actors/)
  expect(() => valideerInstemmingInvoer(zonderVeld(basis, 'voorstel'))).toThrow(/voorstel/)
  expect(() => valideerInstemmingInvoer({ ...basis, voorstel: null })).toThrow(/voorstel/)
  expect(() => valideerInstemmingInvoer(zonderVeld(basis, 'varianten'))).toThrow(/varianten/)
  expect(() => valideerInstemmingInvoer({ ...basis, varianten: null })).toThrow(/varianten/)
  expect(() => valideerInstemmingInvoer(zonderVeld(basis, 'bestuur'))).toThrow(/bestuur/)
  expect(() => valideerInstemmingInvoer({ ...basis, bestuur: null })).toThrow(/bestuur/)
  expect(() => valideerInstemmingInvoer(zonderVeld(basis, 'bestaandeAfspraak'))).toThrow(/bestaandeAfspraak/)
  expect(() => valideerInstemmingInvoer({ ...basis, eerdereInstemmingen: [] })).toThrow(/eerdereInstemmingen/)

  const zonderFactor = kloon(geldig)
  delete (zonderFactor.voorstel.beoordelingen[0]!.factorscores as Partial<Record<Factor, number>>).vertrouwen
  expect(() => valideerInstemmingInvoer(zonderFactor)).toThrow(/vertrouwen/)

  const factorNull = kloon(geldig) as unknown as {
    voorstel: { beoordelingen: { factorscores: Record<string, unknown> }[] }
  }
  factorNull.voorstel.beoordelingen[0]!.factorscores.vertrouwen = null
  expect(() => valideerInstemmingInvoer(factorNull)).toThrow(/vertrouwen/)

  const zonderGewicht = kloon(geldig)
  delete (zonderGewicht.actors[0]!.gewichten as Partial<Record<Factor, number>>).werkbelasting
  expect(() => valideerInstemmingInvoer(zonderGewicht)).toThrow(/werkbelasting/)

  const zonderBeoordeling = kloon(geldig)
  zonderBeoordeling.voorstel.beoordelingen = zonderBeoordeling.voorstel.beoordelingen
    .filter(item => item.actorId !== 'TEST-beheerder-b')
  expect(() => valideerInstemmingInvoer(zonderBeoordeling)).toThrow(/TEST-beheerder-b/)

  const zonderActor = kloon(geldig)
  zonderActor.actors = zonderActor.actors.filter(item => item.actorId !== 'TEST-beheerder-b')
  expect(() => valideerInstemmingInvoer(zonderActor)).toThrow(/TEST-beheerder-b/)
})

test('AC13 dubbele variant-ID\'s', () => {
  const uniek = invoer({
    varianten: [
      variant({ variantId: 1 }),
      variant({ variantId: 2 }),
    ],
  })
  expect(() => valideerInstemmingInvoer(uniek)).not.toThrow()

  const dubbel = invoer({
    varianten: [
      variant({ variantId: 4 }),
      variant({ variantId: 4, afstand: 2 }),
    ],
  })
  expect(() => valideerInstemmingInvoer(dubbel)).toThrow(/dubbele variant-ID/)
})

test('AC14 negatieve afstand', () => {
  expect(() => valideerInstemmingInvoer(invoer({
    varianten: [variant({ variantId: 1, afstand: 0 })],
  }))).not.toThrow()
  expect(() => valideerInstemmingInvoer(invoer({
    varianten: [variant({ variantId: 1, afstand: 2.5 })],
  }))).not.toThrow()
  expect(() => valideerInstemmingInvoer(invoer({
    varianten: [variant({ variantId: 1, afstand: -0.1 })],
  }))).toThrow(/afstand/)
})

test('AC15 determinisme en invoervolgorde', () => {
  const basis = invoer({
    voorstel: voorstel({
      uitvoerders: ['TEST-uitvoerder-d', 'TEST-uitvoerder-a'],
      middelenbeheerders: ['TEST-beheerder-b'],
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', NEGATIEVE_SCORES, [
          blokkade('technischOnuitvoerbaar', 'technischeBeperking', 'TEST-bron-b'),
          blokkade('ontbrekendMandaat', 'mandaat', 'TEST-bron-a'),
        ]),
        beoordeling('TEST-beheerder-b'),
        beoordeling('TEST-uitvoerder-d'),
      ],
    }),
    varianten: [
      variant({
        variantId: 8,
        afstand: 4,
        paktBezwaarAanVoor: ['TEST-uitvoerder-a'],
        voorstel: voorstel({
          versieId: 'TEST-versie-volgorde-8',
          uitvoerders: ['TEST-uitvoerder-d', 'TEST-uitvoerder-a'],
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(12, 12, 12, 12, 12)),
            beoordeling('TEST-beheerder-b'),
            beoordeling('TEST-uitvoerder-d'),
          ],
        }),
      }),
      variant({
        variantId: 3,
        afstand: 4,
        paktBezwaarAanVoor: ['TEST-uitvoerder-a'],
        voorstel: voorstel({
          versieId: 'TEST-versie-volgorde-3',
          uitvoerders: ['TEST-uitvoerder-d', 'TEST-uitvoerder-a'],
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(12, 12, 12, 12, 12)),
            beoordeling('TEST-beheerder-b'),
            beoordeling('TEST-uitvoerder-d'),
          ],
        }),
      }),
    ],
  })
  const eerste = {
    beslissingen: bepaalAlleActorBeslissingen(basis),
    samen: gezamenlijk(basis),
  }
  const herhaald = {
    beslissingen: bepaalAlleActorBeslissingen(kloon(basis)),
    samen: gezamenlijk(kloon(basis)),
  }
  expect(herhaald).toEqual(eerste)
  expect(eerste.beslissingen.find(item => item.namensActorId === 'TEST-uitvoerder-a')?.tegenvoorstel?.variantId)
    .toBe(3)

  const omgekeerd = kloon(basis)
  omgekeerd.varianten = [...omgekeerd.varianten].reverse()
  omgekeerd.voorstel.beoordelingen = [...omgekeerd.voorstel.beoordelingen].reverse()
  omgekeerd.voorstel.uitvoerders = [...omgekeerd.voorstel.uitvoerders].reverse()
  omgekeerd.voorstel.beoordelingen[0]!.blokkades = [
    ...(omgekeerd.voorstel.beoordelingen.find(item => item.actorId === 'TEST-uitvoerder-a')?.blokkades ?? []),
  ].reverse()
  const actorA = omgekeerd.voorstel.beoordelingen.find(item => item.actorId === 'TEST-uitvoerder-a')
  if (actorA) actorA.blokkades = [...actorA.blokkades].reverse()
  omgekeerd.actors = [...omgekeerd.actors].reverse()

  const tweede = {
    beslissingen: bepaalAlleActorBeslissingen(omgekeerd),
    samen: gezamenlijk(omgekeerd),
  }
  expect(tweede.beslissingen.map(item => item.namensActorId)).toEqual(
    eerste.beslissingen.map(item => item.namensActorId),
  )
  expect(tweede.beslissingen.find(item => item.namensActorId === 'TEST-uitvoerder-a')?.tegenvoorstel?.variantId)
    .toBe(3)
  expect(tweede.samen.vereisteBeslissers).toEqual(eerste.samen.vereisteBeslissers)
  expect(tweede.beslissingen.find(item => item.namensActorId === 'TEST-uitvoerder-a')?.blokkades.map(item => item.soort))
    .toEqual(['ontbrekendMandaat', 'technischOnuitvoerbaar'])
})

test('AC16 herleidbaarheid van iedere beslissing', () => {
  const gewogen = beslis(invoer())
  expect(gewogen.spelregelVersie).toBe(SPELREGELVERSIE)
  expect(gewogen.factoren).toEqual([...FACTOREN])
  expect(gewogen.bijdragen).toHaveLength(5)
  expect(gewogen.score).not.toBeNull()
  expect(gewogen.gewogen).toBe(true)

  const meerdereBlokkades = invoer({
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', POSITIEVE_SCORES, [
          blokkade('ontbrekendMandaat', 'mandaat', 'TEST-bron-mandaat'),
          blokkade('ontbrekendeBezetting', 'rooster', 'TEST-bron-rooster'),
        ]),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
  })
  const geblokkeerd = beslis(meerdereBlokkades)
  expect(geblokkeerd.gewogen).toBe(false)
  expect(geblokkeerd.blokkades).toHaveLength(2)
  expect(geblokkeerd.blokkades.map(item => item.bron.id).sort()).toEqual([
    'TEST-bron-mandaat',
    'TEST-bron-rooster',
  ])
  expect(geblokkeerd.reden).toContain('TEST-bron-mandaat')
  expect(geblokkeerd.reden).toContain('TEST-bron-rooster')

  const metTegen = invoer({
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', NEGATIEVE_SCORES),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
    varianten: [
      variant({
        variantId: 2,
        afstand: 1,
        voorstel: voorstel({
          versieId: 'TEST-versie-herleid-2',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(8, 8, 8, 8, 8)),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
      variant({
        variantId: 5,
        afstand: 1,
        voorstel: voorstel({
          versieId: 'TEST-versie-herleid-5',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', scores(8, 8, 8, 8, 8)),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  const tegen = beslis(metTegen)
  expect(tegen.soort).toBe('tegenvoorstel')
  expect(tegen.tegenvoorstel?.variantId).toBe(2)
  expect(tegen.tegenvoorstel?.rangschikkingsregel).toBe('laagsteVariantId')
  expect(tegen.reden.length).toBeGreaterThan(0)
  expect(tegen.bijdragen).toHaveLength(5)

  const escalatie = gezamenlijk(invoer({
    voorstel: voorstel({
      strijdigeBevoegdheden: [bron('afsprakenlog', 'TEST-conflict-3')],
    }),
  }))
  expect(escalatie.individueleBeslissingen.length).toBeGreaterThan(0)
  expect(escalatie.reden).toContain('inactief')
  expect(escalatie.spelregelVersie).toBe(SPELREGELVERSIE)

  const actief = gezamenlijk(invoer())
  expect(actief.actief).toBe(true)
  expect(actief.individueleBeslissingen.length).toBe(2)
  expect(actief.reden).toContain('aanvaard')
})

test('AC17 versie van de spelregels', () => {
  const gevallen = [
    invoer(),
    invoer({
      voorstel: voorstel({
        beoordelingen: [
          beoordeling('TEST-uitvoerder-a', NEGATIEVE_SCORES),
          beoordeling('TEST-beheerder-b'),
        ],
      }),
    }),
    invoer({
      voorstel: voorstel({
        strijdigeBevoegdheden: [bron('mandaat', 'TEST-conflict-4')],
      }),
    }),
    invoer({
      voorstel: voorstel({
        beoordelingen: [
          beoordeling('TEST-uitvoerder-a', NEGATIEVE_SCORES),
          beoordeling('TEST-beheerder-b'),
        ],
      }),
      varianten: [
        variant({
          variantId: 1,
          voorstel: voorstel({
            versieId: 'TEST-versie-ac17',
            beoordelingen: [
              beoordeling('TEST-uitvoerder-a', POSITIEVE_SCORES),
              beoordeling('TEST-beheerder-b'),
            ],
          }),
        }),
      ],
    }),
  ]
  for (const geval of gevallen) {
    for (const beslissing of bepaalAlleActorBeslissingen(geval)) {
      expect(beslissing.spelregelVersie).toBe(SPELREGELVERSIE)
    }
    expect(gezamenlijk(geval).spelregelVersie).toBe(SPELREGELVERSIE)
  }

  const zonderVersie = kloon(invoer()) as unknown as Record<string, unknown>
  delete zonderVersie.spelregelVersie
  expect(() => valideerInstemmingInvoer(zonderVersie)).toThrow(/spelregelVersie/)
  expect(() => valideerInstemmingInvoer({ ...kloon(invoer()), spelregelVersie: '' })).toThrow(/spelregelVersie/)
  expect(() => bepaalActorBeslissing({ ...kloon(invoer()), spelregelVersie: '' }, 'TEST-uitvoerder-a'))
    .toThrow(Validatiefout)
})

test('AC18 onafhankelijkheid en harde regels', () => {
  const bestanden = [
    '../src/domain/instemming.ts',
    '../src/actors/instemming.ts',
    '../src/agreements/instemming.ts',
  ]
  for (const bestand of bestanden) {
    const broncode = readFileSync(new URL(bestand, import.meta.url), 'utf8')
    expect(broncode).not.toMatch(/Math\.random|Date\.now|new Date|localStorage|sessionStorage|fetch\(|document\.|window\.|from ['"]react/)
    expect(broncode).not.toMatch(/missie2|src\/simulation|openai|anthropic/i)
  }
  const actorsBron = readFileSync(new URL('../src/actors/instemming.ts', import.meta.url), 'utf8')
  const agreementsBron = readFileSync(new URL('../src/agreements/instemming.ts', import.meta.url), 'utf8')
  expect(actorsBron).toMatch(/from '\.\.\/domain\/instemming'/)
  expect(agreementsBron).toMatch(/from '\.\.\/domain\/instemming'/)
  expect(actorsBron).not.toMatch(/from '\.\.\/agreements\//)
  expect(agreementsBron).not.toMatch(/from '\.\.\/actors\//)
  expect(beslis(invoer()).soort).toBe('instemming')
})

test('AC19 synthetische tests en controle door reviewer', () => {
  const testbron = readFileSync(new URL('./instemming.test.ts', import.meta.url), 'utf8')
  expect(testbron).toContain('SYNTHETISCHE TESTGEGEVENS')
  expect(testbron).toContain('TEST-')
  expect(testbron).toContain('geen spelparameters, gewichten, scores of personages uit CAR-104')
  const productie = [
    '../src/domain/instemming.ts',
    '../src/actors/instemming.ts',
    '../src/agreements/instemming.ts',
  ].map(bestand => readFileSync(new URL(bestand, import.meta.url), 'utf8')).join('\n')
  expect(productie).not.toMatch(/CAR-104/)
  expect(gezamenlijk(invoer()).actief).toBe(true)
})

function scoresVanLijst(waarden: readonly number[]): Record<Factor, number> {
  return scores(waarden[0]!, waarden[1]!, waarden[2]!, waarden[3]!, waarden[4]!)
}

function gewichtenVanLijst(waarden: readonly number[]): Record<Factor, number> {
  return gewichten(waarden[0]!, waarden[1]!, waarden[2]!, waarden[3]!, waarden[4]!)
}

function actorInvoerMetGewichten(
  actorGewichten: Record<Factor, number>,
  factorscores: Record<Factor, number>,
  partial: Partial<InstemmingInvoer> = {},
): InstemmingInvoer {
  return invoer({
    actors: [
      actor('TEST-uitvoerder-a', actorGewichten),
      actor('TEST-beheerder-b'),
      actor('TEST-vertegenwoordiger-c'),
    ],
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', factorscores),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
    ...partial,
  })
}

type Breuk = { teller: bigint; noemer: bigint }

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

function vereenvoudig(breuk: Breuk): Breuk {
  const deler = grootsteGemeneDeler(breuk.teller, breuk.noemer)
  const teken = breuk.noemer < 0n ? -1n : 1n
  return { teller: (breuk.teller / deler) * teken, noemer: (breuk.noemer / deler) * teken }
}

function doubleNaarBreuk(waarde: number): Breuk {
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
  if (macht >= 0) return vereenvoudig({ teller: teller << BigInt(macht), noemer: 1n })
  return vereenvoudig({ teller, noemer: 1n << BigInt(-macht) })
}

function telBreukenOp(a: Breuk, b: Breuk): Breuk {
  return vereenvoudig({
    teller: a.teller * b.noemer + b.teller * a.noemer,
    noemer: a.noemer * b.noemer,
  })
}

function vermenigvuldigBreuken(a: Breuk, b: Breuk): Breuk {
  return vereenvoudig({ teller: a.teller * b.teller, noemer: a.noemer * b.noemer })
}

function exacteGewogenSom(
  factorscores: Record<Factor, number>,
  actorGewichten: Record<Factor, number>,
): Breuk {
  return FACTOREN.reduce(
    (som, factor) => telBreukenOp(
      som,
      vermenigvuldigBreuken(
        doubleNaarBreuk(factorscores[factor]),
        { teller: BigInt(actorGewichten[factor]), noemer: 1n },
      ),
    ),
    { teller: 0n, noemer: 1n },
  )
}

function volgendeToeval(staat: { waarde: number }): number {
  staat.waarde = (Math.imul(staat.waarde, 1664525) + 1013904223) >>> 0
  return staat.waarde
}

test('AC1 exacte nulgrens', () => {
  const gewichtenA = gewichtenVanLijst([4000, 3000, 2000, 500, 500])
  const scoresA = scoresVanLijst([-1, 1, 0, 2, 0])
  const gewichtenB = gewichtenVanLijst([0, 0, 1000, 4500, 4500])
  const scoresB = scoresVanLijst([-99.99, -95.48, 14.22, 17.83, -20.99])
  expect(exacteGewogenSom(scoresA, gewichtenA).teller).toBe(0n)
  expect(exacteGewogenSom(scoresB, gewichtenB).teller).toBe(0n)

  const gevalA = actorInvoerMetGewichten(gewichtenA, scoresA)
  const beslissingA = beslis(gevalA)
  expect(beslissingA.score).toBe(0)
  expect(beslissingA.soort).toBe('instemming')
  expect(berekenGewogenScore(scoresA, gewichtenA).totaal).toBe(0)

  const gevalB = actorInvoerMetGewichten(gewichtenB, scoresB)
  const beslissingB = beslis(gevalB)
  expect(beslissingB.score).toBe(0)
  expect(beslissingB.soort).toBe('instemming')
  expect(berekenGewogenScore(scoresB, gewichtenB).totaal).toBe(0)

  const gevalC = actorInvoerMetGewichten(
    gewichtenVanLijst([1, 0, 0, 0, 9999]),
    scoresVanLijst([-1, 0, 0, 0, 0]),
  )
  const beslissingC = beslis(gevalC)
  expect(beslissingC.score).toBeLessThan(0)
  expect(beslissingC.soort).toBe('afwijzing')

  const neutraalTegenvoorstel = actorInvoerMetGewichten(
    gewichtenA,
    scoresVanLijst([-3, -2, -4, -1, -5]),
    {
      varianten: [
        variant({
          variantId: 11,
          paktBezwaarAanVoor: ['TEST-uitvoerder-a'],
          voorstel: voorstel({
            versieId: 'TEST-versie-neutraal-a',
            beoordelingen: [
              beoordeling('TEST-uitvoerder-a', scoresA),
              beoordeling('TEST-beheerder-b'),
            ],
          }),
        }),
      ],
    },
  )
  const tegenA = beslis(neutraalTegenvoorstel)
  expect(tegenA.soort).toBe('tegenvoorstel')
  expect(tegenA.tegenvoorstel?.variantId).toBe(11)
  expect(tegenA.tegenvoorstel?.score).toBe(0)

  const neutraalDecimaal = actorInvoerMetGewichten(
    gewichtenB,
    scoresVanLijst([-8, -7, -6, -5, -4]),
    {
      varianten: [
        variant({
          variantId: 12,
          paktBezwaarAanVoor: ['TEST-uitvoerder-a'],
          voorstel: voorstel({
            versieId: 'TEST-versie-neutraal-b',
            beoordelingen: [
              beoordeling('TEST-uitvoerder-a', scoresB),
              beoordeling('TEST-beheerder-b'),
            ],
          }),
        }),
      ],
    },
  )
  const tegenB = beslis(neutraalDecimaal)
  expect(tegenB.soort).toBe('tegenvoorstel')
  expect(tegenB.tegenvoorstel?.variantId).toBe(12)
  expect(tegenB.tegenvoorstel?.score).toBe(0)
})

test('AC1 kleine niet-neutrale scores en rangschikking', () => {
  const gelijkeGewichten = gewichtenVanLijst([2000, 2000, 2000, 2000, 2000])
  const scoreKlein = berekenGewogenScore(scoresVanLijst([1e-20, 1e-20, 1e-20, 1e-20, 1e-20]), gelijkeGewichten)
  const scoreGroter = berekenGewogenScore(scoresVanLijst([2e-20, 2e-20, 2e-20, 2e-20, 2e-20]), gelijkeGewichten)
  const scoreTiendo = berekenGewogenScore(scoresVanLijst([1e-10, 1e-10, 1e-10, 1e-10, 1e-10]), gelijkeGewichten)
  expect(scoreKlein.totaal).toBeGreaterThan(0)
  expect(scoreGroter.totaal).toBeGreaterThan(scoreKlein.totaal)
  expect(scoreKlein.totaal).not.toBe(Number.MIN_VALUE)
  expect(scoreGroter.totaal).not.toBe(Number.MIN_VALUE)
  expect(scoreTiendo.totaal).toBeGreaterThan(9.999e-11)
  expect(scoreTiendo.totaal).toBeLessThan(1.001e-10)
  expect(scoreTiendo.totaal).not.toBe(9.999978622943217e-11)

  const kleinBesluit = beslis(actorInvoerMetGewichten(
    gelijkeGewichten,
    scoresVanLijst([1e-20, 1e-20, 1e-20, 1e-20, 1e-20]),
  ))
  expect(kleinBesluit.score).toBe(scoreKlein.totaal)
  expect(kleinBesluit.soort).toBe('instemming')

  const rangschikking = actorInvoerMetGewichten(
    gelijkeGewichten,
    scoresVanLijst([-1, -1, -1, -1, -1]),
    {
      varianten: [
        variant({
          variantId: 31,
          afstand: 1,
          paktBezwaarAanVoor: ['TEST-uitvoerder-a'],
          voorstel: voorstel({
            versieId: 'TEST-versie-klein-31',
            beoordelingen: [
              beoordeling('TEST-uitvoerder-a', scoresVanLijst([1e-20, 1e-20, 1e-20, 1e-20, 1e-20])),
              beoordeling('TEST-beheerder-b'),
            ],
          }),
        }),
        variant({
          variantId: 32,
          afstand: 5,
          paktBezwaarAanVoor: ['TEST-uitvoerder-a'],
          voorstel: voorstel({
            versieId: 'TEST-versie-klein-32',
            beoordelingen: [
              beoordeling('TEST-uitvoerder-a', scoresVanLijst([2e-20, 2e-20, 2e-20, 2e-20, 2e-20])),
              beoordeling('TEST-beheerder-b'),
            ],
          }),
        }),
      ],
    },
  )
  const gekozen = beslis(rangschikking)
  expect(gekozen.soort).toBe('tegenvoorstel')
  expect(gekozen.tegenvoorstel?.variantId).toBe(32)
  expect(gekozen.tegenvoorstel?.score).toBe(scoreGroter.totaal)
  expect(gekozen.tegenvoorstel?.rangschikkingsregel).toBe('hoogsteScore')
})

test('AC1 eigenschap exact neutrale gewogen som', () => {
  const staat = { waarde: 20270101 }
  let gecontroleerd = 0
  let pogingen = 0
  while (gecontroleerd < 16 && pogingen < 20000) {
    pogingen += 1
    const laatsteGewicht = 50 + (volgendeToeval(staat) % 1951)
    let rest = 10000 - laatsteGewicht
    const ruweGewichten = [0, 0, 0, 0, laatsteGewicht]
    for (let index = 0; index < 3; index += 1) {
      ruweGewichten[index] = volgendeToeval(staat) % (rest + 1)
      rest -= ruweGewichten[index]!
    }
    ruweGewichten[3] = rest
    const ruweScores = [0, 0, 0, 0, 0]
    for (let index = 0; index < 4; index += 1) {
      ruweScores[index] = (volgendeToeval(staat) % 17) - 8
    }
    const deelsom = ruweScores[0]! * ruweGewichten[0]!
      + ruweScores[1]! * ruweGewichten[1]!
      + ruweScores[2]! * ruweGewichten[2]!
      + ruweScores[3]! * ruweGewichten[3]!
    if (deelsom % laatsteGewicht !== 0) continue
    ruweScores[4] = -deelsom / laatsteGewicht
    if (!Number.isInteger(ruweScores[4]) || ruweScores[4]! < -100 || ruweScores[4]! > 100) continue
    const actieveFactoren = [0, 1, 2, 3, 4].filter(index => ruweScores[index] !== 0 && ruweGewichten[index] !== 0)
    if (actieveFactoren.length < 3) continue
    const actorGewichten = gewichtenVanLijst(ruweGewichten)
    const factorscores = scoresVanLijst(ruweScores)
    expect(exacteGewogenSom(factorscores, actorGewichten).teller).toBe(0n)
    expect(berekenGewogenScore(factorscores, actorGewichten).totaal).toBe(0)
    const beslissing = beslis(actorInvoerMetGewichten(actorGewichten, factorscores))
    expect(beslissing.score).toBe(0)
    expect(beslissing.soort).toBe('instemming')
    gecontroleerd += 1
  }
  expect(gecontroleerd).toBe(16)

  const vasteGevallen = [
    {
      gewichten: gewichtenVanLijst([4000, 3000, 2000, 500, 500]),
      scores: scoresVanLijst([-1, 1, 0, 2, 0]),
    },
    {
      gewichten: gewichtenVanLijst([0, 0, 1000, 4500, 4500]),
      scores: scoresVanLijst([-99.99, -95.48, 14.22, 17.83, -20.99]),
    },
    {
      gewichten: gewichtenVanLijst([2500, 2500, 2500, 1250, 1250]),
      scores: scoresVanLijst([1.5, -1.5, 0, -0.5, 0.5]),
    },
  ]
  for (const geval of vasteGevallen) {
    expect(exacteGewogenSom(geval.scores, geval.gewichten).teller).toBe(0n)
    expect(berekenGewogenScore(geval.scores, geval.gewichten).totaal).toBe(0)
    const beslissing = beslis(actorInvoerMetGewichten(geval.gewichten, geval.scores))
    expect(beslissing.score).toBe(0)
    expect(beslissing.soort).toBe('instemming')
    gecontroleerd += 1
  }
  expect(gecontroleerd).toBe(19)
})

test('AC2 varianten valideren', () => {
  const vervangenUitvoerder = invoer({
    actors: [
      actor('TEST-uitvoerder-a', ONGELIJKE_TESTGEWICHTEN),
      actor('TEST-beheerder-b'),
      actor('TEST-vertegenwoordiger-c'),
      actor('TEST-uitvoerder-d'),
    ],
    voorstel: voorstel({
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a', NEGATIEVE_SCORES),
        beoordeling('TEST-beheerder-b'),
      ],
    }),
    varianten: [
      variant({
        variantId: 21,
        paktBezwaarAanVoor: ['TEST-uitvoerder-a'],
        voorstel: voorstel({
          versieId: 'TEST-versie-vervangen-21',
          uitvoerders: ['TEST-uitvoerder-d'],
          beoordelingen: [
            beoordeling('TEST-uitvoerder-d'),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  expect(() => valideerInstemmingInvoer(vervangenUitvoerder)).toThrow(Validatiefout)
  try {
    valideerInstemmingInvoer(vervangenUitvoerder)
  } catch (fout) {
    expect(fout).toBeInstanceOf(Validatiefout)
    const melding = (fout as Validatiefout).onderdeel
    expect(melding).toMatch(/variant/i)
    expect(melding).toContain('21')
    expect(melding).toContain('TEST-uitvoerder-a')
  }

  const onbekendeActor = invoer({
    varianten: [
      variant({
        variantId: 22,
        paktBezwaarAanVoor: ['TEST-onbekende-actor'],
      }),
    ],
  })
  expect(() => valideerInstemmingInvoer(onbekendeActor)).toThrow(Validatiefout)
  try {
    valideerInstemmingInvoer(onbekendeActor)
  } catch (fout) {
    expect(fout).toBeInstanceOf(Validatiefout)
    const melding = (fout as Validatiefout).onderdeel
    expect(melding).toMatch(/variant/i)
    expect(melding).toContain('22')
    expect(melding).toContain('TEST-onbekende-actor')
  }

  const geldig = invoer({
    varianten: [
      variant({
        variantId: 23,
        paktBezwaarAanVoor: ['TEST-uitvoerder-a'],
        voorstel: voorstel({
          versieId: 'TEST-versie-geldig-23',
          beoordelingen: [
            beoordeling('TEST-uitvoerder-a', POSITIEVE_SCORES),
            beoordeling('TEST-beheerder-b'),
          ],
        }),
      }),
    ],
  })
  expect(() => valideerInstemmingInvoer(geldig)).not.toThrow()
})

test('AC3 escalatie per versie', () => {
  const versie1 = invoer({
    voorstel: voorstel({
      versieId: 'TEST-versie-v1',
      strijdigeBevoegdheden: [bron('afsprakenlog', 'TEST-conflict-v1')],
    }),
  })
  const escalatiesV1 = bepaalAlleActorBeslissingen(versie1)
  expect(escalatiesV1.every(item => item.soort === 'escalatie')).toBe(true)

  const versie2 = invoer({
    voorstel: voorstel({ versieId: 'TEST-versie-v2' }),
  })
  const instemmingV2 = bepaalAlleActorBeslissingen(versie2)
  expect(instemmingV2.every(item => item.soort === 'instemming')).toBe(true)
  const naOudeEscalatie = bepaalGezamenlijkeBeslissing(versie2, [...escalatiesV1, ...instemmingV2])
  expect(naOudeEscalatie.actief).toBe(true)
  expect(naOudeEscalatie.escalatie).toBeNull()

  const anderVoorstel = invoer({
    voorstel: voorstel({
      voorstelId: 'TEST-voorstel-ander',
      strijdigeBevoegdheden: [bron('mandaat', 'TEST-conflict-ander')],
    }),
  })
  const escalatieAnder = bepaalAlleActorBeslissingen(anderVoorstel)
  const huidigeInstemming = bepaalAlleActorBeslissingen(invoer())
  const naAnderVoorstel = bepaalGezamenlijkeBeslissing(invoer(), [
    ...escalatieAnder,
    ...huidigeInstemming,
  ])
  expect(naAnderVoorstel.actief).toBe(true)

  const andereRegels = invoer({
    spelregelVersie: 'TEST-spelregels-synthetisch-0',
    voorstel: voorstel({
      strijdigeBevoegdheden: [bron('rooster', 'TEST-conflict-regels')],
    }),
  })
  const escalatieAndereRegels = bepaalAlleActorBeslissingen(andereRegels)
  const naAndereRegels = bepaalGezamenlijkeBeslissing(invoer(), [
    ...escalatieAndereRegels,
    ...huidigeInstemming,
  ])
  expect(naAndereRegels.actief).toBe(true)

  const huidigeEscalatie = invoer({
    voorstel: voorstel({
      strijdigeBevoegdheden: [bron('afsprakenlog', 'TEST-conflict-huidig')],
    }),
  })
  const geblokkeerd = gezamenlijk(huidigeEscalatie)
  expect(geblokkeerd.actief).toBe(false)
  expect(geblokkeerd.escalatie?.afgesprokenTafel).toBe('TEST-tafel-alfa')

  const alleenBeslissingEscalatie = bepaalGezamenlijkeBeslissing(invoer(), [
    ...huidigeInstemming.map(item => ({
      ...item,
      soort: 'escalatie' as const,
    })),
  ])
  expect(alleenBeslissingEscalatie.actief).toBe(false)
  expect(alleenBeslissingEscalatie.escalatie?.afgesprokenTafel).toBe('TEST-tafel-alfa')
})

test('AC4 opruimen zonder gedragswijziging', () => {
  const domeinBron = readFileSync(new URL('../src/domain/instemming.ts', import.meta.url), 'utf8')
  const actorsBron = readFileSync(new URL('../src/actors/instemming.ts', import.meta.url), 'utf8')
  const agreementsBron = readFileSync(new URL('../src/agreements/instemming.ts', import.meta.url), 'utf8')
  expect(actorsBron).not.toMatch(/\?\? 'betrokkene'/)
  expect(domeinBron).not.toMatch(/eerdereInstemmingen: Instemming\[\]/)
  expect(domeinBron).not.toMatch(/eisAanwezig\(invoer, 'eerdereInstemmingen'/)
  expect(domeinBron).toMatch(/geschrapt veld invoer\.eerdereInstemmingen/)
  expect(domeinBron).not.toMatch(/vetorecht/)
  expect(actorsBron).not.toMatch(/vetorecht/)
  expect(agreementsBron).not.toMatch(/vetorecht/)
  expect(domeinBron).toMatch(/export function sorteerBeslissingen/)
  expect(actorsBron).toMatch(/sorteerBeslissingen/)
  expect(agreementsBron).toMatch(/sorteerBeslissingen/)
  expect(actorsBron).not.toMatch(/\.sort\(\(a, b\) =>\s*vergelijkTekst\(a\.namensActorId/)
  expect(agreementsBron).not.toMatch(/function sorteerBeslissingen/)

  const zonderOudVeld = kloon(invoer()) as unknown as Record<string, unknown>
  delete zonderOudVeld.eerdereInstemmingen
  expect(() => valideerInstemmingInvoer(zonderOudVeld)).not.toThrow()
  expect(() => valideerInstemmingInvoer({
    ...zonderOudVeld,
    eerdereInstemmingen: [],
  })).toThrow(/eerdereInstemmingen/)

  const metBetrokkenen = invoer({
    voorstel: voorstel({
      uitvoerders: ['TEST-uitvoerder-d', 'TEST-uitvoerder-a'],
      middelenbeheerders: ['TEST-beheerder-b'],
      betrokkenen: ['TEST-betrokkene-e'],
      beoordelingen: [
        beoordeling('TEST-uitvoerder-a'),
        beoordeling('TEST-uitvoerder-d'),
        beoordeling('TEST-beheerder-b'),
        beoordeling('TEST-betrokkene-e'),
      ],
    }),
  })
  const beslissingen = bepaalAlleActorBeslissingen(metBetrokkenen)
  expect(beslissingen.map(item => item.namensActorId)).toEqual([
    'TEST-beheerder-b',
    'TEST-betrokkene-e',
    'TEST-uitvoerder-a',
    'TEST-uitvoerder-d',
  ])
  expect(sorteerBeslissingen([...beslissingen].reverse()).map(item => item.namensActorId)).toEqual(
    beslissingen.map(item => item.namensActorId),
  )
  expect(beslissingen.every(item => !('vetorecht' in item))).toBe(true)
  expect(gezamenlijk(metBetrokkenen).actief).toBe(true)
})

test('AC5 controle en harde regels', () => {
  const bestanden = [
    '../src/domain/instemming.ts',
    '../src/actors/instemming.ts',
    '../src/agreements/instemming.ts',
  ]
  for (const bestand of bestanden) {
    const broncode = readFileSync(new URL(bestand, import.meta.url), 'utf8')
    expect(broncode).not.toMatch(/Math\.random|Date\.now|new Date|localStorage|sessionStorage|fetch\(|document\.|window\.|from ['"]react/)
    expect(broncode).not.toMatch(/openai|anthropic/i)
  }
  const testbron = readFileSync(new URL('./instemming.test.ts', import.meta.url), 'utf8')
  expect(testbron).toContain('SYNTHETISCHE TESTGEGEVENS')
  expect(testbron).toContain('TEST-')
  expect(testbron).toContain('AC1 exacte nulgrens')
  expect(testbron).toContain('AC2 varianten valideren')
  expect(testbron).toContain('AC3 escalatie per versie')
  expect(testbron).toContain('AC4 opruimen zonder gedragswijziging')
  expect(testbron).toContain('AC5 controle en harde regels')
  const herberekend = berekenGewogenScore(
    scoresVanLijst([-99.99, -95.48, 14.22, 17.83, -20.99]),
    gewichtenVanLijst([0, 0, 1000, 4500, 4500]),
  )
  expect(herberekend.totaal).toBe(0)
  expect(beslis(invoer()).soort).toBe('instemming')
})
