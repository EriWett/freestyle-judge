import type { LocalizedText } from "../domain/models";

export type TrickGuideLinkKind = "DIRECT_VIDEO" | "VIDEO_SEARCH" | "RULE_ONLY";

export interface TrickGuide {
  trickId: string;
  judgingFocus: LocalizedText;
  linkKind: TrickGuideLinkKind;
  videoUrl?: string;
  videoSource?: string;
}

export const ICF_2026_APPENDIX_URL =
  "https://www.canoeicf.com/sites/default/files/2026_cfr_appendices_track_change.pdf";
export const ICF_TRICKS_VIDEO_URL = "https://www.youtube.com/watch?v=32qpXDN8Jyk";

const search = (trickId: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${trickId.replaceAll("-", " ")} freestyle kayak tutorial`)}`;

const guide = (trickId: string, judgingFocus: LocalizedText, video?: { url: string; source: string }): TrickGuide => ({
  trickId,
  judgingFocus,
  linkKind: video ? "DIRECT_VIDEO" : "VIDEO_SEARCH",
  videoUrl: video?.url ?? search(trickId),
  videoSource: video?.source
});

const ruleOnly = (trickId: string, judgingFocus: LocalizedText): TrickGuide => ({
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
  guide("shuvit", { en: "Look for two distinct 180° rotations in opposite directions, not one continuous 360° spin.", sv: "Se två tydliga 180° motrotationer, inte en sammanhängande 360° spin." }),
  guide("spin", { en: "Follow a complete, near-horizontal rotation that finishes under control in the feature.", sv: "Följ ett komplett, nära horisontellt varv som avslutas kontrollerat i featuren." }, {
    url: "https://www.youtube.com/watch?v=OmRKlNcwa2Y", source: "Jackson Kayak · Playboating Bible"
  }),
  guide("roundhouse", { en: "The bow is the pivot; the boat should reach the opposite surf direction on green water.", sv: "Fören är rotationscentrum och kajaken ska nå motsatt surfriktning på grönt vatten." }),
  guide("back-roundhouse", { en: "Distinguish it from a spin by the stern pivot and its position on the wave.", sv: "Skilj den från en spin genom akterrotationen och placeringen på vågen." }),
  guide("blunt", { en: "The bow must be the pivot and the vertical angle clearly steeper than a roundhouse.", sv: "Fören ska vara rotationscentrum och vinkeln tydligt brantare än i en roundhouse." }, {
    url: "https://www.youtube.com/watch?v=59tpk0UIA3E", source: "Seth Ashworth · How to Blunt"
  }),
  guide("back-blunt", { en: "Look for an active stern pivot, the required vertical angle and a clear landing.", sv: "Titta efter aktiv akterrotation, vertikalitet och en tydlig landning." }),
  guide("pan-am", { en: "The whole boat must become aerial and pass the required vertical angle.", sv: "Hela kajaken ska lämna vattnet och passera den föreskrivna vertikala vinkeln." }),
  guide("back-pan-am", { en: "Confirm the aerial phase, stern pivot and required vertical threshold.", sv: "Kontrollera både luft, akterrotation och den vertikala tröskeln." }),
  guide("donkey-flip", { en: "Track the full longitudinal rotation and confirm that the boat becomes fully aerial.", sv: "Följ hela längsrotationen och att kajaken blir helt fri från vattnet." }),
  guide("air-screw", { en: "At least half of the rotation must take place with the boat clear of the water.", sv: "Minst halva rotationen ska ske med kajaken fri från vattnet." }),
  guide("felix", { en: "Track the hull and verify how much of the rotation is genuinely inverted.", sv: "Följ båtens botten och kontrollera hur länge kajaken faktiskt är inverterad." }),
  guide("flip-turn", { en: "The turn and steep stern rotation must connect without a pause.", sv: "Sväng och brant akterrotation ska flyta ihop utan paus." }),
  guide("helix", { en: "Judge the inverted portion separately from the total horizontal rotation.", sv: "Bedöm den inverterade delen separat från den totala horisontella rotationen." }),
  guide("pirouette", { en: "One end must form a clear pivot while the rest of the boat rotates around it.", sv: "En ände ska vara tydlig pivot medan resten av kajaken sveper runt." }),
  guide("cartwheel", { en: "Count the ends and verify that they meet the angle requirement and remain continuous.", sv: "Räkna ändarna och kontrollera att de är nära vertikala och sammanhängande." }),
  guide("split-wheel", { en: "Identify both ends and the required horizontal linking rotation between them.", sv: "Se både två vertikala ändar och den horisontella riktningsändringen mellan dem." }),
  guide("woo-tricky", { en: "Count three continuous ends and verify that the sequence begins on the stern.", sv: "Räkna tre sammanhängande ändar och verifiera att första änden är aktern." }),
  guide("tricky-woo", { en: "Count three continuous ends and verify that the sequence begins on the bow.", sv: "Räkna tre sammanhängande ändar och verifiera att första änden är fören." }),
  guide("tricky-loop", { en: "Both the Tricky sequence and front loop must be distinct and directly connected.", sv: "Både Tricky-sekvensen och frontloopen ska vara tydliga och sammanlänkade." }),
  guide("loop", { en: "Identify Front or Back and confirm a complete flip with a controlled finish.", sv: "Identifiera FRONT/BACK och kontrollera full rotation samt kontrollerad avslutning." }),
  guide("space-godzilla", { en: "Confirm the loop, at least 90° of twist and a fully aerial phase.", sv: "Se både looprotationen, minst 90° twist och att kajaken är helt luftburen." }),
  guide("mc-nasty", { en: "There is no reset between parts; the entry rotation must carry directly into the loop.", sv: "Ingen omstart mellan delarna; inledningen ska skapa och bära in i loopen." }),
  guide("three-point-loop", { en: "The back flip and front flip must connect continuously without a pause.", sv: "Två kompletta flippar i motsatta riktningar ska sitta ihop utan paus." }),
  guide("lunar-orbit", { en: "Look for a clear entry rotation and an uninterrupted transition into the vertical element.", sv: "Se tydlig inledande rotation och obruten övergång till den vertikala delen." }, {
    url: "https://www.youtube.com/watch?v=IMfZjzX6J1M", source: "Jackson Kayak · Playboating Bible"
  }),
  guide("lunar-loop", { en: "Track the full sequence and confirm that the final front loop remains connected to the Lunar Orbit.", sv: "Räkna hela kedjan och kontrollera att den avslutande frontloopen sitter ihop med Lunar Orbit." }),
  guide("phonics-monkey", { en: "The pirouette must be identifiable and lead into the front loop without a reset.", sv: "Pirouetten ska vara urskiljbar och leda in i frontloopen utan ny uppställning." }, {
    url: "https://www.youtube.com/watch?v=tap4JmevHBI", source: "Jackson Kayak · Playboating Bible"
  }),
  ruleOnly("trophy-1", { en: "Use only the Trophy Move 1 definition and briefing adopted for the competition.", sv: "Använd bara den Trophy 1-definition och briefing som gäller för tävlingen." }),
  ruleOnly("trophy-2", { en: "Compare with the competition's published Trophy Move 2 definition, not a generic clip.", sv: "Jämför mot tävlingens publicerade Trophy 2-definition, inte ett generellt klipp." }),
  ruleOnly("trophy-3", { en: "The definition must be established before competition; the ICF appendix and briefing govern.", sv: "Definitionen måste fastställas före start; ICF-appendix och briefing gäller." }),
  ruleOnly("entry-1", { en: "Judge the entry against the competition's adopted Level 1 definition.", sv: "Bedöm entrén enligt tävlingens fastställda nivå 1-definition." }),
  ruleOnly("entry-2", { en: "The entry precedes the move sequence and must meet the briefing's Level 2 standard.", sv: "Entrén sker före tricksekvensen och ska motsvara briefingens nivå 2." }),
  ruleOnly("entry-3", { en: "Use the ICF definition and briefing; there is no universal Entry 3 demonstration.", sv: "Använd ICF-definition och briefing; det finns inget universellt Entry 3-klipp." }),
  guide("gedi-flip", { en: "Watch the stern landing and confirm that the energy carries directly into the back loop.", sv: "Följ landningen på aktern och att energin bär direkt in i backloopen." }),
  guide("vada-flip", { en: "Watch the bow landing and the uninterrupted transition into the front loop.", sv: "Följ landningen på fören och den obrutna övergången till frontloopen." }),
  guide("side-kick", { en: "Both longitudinal rotations must be clear and the boat fully aerial.", sv: "Båda rotationsriktningarna ska vara tydliga och kajaken helt fri från vattnet." }),
  guide("sasquatch", { en: "Look for a clear aerial short-axis rotation and check the angles against the ICF appendix.", sv: "Se en tydlig luftburen kortaxelrotation och jämför vinklarna mot ICF-appendix." }),
  guide("silly-flip", { en: "Identify both the longitudinal- and short-axis rotations and a continuous transition between them.", sv: "Identifiera både längs- och kortaxelrotationen samt en sammanhängande övergång." })
];
