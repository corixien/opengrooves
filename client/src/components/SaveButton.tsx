import { useState } from "react";
import type { Groove } from "../../../shared/groove";
import { removeGroove, saveGroove, useOnline, useSaved } from "../offline";
import { useI18n } from "../i18n";

/** Download for offline use; once saved it shows the state and removes the copy on click. */
export function SaveButton({ g, variant = "card" }: { g: Groove; variant?: "card" | "detail" }) {
  const { t } = useI18n();
  const saved = useSaved().ids.has(g.id);
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const click = async () => {
    setFailed(false);
    if (saved) return void removeGroove(g.id);
    setBusy(true);
    try {
      await saveGroove(g);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const disabled = busy || (!saved && !online);
  const label = saved ? t("removeGroove") : busy ? t("savingGroove") : !online ? t("saveNeedsNet") : t("saveGroove");
  const title = failed ? t("saveFailed") : label;

  if (variant === "detail") {
    return (
      <button type="button" className={`btn${saved ? " active" : ""}`} onClick={click} disabled={disabled} aria-pressed={saved} title={title}>
        {saved ? `✓ ${t("savedGroove")} · ${t("removeGroove")}` : busy ? t("savingGroove") : t("saveGroove")}
      </button>
    );
  }
  return (
    <button
      type="button"
      className={`btn icon save-btn${saved ? " saved" : ""}`}
      onClick={click}
      disabled={disabled}
      aria-pressed={saved}
      aria-label={`${title}: ${g.title}`}
      title={title}
    >
      {saved ? (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M3 8.5l3.2 3L13 4.5" />
        </svg>
      ) : (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M8 2.5v8M4.5 7L8 10.5 11.5 7M3 13.5h10" />
        </svg>
      )}
    </button>
  );
}
