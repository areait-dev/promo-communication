/**
 * Consenso ai cookie, per categoria. Resta nel browser (localStorage "pc-consent") per 6 mesi.
 * - Il banner scrive { v: "granted" | "denied", t }: tutte le categorie o nessuna. E' anche il formato delle scelte gia' salvate.
 * - E' letto anche { statistics, marketing, t }, per una scelta diversa tra le due categorie. Il banner oggi non la offre.
 */
export const CONSENT_KEY = "pc-consent";
export const CONSENT_CHANGE_EVENT = "pc-consent-change";
const MONTHS6 = 1000 * 60 * 60 * 24 * 182;

export type Consent = { statistics: boolean; marketing: boolean };

/** La scelta ancora valida, oppure null se non c'e' o e' scaduta. */
export function readConsent(): Consent | null {
  try {
    const c = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null") as { v?: unknown; statistics?: unknown; marketing?: unknown; t?: unknown } | null;
    if (!c || typeof c.t !== "number" || Date.now() - c.t >= MONTHS6) return null;
    if (c.v === "granted" || c.v === "denied") return { statistics: c.v === "granted", marketing: c.v === "granted" };
    if (typeof c.statistics === "boolean" && typeof c.marketing === "boolean") return { statistics: c.statistics, marketing: c.marketing };
  } catch {}
  return null;
}
