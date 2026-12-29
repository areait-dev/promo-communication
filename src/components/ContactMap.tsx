"use client";

import { useEffect, useRef, useState } from "react";
import { CONSENT_CHANGE_EVENT, useConsent } from "./CookieBanner";

/**
 * Mappa di Google nel pannello dei recapiti. L'iframe (e quindi ogni collegamento a Google) parte solo con "Accetta" nel
 * banner dei cookie oppure premendo "Carica la mappa"; il pulsante vale per la visita in corso e non cambia la scelta salvata.
 * Senza scelta o dopo "Rifiuta" restano l'indirizzo e il pulsante. Una nuova scelta dal banner annulla il clic sul pulsante.
 */
export function ContactMap({ address, src, link }: { address: readonly [string, string]; src: string; link: string }) {
  const consent = useConsent();
  const [asked, setAsked] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const show = asked || consent === "granted";

  useEffect(() => {
    const reset = () => setAsked(false);
    window.addEventListener(CONSENT_CHANGE_EVENT, reset);
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, reset);
  }, []);

  // il pulsante sparisce con il clic: il focus passa alla mappa, altrimenti tornerebbe all'inizio della pagina
  useEffect(() => {
    if (asked) frame.current?.focus({ preventScroll: true });
  }, [asked]);

  return (
    <div className={"ct-map" + (show ? "" : " ct-map--ask")}>
      {show ? (
        <iframe
          ref={frame}
          title={`Mappa: ${address[0]}, ${address[1]}`}
          src={src}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        ></iframe>
      ) : (
        <div className="ct-map__ask">
          <address>
            {address[0]}
            <br />
            {address[1]}
          </address>
          <button type="button" className="pc-btn pc-btn--on-brand" onClick={() => setAsked(true)}>
            Carica la mappa
          </button>
          <small>La mappa è di Google e può usare cookie.</small>
        </div>
      )}
      <a className="ct-maplink" href={link} target="_blank" rel="noopener noreferrer">
        Apri in Google Maps <span aria-hidden="true">→</span>
      </a>
    </div>
  );
}
