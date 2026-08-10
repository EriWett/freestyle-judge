export type TrickGuideLinkKind = "DIRECT_VIDEO" | "VIDEO_SEARCH" | "RULE_ONLY";

export interface TrickGuide {
  trickId: string;
  judgingFocus: string;
  linkKind: TrickGuideLinkKind;
  videoUrl?: string;
  videoSource?: string;
}

export const ICF_2026_APPENDIX_URL =
  "https://www.canoeicf.com/sites/default/files/2026_icf_canoe_freestyle_rules_appendices.pdf";
export const ICF_TRICKS_VIDEO_URL = "https://www.youtube.com/watch?v=32qpXDN8Jyk";

const search = (trickId: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${trickId.replaceAll("-", " ")} freestyle kayak tutorial`)}`;

const guide = (trickId: string, judgingFocus: string, video?: { url: string; source: string }): TrickGuide => ({
  trickId,
  judgingFocus,
  linkKind: video ? "DIRECT_VIDEO" : "VIDEO_SEARCH",
  videoUrl: video?.url ?? search(trickId),
  videoSource: video?.source
});

const ruleOnly = (trickId: string, judgingFocus: string): TrickGuide => ({
  trickId,
  judgingFocus,
  linkKind: "RULE_ONLY"
});

/**
 * Pedagogical support only. Scoring stays in the ruleset and the official ICF
 * appendix is authoritative. Direct clips checked 2026-08-10; an exact video
 * search is deliberately used when no stable, clear trick-specific tutorial
 * could be verified. Entry/Trophy are levels, not universal named movements.
 */
export const icf2026TrickGuides: TrickGuide[] = [
  guide("shuvit", "Se två tydliga 180° motrotationer, inte en sammanhängande 360° spin."),
  guide("spin", "Följ ett komplett, nära horisontellt varv som avslutas kontrollerat i featuren.", {
    url: "https://www.youtube.com/watch?v=OmRKlNcwa2Y", source: "Jackson Kayak · Playboating Bible"
  }),
  guide("roundhouse", "Fören är rotationscentrum och kajaken ska nå motsatt surfriktning på grönt vatten."),
  guide("back-roundhouse", "Skilj den från en spin genom akterrotationen och placeringen på vågen."),
  guide("blunt", "Fören ska vara rotationscentrum och vinkeln tydligt brantare än i en roundhouse.", {
    url: "https://www.youtube.com/watch?v=59tpk0UIA3E", source: "Seth Ashworth · How to Blunt"
  }),
  guide("back-blunt", "Titta efter aktiv akterrotation, vertikalitet och en tydlig landning."),
  guide("pan-am", "Hela kajaken ska lämna vattnet och passera den föreskrivna vertikala vinkeln."),
  guide("back-pan-am", "Kontrollera både luft, akterrotation och den vertikala tröskeln."),
  guide("donkey-flip", "Följ hela längsrotationen och att kajaken blir helt fri från vattnet."),
  guide("air-screw", "Minst halva rotationen ska ske med kajaken fri från vattnet."),
  guide("felix", "Följ båtens botten och kontrollera hur länge kajaken faktiskt är inverterad."),
  guide("flip-turn", "Sväng och brant akterrotation ska flyta ihop utan paus."),
  guide("helix", "Bedöm den inverterade delen separat från den totala horisontella rotationen."),
  guide("pirouette", "En ände ska vara tydlig pivot medan resten av kajaken sveper runt."),
  guide("cartwheel", "Räkna ändarna och kontrollera att de är nära vertikala och sammanhängande."),
  guide("split-wheel", "Se både två vertikala ändar och den horisontella riktningsändringen mellan dem."),
  guide("woo-tricky", "Räkna tre sammanhängande ändar och verifiera att första änden är aktern."),
  guide("tricky-woo", "Räkna tre sammanhängande ändar och verifiera att första änden är fören."),
  guide("tricky-loop", "Både Tricky-sekvensen och frontloopen ska vara tydliga och sammanlänkade."),
  guide("loop", "Identifiera FRONT/BACK och kontrollera full rotation samt kontrollerad avslutning."),
  guide("space-godzilla", "Se både looprotationen, minst 90° twist och att kajaken är helt luftburen."),
  guide("mc-nasty", "Ingen omstart mellan delarna; inledningen ska skapa och bära in i loopen."),
  guide("three-point-loop", "Två kompletta flippar i motsatta riktningar ska sitta ihop utan paus."),
  guide("lunar-orbit", "Se tydlig inledande rotation och obruten övergång till den vertikala delen.", {
    url: "https://www.youtube.com/watch?v=IMfZjzX6J1M", source: "Jackson Kayak · Playboating Bible"
  }),
  guide("lunar-loop", "Räkna hela kedjan och kontrollera att den avslutande frontloopen sitter ihop med Lunar Orbit."),
  guide("phonics-monkey", "Pirouetten ska vara urskiljbar och leda in i frontloopen utan ny uppställning.", {
    url: "https://www.youtube.com/watch?v=tap4JmevHBI", source: "Jackson Kayak · Playboating Bible"
  }),
  ruleOnly("trophy-1", "Använd bara den Trophy 1-definition och briefing som gäller för tävlingen."),
  ruleOnly("trophy-2", "Jämför mot tävlingens publicerade Trophy 2-definition, inte ett generellt klipp."),
  ruleOnly("trophy-3", "Definitionen måste fastställas före start; ICF-appendix och briefing gäller."),
  ruleOnly("entry-1", "Bedöm entrén enligt tävlingens fastställda nivå 1-definition."),
  ruleOnly("entry-2", "Entrén sker före tricksekvensen och ska motsvara briefingens nivå 2."),
  ruleOnly("entry-3", "Använd ICF-definition och briefing; det finns inget universellt Entry 3-klipp."),
  guide("gedi-flip", "Följ landningen på aktern och att energin bär direkt in i backloopen."),
  guide("vada-flip", "Följ landningen på fören och den obrutna övergången till frontloopen."),
  guide("side-kick", "Båda rotationsriktningarna ska vara tydliga och kajaken helt fri från vattnet."),
  guide("sasquatch", "Se en tydlig luftburen kortaxelrotation och jämför vinklarna mot ICF-appendix."),
  guide("silly-flip", "Identifiera både längs- och kortaxelrotationen samt en sammanhängande övergång.")
];
