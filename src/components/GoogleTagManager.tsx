"use client";

import { useEffect } from "react";
import { CONSENT_CHANGE_EVENT, readConsent, type Consent } from "@/lib/consent";

/**
 * Google Tag Manager solo dopo il consenso.
 * - Senza almeno una categoria accettata non c'e' nessuno script, nessun dataLayer e nessuna richiesta a Google.
 * - Al primo caricamento il dataLayer riparte vuoto: quello che e' successo prima del si' non viene inviato.
 * - Uno script gia' caricato non si puo' togliere: se si ritira una categoria la pagina si ricarica.
 * - Senza "statistiche" Google Analytics resta spento anche se GTM e' caricato per il marketing (ga-disable).
 *   Gli altri tag vanno legati alla loro categoria dentro Tag Manager.
 */
const GTM_ID = "GTM-N49MLKQV";
const GA_ID = "G-6HVJWKXXEJ"; // la proprieta' Google Analytics configurata nel contenitore

type Win = Window & { dataLayer?: unknown[]; [key: `ga-disable-${string}`]: boolean };

let loaded: Consent | null = null; // categorie con cui GTM e' stato caricato in questa pagina

// gtag vuole l'oggetto "arguments", non un array
const gtag: (...args: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  (window as unknown as Win).dataLayer!.push(arguments);
};

const signals = (c: Consent) => {
  const marketing = c.marketing ? "granted" : "denied";
  return { ad_storage: marketing, ad_user_data: marketing, ad_personalization: marketing, analytics_storage: c.statistics ? "granted" : "denied" };
};

/** Cancella i cookie di Google Analytics e Google Ads rimasti da un consenso non piu' valido. */
function clearCookies(c: Consent) {
  const parts = location.hostname.split(".");
  const domains = ["", ...parts.slice(0, -1).map((_, i) => "; domain=." + parts.slice(i).join("."))];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if ((!c.statistics && /^_(ga|gid|gat)/.test(name)) || (!c.marketing && /^_gc(l|_)/.test(name)))
      for (const d of domains) document.cookie = `${name}=; Max-Age=0; path=/${d}`;
  }
}

function sync() {
  const w = window as unknown as Win;
  const c = readConsent() ?? { statistics: false, marketing: false };
  w[`ga-disable-${GA_ID}`] = !c.statistics; // prima di tutto il resto: ferma anche gli invii di chiusura pagina
  clearCookies(c);

  if (loaded) {
    if ((loaded.statistics && !c.statistics) || (loaded.marketing && !c.marketing)) location.reload();
    else if (loaded.statistics !== c.statistics || loaded.marketing !== c.marketing) gtag("consent", "update", signals((loaded = c)));
    return;
  }
  if (!c.statistics && !c.marketing) return;

  loaded = c;
  w.dataLayer = [];
  gtag("consent", "default", signals({ statistics: false, marketing: false }));
  gtag("consent", "update", signals(c));
  w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(script);
}

export function GoogleTagManager() {
  useEffect(() => {
    sync();
    window.addEventListener(CONSENT_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync); // scelta cambiata in un'altra scheda
    return () => {
      window.removeEventListener(CONSENT_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return null;
}
