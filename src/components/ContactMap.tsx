"use client";

import { useEffect, useRef, useState } from "react";
import { CONSENT_CHANGE_EVENT, readConsent } from "@/lib/consent";

/**
 * Mappa di Google nel pannello dei recapiti. L'iframe (e quindi ogni collegamento a Google) parte solo premendo
 * "Carica la mappa", anche per chi ha accettato i cookie. Vale per la visita in corso; "Rifiuta" la toglie.
 */
export function ContactMap({ address, src, link }: { address: readonly [string, string]; src: string; link: string }) {
  const [show, setShow] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const onChoice = () => {
      const c = readConsent();
      if (!c?.statistics && !c?.marketing) setShow(false);
    };
    window.addEventListener(CONSENT_CHANGE_EVENT, onChoice);
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, onChoice);
  }, []);

  // il pulsante sparisce con il clic: il focus passa alla mappa, altrimenti tornerebbe all'inizio della pagina
  useEffect(() => {
    if (show) frame.current?.focus({ preventScroll: true });
  }, [show]);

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
          <button type="button" className="pc-btn pc-btn--on-brand" onClick={() => setShow(true)}>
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
