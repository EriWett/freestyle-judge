# Freestyle Judge

En fungerande offline-first MVP för administration och domarpoängsättning av freestylekajaktävlingar. Appen körs helt i webbläsaren utan konto eller backend och är optimerad för surfplatta i landscape-läge.

## Start

```bash
pnpm install
pnpm dev
```

Öppna `http://127.0.0.1:4175/`. Demo-tävlingen skapas automatiskt första gången.

```bash
pnpm test
pnpm build
```

## Informationsarkitektur

- **Översikt** - nästa start, progress, export/import och väg till huvudfunktionerna.
- **Tävlande** - snabbregistrering, redigering, borttagning och startordning.
- **Domarläge** - touchmatris, omedelbar score, bonusdocka, eventlogg, Link och Undo.
- **Resultat** - separat ranking per klass, räknade åk och full poängfördelning. Klassnamn jämförs utan hänsyn till versaler/gemener, så exempelvis `Herr` och `herr` är samma klass.
- **Trick & bonus** - tävlingsspecifik kopia av regelsystemet, inklusive egna trick och bonusar.
- **Trickguide** - sökbar ICF 2026-lista med korta svenska förklaringar, domarfokus, officiell definition och filmreferenser.
- **Ny tävling** - wizard för grunddata, feature, ruleset och en tävlingsfas.

## Arkitektur

```text
src/
  domain/          TypeScript-modell och ren scoring engine
  data/rules/      ICF 2026 och Custom / Lokal som fristående config
  data/demo.ts     Demo-tävling och exempelåk
  storage/         IndexedDB med localStorage-fallback
  pages/           UI per arbetsyta
  utils/           JSON- och CSV-export
```

`calculateRideScore(ride, ruleSet)` importerar inte React och returnerar grundpoäng, bonuspoäng, total, eventdetaljer och valideringsvarningar. `calculatePhaseScore` hanterar bästa åket, två bästa eller alla.

Varje tävling innehåller en egen kopia av valt ruleset. Ett framtida ICF 2027 kan därför läggas till som en ny fil i `src/data/rules/` utan ändringar i poängmotorn.

## Offline och data

- Tävlingsläget sparas automatiskt efter varje ändring. IndexedDB och localStorage har var sin kopia, och den senaste läsbara kopian återställs vid omladdning. Appen visar om sparandet lyckades, om bara en kopia sparades eller om båda försöken misslyckades och behöver göras om.
- Om en annan flik har sparat ändringar pausas sparandet i den äldre fliken. **Spara tävlingskopia** lägger till kopior av tävlingarna som ändrats i den fliken och läser sedan in det sparade läget. Båda versionernas åk finns kvar i separata tävlingar. Behåll fliken öppen tills kopian är sparad.
- Service workern cachar startsidan och de byggfiler den länkar till. När cachen är klar går det att ladda om appen offline.
- JSON-export innehåller hela tävlingen inklusive ruleset och åk.
- Resultat kan även exporteras som CSV.

## ICF 2026-källa och avgränsningar

ICF-profilen bygger på den officiella [2026 ICF Canoe Freestyle Rules Appendices](https://www.canoeicf.com/sites/default/files/2026_icf_canoe_freestyle_rules_appendices.pdf), Appendix 1-3 och Appendix 7. Bonusmatris, grundvärden och tröskelvärden för Clean, Super Clean, Air, Huge, Link och Style är lagrade i `src/data/rules/icf-2026.ts`.

Dokumenterade MVP-antaganden:

- MVP:n omfattar **Surface Boat**. Squirt Boat, mystery multiplier och domarsammanslagning mellan flera enheter ingår inte ännu.
- ICF-appendixen delar inte surface-tricken i Wave/Hole. De är därför märkta `BOTH` i profilen i stället för att appen gissar en begränsning. En arrangör kan ändra feature per trick i tävlingens kopia.
- ICF-formatet beror på om featuren är attainable. MVP:n använder standarden för non-attainable heat (tre åk, två bästa) när en ny ICF-tävling skapas. Namn, åktid, antal åk och poängberäkning kan redigeras för den fas som används. För äldre eller importerade tävlingar med flera faser gäller den första fasen för startordning, domarläge, resultat och CSV. Startordningen redigeras i vyn Tävlande. JSON-exporten bevarar alla faser och åk.
- "Ett trick per riktning och åk" är satt som konfigurerbar ICF-policy (`FIRST_PER_DIRECTION`). Custom-profilen tillåter upprepningar.
- Trophy Move har flera möjliga exekveringsriktningar i appendixen men visas som en enda knapp i MVP:n. Det undviker att påstå en specifik riktning; definitionen kan dupliceras lokalt vid behov.
- Huge-avstånd bestäms vid tävlingsbriefing enligt ICF. Appen registrerar att bonusen tilldelats men försöker inte avgöra avståndet automatiskt.

Poängresultatet är transparent även vid fel: en otillåten bonus eller felaktig Link räknas inte och ger en valideringsvarning.

Filmklipp i Trickguiden är pedagogiska referenser och kräver internet. Beskrivningarna finns offline. Där ett stabilt, tydligt och trickspecifikt klipp inte kunnat verifieras används en tydligt märkt YouTube-sökning. `Entry` och `Trophy Move` länkas endast till regeltexten eftersom de är tävlingsdefinierade nivåer, inte en enda universell rörelse.
