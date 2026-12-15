import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { INSTRUMENTS, type Instrument } from "../../../shared/groove";
import { MIX_MAX, type Mix } from "../audio/engine";
import { useI18n } from "../i18n";

interface Props {
  mix: Mix;
  onLevel: (inst: Instrument, level: number) => void;
  onReset: () => void;
}

const WIDTH = 22 * 16; // popup width in px (22rem)

/** Per-drum volume sliders in a popup above the player bar; the popup is portalled so the dock's scroll never clips it. */
export function MixerButton({ mix, onLevel, onReset }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ left: 8, bottom: 8, maxH: 400, width: WIDTH });
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  // place the popup just above the button, kept inside the viewport
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btn.current!.getBoundingClientRect();
      const width = Math.min(WIDTH, window.innerWidth - 16);
      const left = Math.min(Math.max(8, r.right - width), window.innerWidth - width - 8);
      setPos({ left, width, bottom: window.innerHeight - r.top + 8, maxH: Math.max(160, r.top - 16) });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const el = e.target as Node;
      if (!pop.current?.contains(el) && !btn.current?.contains(el)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const changed = Object.keys(mix).length > 0;
  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`btn icon mixer-btn${changed ? " changed" : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t("mixer")}
        title={t("mixer")}
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M3 2v12M8 2v12M13 2v12" />
          <circle cx="3" cy="10" r="1.6" fill="var(--surface)" />
          <circle cx="8" cy="5" r="1.6" fill="var(--surface)" />
          <circle cx="13" cy="9" r="1.6" fill="var(--surface)" />
        </svg>
      </button>
      {open &&
        createPortal(
          <div ref={pop} className="mixpop" role="dialog" aria-label={t("mixer")} style={{ left: pos.left, width: pos.width, bottom: pos.bottom, maxHeight: pos.maxH }}>
            <div className="mixpop-head">
              <h3>{t("mixer")}</h3>
              <button type="button" className="btn small" onClick={onReset} disabled={!changed}>
                {t("mixerReset")}
              </button>
              <button type="button" className="btn small" onClick={() => setOpen(false)} aria-label={t("mixerClose")} title={t("mixerClose")}>
                ×
              </button>
            </div>
            <div className="mixpop-list">
              {INSTRUMENTS.map((inst) => {
                const level = mix[inst] ?? 1;
                const pct = Math.round(level * 100);
                return (
                  <label key={inst} className="mixpop-row">
                    <span>{t(`inst_${inst}`)}</span>
                    <input type="range" min={0} max={MIX_MAX} step={0.01} value={level} onChange={(e) => onLevel(inst, Number(e.target.value))} />
                    <output>{pct}%</output>
                  </label>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
