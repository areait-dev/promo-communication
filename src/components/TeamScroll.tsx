"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { initials, type Member } from "@/data/team";

// Stessi attributi per le due copie della foto (elenco mobile e card desktop): il browser la scarica una volta sola.
// Solo la prima e' l'immagine LCP della pagina; le altre si caricano quando servono.
const foto = (i: number) => ({
  width: 1200,
  height: 1000,
  quality: 85,
  sizes: "(max-width: 900px) 308px, (max-width: 1200px) 45vw, 548px",
  loading: i === 0 ? ("eager" as const) : ("lazy" as const),
  fetchPriority: i === 0 ? ("high" as const) : undefined,
});

/**
 * Descrizione del membro. L'editor di WordPress la manda gia' dentro <p>…</p>: dentro un altro <p> il browser spezzerebbe
 * l'HTML del server e React segnalerebbe un errore di idratazione (#418). In quel caso il contenitore e' un <div>.
 */
function Desc({ html }: { html: string }) {
  const Tag = /^\s*<p[\s>]/i.test(html) ? "div" : "p";
  return <Tag className="ssr-desc" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Sezione Team: il testo scorre, la card a lato cambia con il membro al centro dello schermo. */
export function TeamScroll({ team: TEAM, linkedin }: { team: Member[]; linkedin?: string }) {
  const sec = useRef<HTMLElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const [cur, setCur] = useState(0);
  const n = TEAM.length;

  useEffect(() => {
    const check = () => {
      const el = sec.current;
      if (!el || window.innerWidth <= 900) return; // mobile: elenco normale
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      setCur(Math.min(n, Math.floor(p * (n + 1))));
    };
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; check(); });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    check();
    return () => { window.removeEventListener("resize", onScroll); window.removeEventListener("scroll", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, [n]);

  const on = (i: number) => (i === cur ? " is-on" : "");
  return (
    <section className="ssr" data-tone={cur % 5} ref={sec} style={{ ["--n" as string]: n + 1 }}>
      <div className="ssr-stage">
      <div className="wrap ssr-grid">
        <div className="ssr-text">
          {TEAM.map((m, i) => (
            <article key={m.n} className={"ssr-item" + on(i)} data-i={i} ref={(el) => { items.current[i] = el; }}>
              <h2 className="ssr-name">{m.n}</h2>
              {m.r ? <p className="ssr-role">{m.r}</p> : null}
              {m.li || linkedin ? (
                <a className="ssr-in" href={m.li || linkedin} target="_blank" rel="noopener noreferrer" tabIndex={i === cur ? 0 : -1} aria-label={m.li ? `${m.n} su LinkedIn` : "Promo Communication su LinkedIn"}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                    <rect x="2" y="9" width="4" height="12" />
                    <circle cx="4" cy="4" r="2" />
                  </svg>
                </a>
              ) : null}
              <Desc html={m.b} />
              <div className={`ssr-ph ssr-ph--m ph ph-${m.c}${m.img ? " has-img" : ""}`} aria-hidden="true">
                {m.img ? <Image src={m.img} alt="" {...foto(i)} /> : initials(m.n)}
              </div>
            </article>
          ))}
          <article className={"ssr-item ssr-join" + on(n)} data-i={n} ref={(el) => { items.current[n] = el; }}>
            <h2 className="ssr-name">La prossima vignetta potresti essere tu</h2>
            <p className="ssr-role">Posizioni aperte</p>
            <p className="ssr-desc">
              Cerchiamo persone curiose, con idee chiare e voglia di mettersi in gioco. Se pensi di poter dare una spinta al
              nostro team, mandaci il tuo CV e raccontaci chi sei.
            </p>
            <p style={{ marginTop: 28 }}>
              <Link className="pc-btn pc-btn--accent" href="/lavora-con-noi">
                Candidati <span className="pc-btn__arrow" aria-hidden="true">→</span>
              </Link>
            </p>
            <div className="ssr-ph ssr-ph--m ssr-ph--join" aria-hidden="true">
              <span>La prossima vignetta potresti essere tu</span>
            </div>
          </article>
        </div>
        <div className="ssr-side">
          <div className="ssr-card" aria-hidden="true">
            {TEAM.map((m, i) => (
              <div key={m.n} className={`ssr-ph ph ph-${m.c}${on(i)}${m.img ? " has-img" : ""}`} data-i={i}>
                {m.img ? (
                 
                  <Image src={m.img} alt={m.n} {...foto(i)} />
                ) : (
                  <>
                    <span>{initials(m.n)}</span>
                    <small>Foto di {m.n.split(" ")[0]}</small>
                  </>
                )}
              </div>
            ))}
            <div className={"ssr-ph ssr-ph--join" + on(n)} data-i={n}>
              <span>
                Lavora
                <br />
                con noi
              </span>
              <small>Posizioni aperte e candidature spontanee</small>
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
