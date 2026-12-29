"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, ViewTransition } from "react";
import { createPortal } from "react-dom";
import { pImg, type Project } from "@/data/projects";
import { prefersReduced, projHref, vars } from "@/lib/ui";

const CHIPS = ["Tutti", "Brand Identity", "Digital & Web", "Social Media", "Shooting foto/video", "Event Management"];

// dimensioni della miniatura (mobile / touch): fisse, per non causare CLS
const THUMB_W = 128;
const THUMB_H = 97;

const alt = (p: Project) => `Anteprima del progetto ${p.name}`;

// anteprima al passaggio del mouse (320px, ingrandita di 1.12): lazy, cosi' su touch (dove e' nascosta) non si scarica
const PREVIEW = { width: 320, height: 320, sizes: "360px", quality: 80 } as const;

function Preview({ p, i }: { p: Project; i: number }) {
  return (
    <div className="pl-img" data-i={i}>
      {/* sfondo sfocato: decorativo, l'alt descrittivo sta sull'immagine in primo piano */}
      <Image className="pl-img-bg" src={pImg(p.img!)} alt="" {...PREVIEW} />
      <Image className="pl-img-fg" src={pImg(p.img!)} alt={alt(p)} {...PREVIEW} />
    </div>
  );
}

/**
 * Elenco progetti. Su desktop con mouse: anteprima che segue il cursore senza coprire settore e tag; Esc la chiude.
 * Su mobile / touch: miniatura sempre visibile in ogni riga.
 * `portfolio` aggiunge filtri e ordinamento; `service` è l'elenco compatto nelle pagine dei servizi.
 */
export function ProjectList({ list, mode }: { list: Project[]; mode: "portfolio" | "service" }) {
  const ul = useRef<HTMLUListElement>(null);
  const prevEl = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false); // true solo sul client
  const [cat, setCat] = useState("");
  const [sort, setSort] = useState("new");
  const portfolio = mode === "portfolio";
  const Heading = portfolio ? "h2" : "h3"; // nelle pagine servizio il titolo di sezione è già un h2
  const items = list;
  // categorie del filtro: nel portfolio quelle fisse; nella pagina di un servizio solo quelle dei suoi lavori
  const chips = portfolio ? CHIPS : ["Tutti", ...Array.from(new Set(list.flatMap((p) => p.cats))).filter((c) => CHIPS.includes(c))];
  const showFilters = portfolio || chips.length > 2;

  // anteprima agganciata al cursore
  useEffect(() => {
    const listEl = ul.current, prev = prevEl.current;
    if (!mounted || !listEl || !prev) return;
    const imgs = prev.querySelectorAll<HTMLElement>(".pl-img");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = prefersReduced();
    const W = 320, H = 243, GAP = 20;
    const BESIDE = 0.6, STACKED = 0.75, SMALLEST = 0.35; // scale della scheda: di fianco al nome, sopra o sotto la riga
    let mx = 0, my = 0, x = 0, y = 0, vx = 0, rot = 0, s = 0.85, op = 0, top = 0, active = -1;
    let dismissed = -1; // riga chiusa con Esc: non si riapre finche' il puntatore non ne esce
    let row: Element | null = null;
    let raf: number | null = null;

    // Fascia orizzontale libera tra le etichette (settore a sinistra, tag di servizio a destra) delle righe
    // che la scheda, centrata in cy e alta h, andrebbe a toccare.
    const free = (cy: number, h: number) => {
      let left = 8, right = window.innerWidth - 16;
      listEl.querySelectorAll(".pl-sector, .pl-cats span").forEach((el) => {
        const b = el.getBoundingClientRect();
        if (!b.width || b.bottom < cy - h / 2 - 8 || b.top > cy + h / 2 + 8) return;
        if (el.classList.contains("pl-sector")) left = Math.max(left, b.right + GAP);
        else right = Math.min(right, b.left - GAP);
      });
      return { left, right };
    };

    // Posizione e scala della scheda. Di fianco al nome se c'e' posto; altrimenti sopra o sotto la riga.
    // `right` e' il limite che la scheda non supera nemmeno durante il movimento.
    const target = () => {
      const listBox = listEl.getBoundingClientRect();
      const roof = Math.max(8, listBox.top), floor = Math.min(window.innerHeight - 8, listBox.bottom);
      const rowBox = row!.getBoundingClientRect();
      const name = row!.querySelector(".pl-name")!.getBoundingClientRect().right + 14; // + scarto dell'animazione del nome
      let cy = Math.max(roof + H / 2, Math.min(floor - H / 2, my));
      let f = free(cy, H);
      let left = Math.max(f.left, name + GAP);
      let k = Math.min(1, (f.right - left) / W);
      let tx = mx + GAP;
      if (k < BESIDE) {
        const h = H * STACKED;
        cy = rowBox.bottom + 8 + h <= floor ? rowBox.bottom + 8 + h / 2 : rowBox.top - 8 - h / 2;
        f = free(cy, h);
        left = f.left;
        k = Math.min(STACKED, (f.right - left) / W);
        tx = mx - (W * k) / 2;
      }
      if (k < SMALLEST) k = 0; // nessun posto libero: meglio niente scheda che etichette coperte
      return { x: Math.max(left, Math.min(tx, f.right - W * k)), y: cy - H / 2, k, right: f.right };
    };
    const loop = () => { if (!raf) raf = requestAnimationFrame(frame); };
    function show(i: number, el: Element | null) {
      const was = active;
      active = i;
      if (el) row = el;
      listEl!.classList.toggle("has-hover", i >= 0);
      listEl!.querySelectorAll(".pl-row").forEach((r) => r.classList.toggle("is-on", +r.getAttribute("data-i")! === i));
      imgs.forEach((im) => im.classList.toggle("is-on", +im.getAttribute("data-i")! === i));
      if (i >= 0 && fine) {
        top = 1;
        if (was < 0) { const tg = target(); x = tg.x; y = tg.y; s = 0.85 * tg.k; }
        else s *= 0.96; // cambio progetto: piccolo "pop"
      } else top = 0;
      loop();
    }
    function frame() {
      raf = null;
      // a scheda chiusa resta dov'e' e sfuma, rimpicciolendo
      const tg = top && row ? target() : { x, y, k: Math.min(s, 0.85), right: Infinity };
      const k = reduce ? 1 : 0.22;
      const px = x;
      x += (tg.x - x) * k;
      y += (tg.y - y) * k;
      s += (tg.k - s) * (reduce ? 1 : 0.2);
      s = Math.min(s, top ? tg.k : 1);
      x = Math.min(x, tg.right - W * s); // mai sopra i tag, neanche a meta' strada
      vx = x - px;
      op += ((tg.k ? top : 0) - op) * (reduce ? 1 : 0.25);
      rot += ((reduce ? 0 : Math.max(-6, Math.min(6, vx * 0.5))) - rot) * 0.2;
      prev!.style.transform = `translate3d(${x}px,${y}px,0) rotate(${rot}deg) scale(${s})`;
      prev!.style.opacity = String(op);
      if (Math.abs(tg.x - x) > 0.3 || Math.abs(tg.y - y) > 0.3 || Math.abs(tg.k - s) > 0.003 || Math.abs((tg.k ? top : 0) - op) > 0.01 || Math.abs(rot) > 0.05) loop();
    }
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      const r = (e.target as Element).closest(".pl-row");
      const i = r ? +r.getAttribute("data-i")! : -1;
      if (i === dismissed && i >= 0) return;
      dismissed = -1;
      if (i !== active) show(i, r);
      else loop();
    };
    const onLeave = () => {
      dismissed = -1;
      show(-1, null);
    };
    // Esc chiude l'anteprima senza spostare mouse o focus (WCAG 1.4.13)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || active < 0) return;
      dismissed = active;
      show(-1, null);
    };
    const onScroll = () => { if (active >= 0) show(-1, null); };
    listEl.addEventListener("pointermove", onMove);
    listEl.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("keydown", onKey);
    const rows = Array.from(listEl.querySelectorAll<HTMLElement>(".pl-row"));
    const handlers = rows.map((r) => {
      const f = () => {
        const b = r.getBoundingClientRect();
        mx = b.left + b.width * 0.55;
        my = b.top + b.height / 2;
        show(+r.getAttribute("data-i")!, r);
      };
      r.addEventListener("focus", f);
      r.addEventListener("blur", onLeave);
      return f;
    });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      listEl.removeEventListener("pointermove", onMove);
      listEl.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("keydown", onKey);
      rows.forEach((r, k) => {
        r.removeEventListener("focus", handlers[k]);
        r.removeEventListener("blur", onLeave);
      });
    };
  }, [mounted]);

  // animazione di riordino
  useEffect(() => {
    const el = ul.current;
    if (!portfolio || !el) return;
    el.classList.remove("pl-resort");
    void el.offsetWidth;
    el.classList.add("pl-resort");
  }, [sort, portfolio]);

  const shown = portfolio
    ? list.map((p, i) => ({ p, i })).sort((a, b) => {
        if (sort === "name" || sort === "name-desc") {
          const c = a.p.name.localeCompare(b.p.name, "it");
          return sort === "name" ? c : -c;
        }
        const d = a.p.o - b.p.o;
        return sort === "new" ? -d : d;
      })
    : list.map((p, i) => ({ p, i }));

  return (
    <>
      {showFilters && (
        <div className="pl-filters pc-reveal" role="toolbar" aria-label="Filtra i progetti per categoria">
          <div className="pl-chips">
            {chips.map((c, i) => {
              const val = i === 0 ? "" : c;
              const on = cat === val;
              return (
                <button key={c} type="button" className={"pl-chip" + (on ? " is-on" : "")} aria-pressed={on} onClick={() => setCat(val)}>
                  {c}
                </button>
              );
            })}
          </div>
          {portfolio && <label className="pl-sort">
            <span>Ordina per</span>
            <select aria-label="Ordina i progetti" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="new">Più recenti</option>
              <option value="old">Meno recenti</option>
              <option value="name">Nome A-Z</option>
              <option value="name-desc">Nome Z-A</option>
            </select>
          </label>}
        </div>
      )}
      <ul className="pl pc-reveal" style={portfolio ? vars({ "--i": 1 }) : undefined} ref={ul}>
        {shown.map(({ p, i }) => {
          const out = !!cat && !p.cats.includes(cat);
          return (
            <li key={p.id} className={out ? "is-out" : undefined} inert={out}>
              <Link className="pl-row" href={projHref(p.id)} data-i={i}>
                <span className="pl-thumb">
                  <ViewTransition name={`pf-img-${p.id}`} share="pc-morph" default="none">
                    <Image src={pImg(p.img!)} alt={alt(p)} width={THUMB_W} height={THUMB_H} sizes={`${THUMB_W}px`} />
                  </ViewTransition>
                </span>
                <span className="pl-info">
                  <ViewTransition name={`pf-title-${p.id}`} share="pc-morph" default="none">
                    <Heading className="pl-name">{p.name}</Heading>
                  </ViewTransition>
                  {p.settore && <span className="pl-sector">{p.settore}</span>}
                </span>
                <span className="pl-cats">
                  {p.cats.map((c) => (
                    <span key={c}>{c}</span>
                  ))}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {mounted &&
        createPortal(
          <div className="pl-prev" aria-hidden="true" ref={prevEl}>
            {items.map((p, i) => (
              <Preview key={p.id} p={p} i={i} />
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
