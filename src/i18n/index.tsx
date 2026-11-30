import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CountingMethod, DirectionType, FeatureType, LocalizedText, RideDirection } from "../domain/models";

export type Language = "en" | "sv";

const STORAGE_KEY = "freestyle-judge-language";

const en = {
  loading: "Loading local competition data…",
  loadFailed: "Could not read local competition data. Check browser storage and try again.",
  retryLoad: "Retry loading", retrySave: "Retry saving",
  savePending: "Saving on this device…", saveComplete: "Saved on this device",
  savePrimaryOnly: "Saved in IndexedDB. Browser backup unavailable.",
  saveFallbackOnly: "Saved in browser backup. IndexedDB unavailable.",
  saveFailed: "Save failed. Keep this page open and retry, or export the competition as JSON from Overview.",
  saveConflict: "Save paused. Another tab saved changes. Keep this tab open and save your changes as a competition copy.",
  recoveryFailed: "Could not save your competition copy. Keep this tab open and try again.",
  keepConflictCopy: "Save competition copy", conflictCopySuffix: "(tab copy)",
  singlePhaseNotice: "Judging, results and CSV use the first phase ({phase}). All phases are included in the JSON export.",
  dashboard: "Dashboard", competitors: "Competitors", results: "Results", rules: "Tricks & bonuses", guides: "Trick guide",
  activeCompetition: "Active competition", mainNavigation: "Main navigation", mobileNavigation: "Mobile navigation",
  newCompetition: "New competition", newShort: "+ New", goDashboard: "Go to dashboard",
  language: "Language", english: "English", swedish: "Svenska",
  deleteCompetitionConfirm: "Delete {name}? This action cannot be undone.",
  competitionHub: "Competition hub", exportJson: "Export JSON", resultsCsv: "Results CSV", import: "Import",
  importFailed: "Import failed.", currentPhase: "Current phase", rideInProgress: "Ride in progress", nextStart: "Next start",
  phaseComplete: "Phase complete", ride: "Ride", allRidesRegistered: "All rides are registered",
  continueScoring: "Continue scoring", startScoring: "Start scoring", progress: "Progress",
  ridesComplete: "{complete} of {total} rides complete", registeredCompetitors: "competitors", ridesPerPerson: "rides per person",
  rideTime: "ride time", latestRecorded: "Latest recorded", points: "points", noCompletedRides: "No completed rides yet.",
  competitorsAction: "Add competitors and edit start order", resultsAction: "Ranking and counting rides",
  rulesAction: "Edit this competition's ruleset", deleteCompetition: "Delete competition",
  startList: "Start list", competitorsLead: "Add competitors quickly. The form is ready for the next start number after every registration.",
  registered: "registered", startNumber: "Start no.", name: "Name", club: "Club", class: "Class", add: "+ Add",
  order: "Order", start: "Start", rides: "Rides", actions: "Actions", save: "Save", cancel: "Cancel", edit: "Edit",
  moveUp: "Move up", moveDown: "Move down", deleteCompetitor: "Delete {name}",
  deleteCompetitorConfirm: "Delete #{number} {name} and all of this competitor's recorded rides?",
  emptyStartList: "The start list is empty", emptyStartListHelp: "Add the first competitor above. The start number is shown prominently in scoring mode.",
  resultsByClass: "Results by class", bestRideCounts: "The best ride counts", bestTwoCount: "The two best rides count", allRidesCount: "All rides count",
  classRankingLead: "Each class has its own ranking. Select a competitor to view the full score breakdown.",
  liveLocal: "LIVE · LOCAL", place: "Place", counting: "Counting", counts: "COUNTS", noTricksRecorded: "No tricks recorded.",
  noCompetitors: "No competitors yet", addStartListFirst: "Add competitors to the start list first.",
  selected: "SELECTED", direction: "Direction", replaceTrick: "Replace trick", delete: "Delete", overview: "Dashboard",
  time: "TIME", currentScore: "CURRENT SCORE", finishRide: "Finish ride ✓", chooseReplacement: "Choose a new trick for the selected event",
  trick: "TRICK", score: "SCORE", recorded: "RECORDED", liveLog: "Live log", recordedTricks: "Recorded tricks",
  basePoints: "Base points", pressFirstTrick: "Tap the first trick", firstTrickHelp: "It appears here immediately. The latest action can always be undone.",
  base: "Base", bonus: "Bonus", total: "TOTAL",
  wizardDetails: "Details", wizardFeature: "Feature", wizardRules: "Ruleset", wizardFormat: "Format",
  step: "Step {current} / 4", competitionName: "Competition name", date: "Date", location: "Location",
  locationPlaceholder: "e.g. Millau Whitewater Course", newCompetitionName: "New freestyle competition",
  waveHelp: "Moves on a wave or green water", holeHelp: "Vertical moves in a hole", customHelp: "A custom competition feature",
  official: "OFFICIAL", flexible: "FLEXIBLE", chosen: "✓ Selected", choose: "Select",
  icfRulesHelp: "Official base values, bonus tiers and competition defaults from the ICF 2026 appendices.",
  customRulesHelp: "A simple profile for clubs, beginners and playful formats. Everything can be edited.",
  competitionPhases: "Competition phase", phasesHelp: "A new competition has one judging and ranking phase.",
  phaseName: "Name", rideCount: "Number of rides", rideTimeSeconds: "Ride time (sec)",
  scoringMethod: "Counting method", back: "← Back", continue: "Continue →", createCompetition: "Create competition ✓",
  competitionCopy: "Competition-specific copy", rulesLead: "Changes apply only to {name}. The original profile is not changed.",
  resetIcf: "Reset ICF defaults", resetIcfConfirm: "Reset ICF 2026 tricks and bonuses to their defaults for this competition?",
  trickMatrix: "Trick matrix", tricks: "tricks", newTrick: "New trick", baseScore: "Base score", feature: "Feature", group: "Group",
  enabled: "On", action: "Action", both: "Both", one: "One", none: "None", disable: "Disable", enable: "Enable",
  bonuses: "Bonuses", duplicate: "Duplicate", allowedBonuses: "Allowed bonuses", bonusDefinitions: "Bonus definitions",
  newBonus: "New bonus", createBonus: "+ Create bonus", ruleBased: "Rule-based", makeFixed: "Make fixed", deleteTrickConfirm: "Delete {name} from this competition?",
  deleteBonusConfirm: "Delete bonus {name}?", competitionSpecificTrick: "Competition-specific trick.", competitionSpecificBonus: "Competition-specific bonus.", copySuffix: "copy",
  trickGuide: "Trick guide", guideLead: "Concise ICF-based descriptions, judging focus and video references for all {count} surface-boat moves in this ruleset.",
  collectionVideo: "Trick collection ↗", officialRules: "Official rules ↗", videoCaveatTitle: "Video trains the eye — the rules decide.",
  videoCaveat: "Clips and search results are learning aids. Angles, completion and validation requirements must always be judged against the ICF 2026 appendices and the competition briefing. Video requires internet; the descriptions remain available offline.",
  searchTricks: "Search tricks", searchPlaceholder: "e.g. loop, aerial or combo", shown: "of {total} shown", filterCategory: "Filter trick category",
  judgingFocus: "Judging focus", ruleDefinition: "ICF definition ↗", briefingDefinition: "Definition depends on the competition briefing",
  watchClip: "Watch short instruction clip", searchClips: "Search current clips", youtubeSearch: "YouTube · exact trick search", noMatches: "No tricks match.", clearFilter: "Clear filters",
  unknownWarning: "This score contains a validation warning.", unknownTrickWarning: "The trick is missing or disabled.", invalidDirectionWarning: "The selected direction is not valid for this trick.", duplicateTrickWarning: "This trick and direction already count in the ride.", duplicateBonusWarning: "The same bonus can only count once per trick.", ineligibleBonusWarning: "This bonus is not allowed for the trick.", invalidLinkWarning: "Link requires two adjacent, mutually linked tricks.",
  all: "All", allPhase: "All", heat: "Heat", semifinal: "Semifinal", final: "Final",
  fixedPoints: "Points", formulaBase: "base", invalidImport: "The file is not a valid Freestyle Judge competition.",
  exportTrickList: "Export trick list", importTrickList: "Import trick list", trickListHelp: "Save a custom list of tricks and bonuses, then import it into another competition. Import replaces this competition’s current tricks and bonuses only.", importTrickListConfirm: "Replace this competition’s {tricks} tricks and {bonuses} bonuses with the imported list? Rides and competitors are not changed.", trickListImportFailed: "The file is not a valid Freestyle Judge trick list."
} as const;

const sv: Record<keyof typeof en, string> = {
  loading: "Laddar lokal tävlingsdata…",
  loadFailed: "Kunde inte läsa lokal tävlingsdata. Kontrollera webbläsarens lagring och försök igen.",
  retryLoad: "Försök läsa igen", retrySave: "Försök spara igen",
  savePending: "Sparar på enheten…", saveComplete: "Sparat på enheten",
  savePrimaryOnly: "Sparat i IndexedDB. Webbläsarens reservlagring är otillgänglig.",
  saveFallbackOnly: "Sparat i webbläsarens reservlagring. IndexedDB är otillgängligt.",
  saveFailed: "Sparandet misslyckades. Behåll sidan öppen och försök igen, eller exportera tävlingen som JSON från Översikt.",
  saveConflict: "Sparandet pausades. En annan flik har sparat ändringar. Behåll fliken öppen och spara dina ändringar som en tävlingskopia.",
  recoveryFailed: "Tävlingskopian kunde inte sparas. Behåll fliken öppen och försök igen.",
  keepConflictCopy: "Spara tävlingskopia", conflictCopySuffix: "(flikkopia)",
  singlePhaseNotice: "Domarläge, resultat och CSV använder första fasen ({phase}). JSON-exporten innehåller alla faser.",
  dashboard: "Översikt", competitors: "Tävlande", results: "Resultat", rules: "Trick & bonus", guides: "Trickguide",
  activeCompetition: "Aktiv tävling", mainNavigation: "Huvudnavigering", mobileNavigation: "Mobil navigering",
  newCompetition: "Ny tävling", newShort: "+ Ny", goDashboard: "Gå till översikten",
  language: "Språk", english: "English", swedish: "Svenska",
  deleteCompetitionConfirm: "Ta bort {name}? Den här åtgärden kan inte ångras.",
  competitionHub: "Tävlingscentral", exportJson: "Exportera JSON", resultsCsv: "Resultat CSV", import: "Importera",
  importFailed: "Importen misslyckades.", currentPhase: "Aktuell fas", rideInProgress: "Pågående åk", nextStart: "Nästa start",
  phaseComplete: "Fasen är klar", ride: "Åk", allRidesRegistered: "Alla åk är registrerade",
  continueScoring: "Fortsätt domarläge", startScoring: "Starta domarläge", progress: "Genomförande",
  ridesComplete: "{complete} av {total} åk klara", registeredCompetitors: "tävlande", ridesPerPerson: "åk per person",
  rideTime: "åktid", latestRecorded: "Senast registrerat", points: "poäng", noCompletedRides: "Inga avslutade åk ännu.",
  competitorsAction: "Lägg till och ändra startordning", resultsAction: "Ranking och räknade åk",
  rulesAction: "Redigera tävlingens ruleset", deleteCompetition: "Ta bort tävlingen",
  startList: "Startlista", competitorsLead: "Lägg till snabbt. Formuläret är redo för nästa startnummer direkt efter varje registrering.",
  registered: "registrerade", startNumber: "Startnr", name: "Namn", club: "Klubb", class: "Klass", add: "+ Lägg till",
  order: "Ordning", start: "Start", rides: "Åk", actions: "Åtgärder", save: "Spara", cancel: "Avbryt", edit: "Redigera",
  moveUp: "Flytta upp", moveDown: "Flytta ner", deleteCompetitor: "Ta bort {name}",
  deleteCompetitorConfirm: "Ta bort #{number} {name} och personens registrerade åk?",
  emptyStartList: "Startlistan är tom", emptyStartListHelp: "Lägg till första tävlande ovan. Startnumret visas extra stort i domarläget.",
  resultsByClass: "Resultat per klass", bestRideCounts: "Bästa åket räknas", bestTwoCount: "De två bästa åken räknas", allRidesCount: "Alla åk räknas",
  classRankingLead: "Varje klass har en egen ranking. Tryck på en tävlande för full poängfördelning.",
  liveLocal: "LIVE · LOKALT", place: "Plac.", counting: "Räknat", counts: "RÄKNAS", noTricksRecorded: "Inga trick registrerade.",
  noCompetitors: "Inga tävlande ännu", addStartListFirst: "Lägg till startlistan först.",
  selected: "VALD", direction: "Riktning", replaceTrick: "Byt trick", delete: "Ta bort", overview: "Översikt",
  time: "TID", currentScore: "AKTUELL POÄNG", finishRide: "Avsluta åk ✓", chooseReplacement: "Välj nytt trick för markerad rad",
  trick: "TRICK", score: "POÄNG", recorded: "REGISTRERAD", liveLog: "Live logg", recordedTricks: "Registrerade trick",
  basePoints: "Grundpoäng", pressFirstTrick: "Tryck på första tricket", firstTrickHelp: "Det visas här direkt. Senaste trycket kan alltid ångras.",
  base: "Grund", bonus: "Bonus", total: "TOTAL",
  wizardDetails: "Grunduppgifter", wizardFeature: "Tävlingsplats", wizardRules: "Regelverk", wizardFormat: "Format",
  step: "Steg {current} / 4", competitionName: "Tävlingsnamn", date: "Datum", location: "Plats",
  locationPlaceholder: "Ex. Forsen, Falun", newCompetitionName: "Ny freestyletävling",
  waveHelp: "Trick på våg eller green water", holeHelp: "Vertikala trick i en vals", customHelp: "Egen typ av tävlingsfeature",
  official: "OFFICIELL", flexible: "FLEXIBEL", chosen: "✓ Vald", choose: "Välj",
  icfRulesHelp: "Officiella grundvärden, bonusnivåer och tävlingsformat från ICF 2026-appendixen.",
  customRulesHelp: "Enkel startprofil för klubb, nybörjare och lekfulla format. Allt kan ändras.",
  competitionPhases: "Tävlingsfas", phasesHelp: "En ny tävling har en fas för bedömning och resultat.",
  phaseName: "Namn", rideCount: "Antal åk", rideTimeSeconds: "Åktid (sek)",
  scoringMethod: "Räknas", back: "← Tillbaka", continue: "Fortsätt →", createCompetition: "Skapa tävling ✓",
  competitionCopy: "Tävlingsspecifik kopia", rulesLead: "Ändringar gäller endast {name}. Originalprofilen påverkas inte.",
  resetIcf: "Återställ ICF-standard", resetIcfConfirm: "Återställ ICF 2026-trick och bonusar till standard för just den här tävlingen?",
  trickMatrix: "Trickmatris", tricks: "trick", newTrick: "Nytt trick", baseScore: "Grundpoäng", feature: "Feature", group: "Grupp",
  enabled: "På", action: "Åtgärd", both: "Båda", one: "En", none: "Ingen", disable: "Inaktivera", enable: "Aktivera",
  bonuses: "Bonusar", duplicate: "Duplicera", allowedBonuses: "Tillåtna bonusar", bonusDefinitions: "Bonusdefinitioner",
  newBonus: "Ny bonus", createBonus: "+ Skapa bonus", ruleBased: "Regelstyrd", makeFixed: "Gör fast", deleteTrickConfirm: "Ta bort {name} från den här tävlingen?",
  deleteBonusConfirm: "Ta bort bonusen {name}?", competitionSpecificTrick: "Tävlingsspecifikt trick.", competitionSpecificBonus: "Tävlingsspecifik bonus.", copySuffix: "kopia",
  trickGuide: "Trickguide", guideLead: "Korta ICF-baserade beskrivningar, domarfokus och filmreferenser för samtliga {count} surface-boat-trick i regelprofilen.",
  collectionVideo: "Samlingsfilm ↗", officialRules: "Officiell regeltext ↗", videoCaveatTitle: "Film hjälper ögat – regeltexten avgör.",
  videoCaveat: "Klipp och sökträffar är pedagogiska referenser. Vinklar, avslut och godkännandekrav bedöms alltid mot ICF 2026-appendixen och tävlingens briefing. Film kräver internet; beskrivningarna finns kvar offline.",
  searchTricks: "Sök trick", searchPlaceholder: "Exempel: loop, aerial eller combo", shown: "av {total} visas", filterCategory: "Filtrera trickkategori",
  judgingFocus: "Domarfokus", ruleDefinition: "ICF-definition ↗", briefingDefinition: "Definitionen beror på tävlingens briefing",
  watchClip: "Se kort instruktionsklipp", searchClips: "Sök aktuella klipp", youtubeSearch: "YouTube · exakt tricksökning", noMatches: "Inga trick matchar.", clearFilter: "Rensa filter",
  unknownWarning: "Poängen innehåller en valideringsvarning.", unknownTrickWarning: "Tricket saknas eller är inaktiverat.", invalidDirectionWarning: "Vald riktning är inte giltig för tricket.", duplicateTrickWarning: "Tricket och riktningen räknas redan i åket.", duplicateBonusWarning: "Samma bonus kan bara räknas en gång per trick.", ineligibleBonusWarning: "Bonusen är inte tillåten för tricket.", invalidLinkWarning: "Link kräver två intilliggande och ömsesidigt länkade trick.",
  all: "Alla", allPhase: "Alla", heat: "Heat", semifinal: "Semifinal", final: "Final",
  fixedPoints: "Poäng", formulaBase: "bas", invalidImport: "Filen innehåller inte en giltig Freestyle Judge-tävling.",
  exportTrickList: "Exportera tricklista", importTrickList: "Importera tricklista", trickListHelp: "Spara en egen lista med trick och bonusar och importera den till en annan tävling. Importen ersätter endast tävlingens nuvarande trick och bonusar.", importTrickListConfirm: "Ersätt tävlingens {tricks} trick och {bonuses} bonusar med den importerade listan? Åk och tävlande ändras inte.", trickListImportFailed: "Filen innehåller inte en giltig Freestyle Judge-tricklista."
};

export type MessageKey = keyof typeof en;
type Params = Record<string, string | number>;

interface I18nValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: MessageKey, params?: Params) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function preferredLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "sv") return stored;
  } catch {
    // The browser language is available even when storage is blocked.
  }
  return navigator.language.toLowerCase().startsWith("sv") ? "sv" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(preferredLanguage);
  const setLanguage = (next: Language) => {
    setLanguageState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The selected language still applies to this page.
    }
  };
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  const value = useMemo<I18nValue>(() => ({
    language,
    setLanguage,
    t: (key, params) => Object.entries(params ?? {}).reduce((text, [name, replacement]) => text.replaceAll(`{${name}}`, String(replacement)), (language === "sv" ? sv : en)[key])
  }), [language]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used within I18nProvider");
  return context;
}

export function localize(value: LocalizedText | string | undefined, language: Language): string {
  if (!value) return "";
  return typeof value === "string" ? value : value[language] || value.en || value.sv;
}

export function directionText(type: DirectionType, language: Language): string {
  const labels: Record<Language, Record<DirectionType, string>> = {
    en: { LEFT_RIGHT: "Left / right", FRONT_BACK: "Front / back", ONE_DIRECTION: "One direction", NONE: "No direction" },
    sv: { LEFT_RIGHT: "Vänster / höger", FRONT_BACK: "Framåt / bakåt", ONE_DIRECTION: "En riktning", NONE: "Ingen riktning" }
  };
  return labels[language][type];
}

export function rideDirectionText(direction: RideDirection, language: Language): string {
  if (direction === "LEFT") return language === "sv" ? "Vänster" : "Left";
  if (direction === "RIGHT") return language === "sv" ? "Höger" : "Right";
  if (direction === "FRONT") return language === "sv" ? "Framåt" : "Front";
  if (direction === "BACK") return language === "sv" ? "Bakåt" : "Back";
  return "";
}

export function phaseText(name: string, language: Language): string {
  const normalized = name.trim().toLowerCase();
  if (normalized === "heat") return "Heat";
  if (normalized === "semifinal") return language === "sv" ? "Semifinal" : "Semifinal";
  if (normalized === "final") return "Final";
  if (normalized === "alla" || normalized === "all") return language === "sv" ? "Alla" : "All";
  return name;
}

export function featureText(feature: FeatureType, language: Language): string {
  if (feature === "HOLE") return language === "sv" ? "Hole / vals" : "Hole";
  if (feature === "WAVE") return "Wave";
  return language === "sv" ? "Egen feature" : "Custom feature";
}

export function countingText(method: CountingMethod, language: Language): string {
  if (language === "sv") return method === "BEST" ? "Bästa åket" : method === "BEST_TWO" ? "Två bästa" : "Alla åk";
  return method === "BEST" ? "Best ride" : method === "BEST_TWO" ? "Best two" : "All rides";
}

export function warningText(code: string, language: Language, fallback: string): string {
  const keyByCode: Record<string, MessageKey> = {
    UNKNOWN_TRICK: "unknownTrickWarning", INVALID_DIRECTION: "invalidDirectionWarning", DUPLICATE_TRICK: "duplicateTrickWarning",
    DUPLICATE_BONUS: "duplicateBonusWarning", INELIGIBLE_BONUS: "ineligibleBonusWarning", INVALID_LINK: "invalidLinkWarning"
  };
  const key = keyByCode[code];
  return key ? (language === "sv" ? sv[key] : en[key]) : fallback || (language === "sv" ? sv.unknownWarning : en.unknownWarning);
}

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, t } = useI18n();
  return (
    <div className={compact ? "language-toggle compact" : "language-toggle"} role="group" aria-label={t("language")}>
      <button className={language === "en" ? "active" : ""} onClick={() => setLanguage("en")} aria-pressed={language === "en"}>EN</button>
      <button className={language === "sv" ? "active" : ""} onClick={() => setLanguage("sv")} aria-pressed={language === "sv"}>SV</button>
    </div>
  );
}
