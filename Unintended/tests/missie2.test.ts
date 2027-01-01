import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import {
  beoordeelMissie2,
  berekenUitkomstcellen,
  herhaalKeuze,
  herhaalKopie,
  vergelijkProeven,
  voerProefUit,
  type ExtraActie,
  type Missie2Scenario,
  type Proef,
  type ProefInvoer,
} from '../src/simulation/missie2'

/**
 * VOORBEELD — verzonnen scenario.
 * Alle waarden hieronder zijn fictief en horen alleen bij deze tests.
 * Dit is geen echte scenario-inhoud.
 */
const voorbeeldScenario: Missie2Scenario = {
  versie: 'voorbeeld-fictief-1',
  tijdstippen: {
    eersteVerzending: 100,
    wijzigingNaGesprek: 5,
    opnieuwVersturen: 140,
    schermVerversen: 150,
    waarneming: 160,
    aankomstDirect: 130,
    aankomstVertraagd: 200,
    dienstwissel: 170,
    taakWaarneming: 180,
  },
  gesprekken: [
    { id: 'gesprek-vroeg', tijdstip: 80 },
    { id: 'gesprek-laat', tijdstip: 120 },
  ],
  acties: ['geen', 'opnieuw', 'verversen'],
  inhoud: {
    voorWijziging: 'VOORBEELD-OUD',
    naWijziging: 'VOORBEELD-NIEUW',
  },
  bestemming: {
    verzender: 'bron-voorbeeld',
    ontvanger: 'doel-voorbeeld',
    scherm: 'scherm-voorbeeld',
  },
  roosters: [
    { id: 'rooster-wissel', teamVoorWissel: 'team-alfa', teamNaWissel: 'team-beta' },
    { id: 'rooster-vast', teamVoorWissel: 'team-alfa', teamNaWissel: 'team-alfa' },
    { id: 'rooster-anders', teamVoorWissel: 'team-gamma', teamNaWissel: 'team-delta' },
  ],
  werelden: [
    {
      id: 'profiel-stil',
      mechanismen: {
        correctieVertrektNiet: true,
        oudBerichtOverschrijft: false,
        taakBlijftBijVorigTeam: false,
        correctieVertraagd: false,
      },
    },
    {
      id: 'profiel-traag',
      mechanismen: {
        correctieVertrektNiet: false,
        oudBerichtOverschrijft: false,
        taakBlijftBijVorigTeam: true,
        correctieVertraagd: true,
      },
    },
    {
      id: 'profiel-vast',
      mechanismen: {
        correctieVertrektNiet: false,
        oudBerichtOverschrijft: true,
        taakBlijftBijVorigTeam: false,
        correctieVertraagd: false,
      },
    },
  ],
}

function invoer(partial: Partial<ProefInvoer> & Pick<ProefInvoer, 'id'>): ProefInvoer {
  return {
    tijdstip: 10,
    wereldId: 'profiel-stil',
    gesprekId: 'gesprek-laat',
    actie: 'geen',
    roosterId: 'rooster-wissel',
    ...partial,
  }
}

function draai(partial: Partial<ProefInvoer> & Pick<ProefInvoer, 'id'>): Proef {
  return voerProefUit(voorbeeldScenario, invoer(partial))
}

function verwachteCel(
  scenario: Missie2Scenario,
  wereldId: string,
  gesprekId: string,
  actie: ExtraActie,
): { uit: string[]; in: string[]; scherm: string } {
  const wereld = scenario.werelden.find(item => item.id === wereldId)
  const gesprek = scenario.gesprekken.find(item => item.id === gesprekId)
  if (!wereld || !gesprek) throw new Error('Voorbeeldinvoer ontbreekt')
  const wijziging = gesprek.tijdstip + scenario.tijdstippen.wijzigingNaGesprek
  const eerste = wijziging <= scenario.tijdstippen.eersteVerzending
    ? scenario.inhoud.naWijziging
    : scenario.inhoud.voorWijziging
  const berichten = [{ inhoud: eerste, aankomst: scenario.tijdstippen.eersteVerzending }]
  if (wijziging > scenario.tijdstippen.eersteVerzending && !wereld.mechanismen.correctieVertrektNiet) {
    berichten.push({
      inhoud: scenario.inhoud.naWijziging,
      aankomst: wereld.mechanismen.correctieVertraagd
        ? scenario.tijdstippen.aankomstVertraagd
        : scenario.tijdstippen.aankomstDirect,
    })
  }
  if (actie === 'opnieuw') {
    berichten.push({
      inhoud: scenario.inhoud.naWijziging,
      aankomst: scenario.tijdstippen.opnieuwVersturen,
    })
  }
  const uit = berichten.map(item => item.inhoud)
  const ontvangen = berichten.filter(item => item.aankomst <= scenario.tijdstippen.waarneming)
  const inn = ontvangen.map(item => item.inhoud)
  let scherm = ontvangen[0]?.inhoud ?? scenario.inhoud.voorWijziging
  if (!wereld.mechanismen.oudBerichtOverschrijft) {
    scherm = ontvangen[ontvangen.length - 1]?.inhoud ?? scherm
  } else if (actie === 'verversen') {
    const zichtbaar = ontvangen.filter(item => item.aankomst <= scenario.tijdstippen.schermVerversen)
    scherm = zichtbaar[zichtbaar.length - 1]?.inhoud ?? scherm
  }
  return { uit, in: inn, scherm }
}

test('AC1 combineert mechanismen met wisselende roosters', () => {
  const stil = draai({ id: 'ac1-stil', wereldId: 'profiel-stil' })
  expect(stil.uitkomst.uit).toHaveLength(1)
  expect(stil.uitkomst.scherm).toBe('VOORBEELD-OUD')

  const vast = draai({ id: 'ac1-vast', wereldId: 'profiel-vast' })
  expect(vast.uitkomst.uit.length).toBeGreaterThan(1)
  expect(vast.uitkomst.in.length).toBeGreaterThan(1)
  expect(vast.uitkomst.scherm).toBe('VOORBEELD-OUD')

  const traag = draai({
    id: 'ac1-traag',
    wereldId: 'profiel-traag',
    roosterId: 'rooster-wissel',
  })
  expect(traag.uitkomst.uit.length).toBeGreaterThan(1)
  expect(traag.uitkomst.in).toHaveLength(1)
  expect(traag.uitkomst.taakBij).toBe('team-alfa')
  expect(traag.uitkomst.juisteTeam).toBe('team-beta')

  const anderRooster = draai({
    id: 'ac1-rooster',
    wereldId: 'profiel-traag',
    roosterId: 'rooster-anders',
  })
  expect(anderRooster.uitkomst.taakBij).toBe('team-gamma')
  expect(anderRooster.uitkomst.juisteTeam).toBe('team-delta')
  expect(anderRooster.uitkomst.taakBij).not.toBe(traag.uitkomst.taakBij)

  const gecombineerd = voerProefUit(voorbeeldScenario, invoer({
    id: 'ac1-combi',
    wereldId: 'profiel-vast',
    roosterId: 'rooster-wissel',
  }))
  const wereld = voorbeeldScenario.werelden.find(item => item.id === 'profiel-vast')
  if (!wereld) throw new Error('Voorbeeldwereld ontbreekt')
  const combiScenario: Missie2Scenario = {
    ...voorbeeldScenario,
    werelden: [{
      id: 'profiel-combi',
      mechanismen: {
        ...wereld.mechanismen,
        taakBlijftBijVorigTeam: true,
        correctieVertraagd: true,
      },
    }],
  }
  const combi = voerProefUit(combiScenario, invoer({
    id: 'ac1-combi-run',
    wereldId: 'profiel-combi',
  }))
  expect(combi.uitkomst.scherm).toBe('VOORBEELD-OUD')
  expect(combi.uitkomst.taakBij).toBe('team-alfa')
  expect(gecombineerd.uitkomst.scherm).toBe('VOORBEELD-OUD')
})

test('AC2 bewaart de gegevens van een proef', () => {
  const proef = draai({ id: 'ac2', tijdstip: 42, seed: 7 })
  expect(proef.tijdstip).toBe(42)
  expect(proef.versie).toBe('voorbeeld-fictief-1')
  expect(proef.bestemming).toBe('doel-voorbeeld')
  expect(proef.inhoud).toBe(proef.uitkomst.scherm)
  expect(proef.beginstand.scenarioVersie).toBe('voorbeeld-fictief-1')
  expect(proef.beginstand.gesprekId).toBe('gesprek-laat')
  expect(proef.beginstand.actie).toBe('geen')
  expect(proef.seed).toBe(7)
  expect(proef.gebeurtenissen.length).toBeGreaterThan(3)
  const tijden = proef.gebeurtenissen.map(item => item.tijdstip)
  expect(tijden).toEqual([...tijden].sort((a, b) => a - b))
  expect(proef.gebeurtenissen.some(item => item.soort === 'gesprek')).toBe(true)
  expect(proef.gebeurtenissen.some(item => item.soort === 'verzonden')).toBe(true)
  expect(proef.gebeurtenissen.some(item => item.soort === 'scherm')).toBe(true)
  expect(proef.gebeurtenissen.find(item => item.soort === 'verzonden')?.tijdstip)
    .toBeLessThan(proef.gebeurtenissen.find(item => item.soort === 'gesprek')?.tijdstip ?? 0)
  for (const item of proef.gebeurtenissen) {
    expect(item.versie.length).toBeGreaterThan(0)
    expect(item.bestemming.length).toBeGreaterThan(0)
    expect(item.inhoud.length).toBeGreaterThan(0)
  }
})

test('AC3 herhaalt een kopie met één gewijzigde omstandigheid', () => {
  const origineel = draai({ id: 'ac3-bron', gesprekId: 'gesprek-laat', actie: 'geen' })
  const { oorsprong, kopie } = herhaalKopie(
    voorbeeldScenario,
    origineel,
    { actie: 'opnieuw' },
    'ac3-kopie',
    11,
  )
  expect(oorsprong).toEqual(origineel)
  expect(kopie.beginstand.gesprekId).toBe(origineel.beginstand.gesprekId)
  expect(kopie.beginstand.gesprekTijd).toBe(origineel.beginstand.gesprekTijd)
  expect(kopie.beginstand.wereldId).toBe(origineel.beginstand.wereldId)
  expect(kopie.beginstand.roosterId).toBe(origineel.beginstand.roosterId)
  expect(kopie.beginstand.mechanismen).toEqual(origineel.beginstand.mechanismen)
  expect(kopie.omstandigheden.actie).toBe('opnieuw')
  expect(origineel.omstandigheden.actie).toBe('geen')
  expect(kopie.uitkomst.scherm).not.toBe(origineel.uitkomst.scherm)
})

test('AC4 rondt missie 2 alleen af bij voldoende bewijs', () => {
  const fout1 = draai({ id: 'ac4-fout-1' })
  const fout2 = draai({ id: 'ac4-fout-2', tijdstip: 12 })
  const onderscheid = draai({ id: 'ac4-onderscheid', actie: 'opnieuw', tijdstip: 13 })
  const volledig = beoordeelMissie2([fout1, fout2, onderscheid])
  expect(volledig.herhaaldeFout).toBe(true)
  expect(volledig.onderscheidendeVergelijking).toBe(true)
  expect(volledig.afgerond).toBe(true)

  expect(beoordeelMissie2([fout1, fout2]).afgerond).toBe(false)
  expect(beoordeelMissie2([fout1, onderscheid]).afgerond).toBe(false)

  const combiA = draai({ id: 'ac4-combi-a', wereldId: 'profiel-traag' })
  const combiB = draai({ id: 'ac4-combi-b', wereldId: 'profiel-traag', tijdstip: 14 })
  const combinatie = beoordeelMissie2([combiA, combiB])
  expect(combinatie.onverwachteCombinatie).toBe(true)
  expect(combinatie.reproduceerbaar).toBe(true)
  expect(combinatie.afgerond).toBe(false)

  const afwijkend: Proef = {
    ...combiB,
    uitkomst: { ...combiB.uitkomst, scherm: 'VOORBEELD-NIEUW', fout: false },
  }
  const nietReproduceerbaar = beoordeelMissie2([combiA, afwijkend])
  expect(nietReproduceerbaar.afgerond).toBe(false)
})

test('AC5 markeert meerdere gelijktijdige veranderingen als onbeslist', () => {
  const basis = draai({ id: 'ac5-basis', gesprekId: 'gesprek-laat', actie: 'geen' })
  const enkel = draai({ id: 'ac5-enkel', gesprekId: 'gesprek-laat', actie: 'opnieuw' })
  const dubbel = draai({
    id: 'ac5-dubbel',
    gesprekId: 'gesprek-vroeg',
    actie: 'opnieuw',
  })
  expect(vergelijkProeven(basis, dubbel).status).toBe('onbeslist')
  expect(vergelijkProeven(basis, dubbel).gewijzigd.length).toBeGreaterThan(1)
  expect(vergelijkProeven(basis, enkel).status).toBe('onderscheidend')
  expect(beoordeelMissie2([basis, enkel, draai({ id: 'ac5-herhaal' })]).afgerond).toBe(true)
})

test('AC6 bewaart een proef met een effect buiten het model', () => {
  const binnen = draai({ id: 'ac6-binnen' })
  const buiten = draai({
    id: 'ac6-buiten',
    buitenModel: 'voorbeeld-ontbrekende-bezetting',
  })
  const oordeel = beoordeelMissie2([binnen, buiten])
  expect(oordeel.onbeoordeelbaar).toBe(true)
  expect(oordeel.afgerond).toBe(false)
  expect(oordeel.ontbrekendeWaarneming).toBe('voorbeeld-ontbrekende-bezetting')
  expect(oordeel.bewaardeProeven.map(item => item.id)).toEqual(['ac6-binnen', 'ac6-buiten'])
  expect(vergelijkProeven(binnen, buiten).status).toBe('onbeoordeelbaar')
})

test('AC7 berekent een fictieve voorbeeldsituatie', () => {
  const start = draai({
    id: 'ac7-start',
    wereldId: 'profiel-traag',
    roosterId: 'rooster-wissel',
  })
  const zonderWissel = draai({
    id: 'ac7-zonder-wissel',
    wereldId: 'profiel-traag',
    roosterId: 'rooster-vast',
  })
  const zonderTeamwissel = voerProefUit({
    ...voorbeeldScenario,
    werelden: [{
      id: 'profiel-traag-zonder-taakfout',
      mechanismen: {
        correctieVertrektNiet: false,
        oudBerichtOverschrijft: false,
        taakBlijftBijVorigTeam: false,
        correctieVertraagd: true,
      },
    }],
  }, invoer({ id: 'ac7-zonder-taak', wereldId: 'profiel-traag-zonder-taakfout' }))
  const zonderVertraging = voerProefUit({
    ...voorbeeldScenario,
    werelden: [{
      id: 'profiel-direct',
      mechanismen: {
        correctieVertrektNiet: false,
        oudBerichtOverschrijft: false,
        taakBlijftBijVorigTeam: true,
        correctieVertraagd: false,
      },
    }],
  }, invoer({ id: 'ac7-direct', wereldId: 'profiel-direct' }))
  const herhaling = draai({
    id: 'ac7-controle',
    wereldId: 'profiel-traag',
    roosterId: 'rooster-wissel',
    tijdstip: 20,
  })

  expect(start.uitkomst.taakBij).toBe(start.beginstand.teamVoorWissel)
  expect(start.uitkomst.taakBij).not.toBe(start.uitkomst.juisteTeam)
  expect(zonderWissel.uitkomst.taakBij).toBe(zonderWissel.uitkomst.juisteTeam)
  expect(zonderTeamwissel.uitkomst.taakBij).toBe(zonderTeamwissel.uitkomst.juisteTeam)
  expect(zonderVertraging.uitkomst.taakBij).toBe(zonderVertraging.uitkomst.juisteTeam)
  expect(herhaling.uitkomst.taakBij).toBe(start.uitkomst.taakBij)

  const andereTeams = draai({
    id: 'ac7-andere-invoer',
    wereldId: 'profiel-traag',
    roosterId: 'rooster-anders',
  })
  expect(andereTeams.uitkomst.taakBij).toBe('team-gamma')
  expect(andereTeams.uitkomst.taakBij).not.toBe(start.uitkomst.taakBij)
})

test('AC8 berekent alle 18 uitkomsten uit de regels', () => {
  const cellen = berekenUitkomstcellen(voorbeeldScenario, 'rooster-wissel', 30)
  expect(cellen).toHaveLength(18)
  for (const cel of cellen) {
    const verwacht = verwachteCel(voorbeeldScenario, cel.wereldId, cel.gesprekId, cel.actie)
    expect(cel.uit).toEqual(verwacht.uit)
    expect(cel.in).toEqual(verwacht.in)
    expect(cel.scherm).toBe(verwacht.scherm)
  }

  const gewijzigd: Missie2Scenario = {
    ...voorbeeldScenario,
    inhoud: { voorWijziging: 'VOORBEELD-OUD-B', naWijziging: 'VOORBEELD-NIEUW-B' },
    tijdstippen: { ...voorbeeldScenario.tijdstippen, aankomstVertraagd: 145 },
  }
  const andere = berekenUitkomstcellen(gewijzigd, 'rooster-wissel', 31)
  expect(andere).toHaveLength(18)
  expect(andere.map(cel => cel.scherm + cel.in.join(','))).not.toEqual(
    cellen.map(cel => cel.scherm + cel.in.join(',')),
  )
  const trageCel = andere.find(cel =>
    cel.wereldId === 'profiel-traag' && cel.gesprekId === 'gesprek-laat' && cel.actie === 'geen')
  expect(trageCel?.in).toContain('VOORBEELD-NIEUW-B')
  expect(trageCel?.scherm).toBe('VOORBEELD-NIEUW-B')
})

test('AC1 twee mechanismen en herhaalde fouten zonder vergelijking ronden niet af', () => {
  const fout1 = draai({ id: 'nieuw-ac1-a', wereldId: 'profiel-traag' })
  const fout2 = draai({ id: 'nieuw-ac1-b', wereldId: 'profiel-traag', tijdstip: 12 })
  expect(fout1.uitkomst.fout).toBe(true)
  expect(fout2.uitkomst.fout).toBe(true)
  expect(fout1.omstandigheden).toEqual(fout2.omstandigheden)

  const oordeel = beoordeelMissie2([fout1, fout2])
  expect(oordeel.herhaaldeFout).toBe(true)
  expect(oordeel.onderscheidendeVergelijking).toBe(false)
  expect(oordeel.onverwachteCombinatie).toBe(true)
  expect(oordeel.reproduceerbaar).toBe(true)
  expect(oordeel.afgerond).toBe(false)
})

test('AC2 rondt alleen af met een onderscheidende vergelijking van een instelling', () => {
  function reeks(
    wereldId: string,
    vergelijking: Partial<ProefInvoer>,
  ): ReturnType<typeof beoordeelMissie2> {
    const fout1 = draai({ id: wereldId + '-fout-1', wereldId })
    const fout2 = draai({ id: wereldId + '-fout-2', wereldId, tijdstip: 12 })
    const andere = draai({ id: wereldId + '-vergelijk', wereldId, tijdstip: 13, ...vergelijking })
    return beoordeelMissie2([fout1, fout2, andere])
  }

  const enkelStil = reeks('profiel-stil', { actie: 'opnieuw' })
  expect(enkelStil.herhaaldeFout).toBe(true)
  expect(enkelStil.onderscheidendeVergelijking).toBe(true)
  expect(enkelStil.afgerond).toBe(true)

  const enkelTraag = reeks('profiel-traag', { actie: 'opnieuw' })
  expect(enkelTraag.herhaaldeFout).toBe(true)
  expect(enkelTraag.onderscheidendeVergelijking).toBe(true)
  expect(enkelTraag.afgerond).toBe(true)

  const meerdereStil = reeks('profiel-stil', { gesprekId: 'gesprek-vroeg', actie: 'opnieuw' })
  expect(meerdereStil.herhaaldeFout).toBe(true)
  expect(meerdereStil.onbeslist).toBe(true)
  expect(meerdereStil.onderscheidendeVergelijking).toBe(false)
  expect(meerdereStil.afgerond).toBe(false)

  const meerdereTraag = reeks('profiel-traag', { gesprekId: 'gesprek-vroeg', actie: 'opnieuw' })
  expect(meerdereTraag.herhaaldeFout).toBe(true)
  expect(meerdereTraag.onbeslist).toBe(true)
  expect(meerdereTraag.onderscheidendeVergelijking).toBe(false)
  expect(meerdereTraag.afgerond).toBe(false)

  const gelijkStil = reeks('profiel-stil', { actie: 'verversen' })
  expect(gelijkStil.herhaaldeFout).toBe(true)
  expect(gelijkStil.onderscheidendeVergelijking).toBe(false)
  expect(gelijkStil.afgerond).toBe(false)

  const gelijkTraag = reeks('profiel-traag', { actie: 'verversen' })
  expect(gelijkTraag.herhaaldeFout).toBe(true)
  expect(gelijkTraag.onderscheidendeVergelijking).toBe(false)
  expect(gelijkTraag.afgerond).toBe(false)
})

test('AC9 is deterministisch en onafhankelijk van de browser', () => {
  const keuze = invoer({ id: 'ac9', tijdstip: 99, seed: 3 })
  const { eerste, tweede } = herhaalKeuze(voorbeeldScenario, keuze)
  expect(tweede).toEqual(eerste)
  expect(tweede.gebeurtenissen).toEqual(eerste.gebeurtenissen)
  expect(tweede.uitkomst).toEqual(eerste.uitkomst)

  const bron = readFileSync(new URL('../src/simulation/missie2.ts', import.meta.url), 'utf8')
  expect(bron).not.toMatch(/Math\.random|Date\.now|new Date|localStorage|sessionStorage|fetch\(|document\.|window\.|from ['"]react/)
})
