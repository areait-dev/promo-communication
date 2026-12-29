"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { PRIVACY_URL } from "@/data/contact";
import { CONSENT_CHANGE_EVENT, CONSENT_KEY, readConsent } from "@/lib/consent";

/**
 * Banner del consenso ai cookie di analisi e pubblicità (Google Tag Manager, Consent Mode).
 * - "Accetta" e "Rifiuta" hanno lo stesso peso: rifiutare costa un clic come accettare.
 * - La scelta resta nel browser per 6 mesi (vedi lib/consent), poi viene richiesta di nuovo.
 * - Il banner salva e annuncia la scelta: a caricare o fermare GTM pensa GoogleTagManager.
 * - "Gestisci cookie" nel footer riapre il banner.
 */
const OPEN_EVENT = "pc-consent-open";

type Choice = "granted" | "denied";

let reopen = false;
let opener: HTMLElement | null = null; // il "Gestisci cookie" che ha riaperto il banner: dopo la scelta riprende il focus
const subscribe = (cb: () => void) => {
  const open = () => {
    opener = document.activeElement as HTMLElement | null;
    reopen = true;
    cb();
  };
  window.addEventListener(CONSENT_CHANGE_EVENT, cb);
  window.addEventListener(OPEN_EVENT, open);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, cb);
    window.removeEventListener(OPEN_EVENT, open);
    window.removeEventListener("storage", cb);
  };
};
// 0 = non mostrare, 1 = mostra. Sul server non si mostra nulla: il banner compare dopo l'idratazione.
const snapshot = () => (readConsent() === null || reopen ? 1 : 0);

export function CookieBanner() {
  const show = useSyncExternalStore(subscribe, snapshot, () => 0);
  const box = useRef<HTMLElement>(null);

  // Riaperto dal footer: il banner sta in cima al DOM, quindi ci si porta il focus (alla prima visita invece non lo ruba).
  useEffect(() => {
    if (!show) return;
    const focus = () => box.current?.focus({ preventScroll: true });
    if (reopen) focus();
    window.addEventListener(OPEN_EVENT, focus); // gia' aperto: il secondo clic ci torna sopra
    return () => window.removeEventListener(OPEN_EVENT, focus);
  }, [show]);

  if (!show) return null;

  const choose = (v: Choice) => {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ v, t: Date.now() }));
    } catch {}
    reopen = false;
    window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
    opener?.focus({ preventScroll: true });
    opener = null;
  };

  return (
    <section ref={box} className="cc" role="region" aria-labelledby="cc-t" tabIndex={-1}>
      <h2 id="cc-t" className="cc__t">
        Cookie, ma solo se vuoi
      </h2>
      <p className="cc__p">
        Usiamo cookie di analisi e di marketing, tramite Google, per capire come viene usato il sito. Sono spenti finché non scegli. I
        cookie tecnici, invece, ci servono per farlo funzionare. Dettagli nella{" "}
        <Link href={`${PRIVACY_URL}#cookie`}>cookie policy</Link>.
      </p>
      <div className="cc__btns">
        <button type="button" className="pc-btn pc-btn--ghost" onClick={() => choose("denied")}>
          Rifiuta
        </button>
        <button type="button" className="pc-btn pc-btn--accent" onClick={() => choose("granted")}>
          Accetta
        </button>
      </div>
    </section>
  );
}

/** Pulsante del footer: riapre il banner per cambiare scelta. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Gestisci cookie
    </button>
  );
}
