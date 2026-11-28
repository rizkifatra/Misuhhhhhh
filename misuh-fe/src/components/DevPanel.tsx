"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import type { DevState } from "@/lib/types";

const STATES: [DevState, string][] = [
  ["normal", "Normal"],
  ["loading", "Loading"],
  ["empty", "Empty"],
  ["error", "Error"],
  ["offline", "Offline"],
];

// Shown in development, and in a preview build made with NEXT_PUBLIC_PROTOTYPE=1. Hidden in production.
export const PROTOTYPE_CONTROLS = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_PROTOTYPE === "1";

const OPEN_EVENT = "misuh:prototype-controls";
/** Opens the panel from elsewhere (the phone More sheet), since phones have no floating button. */
export function openPrototypeControls() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

// Prototype controls so every list state can be reviewed. Remove when real data is wired.
export function DevPanel() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);
  if (!PROTOTYPE_CONTROLS) return null;
  return (
    // Phones: no floating button over the feed; the panel opens from More and closes with its own button.
    <div className={`fixed bottom-[68px] right-3 z-40 flex-col items-end md:bottom-3 md:flex ${open ? "flex" : "hidden"}`}>
      {open && (
        <div id="proto-panel" className="hairline mb-2 flex w-[220px] flex-col gap-2 rounded-[4px] bg-elevated p-3">
          <p className="font-semibold">Prototype controls</p>
          <p className="text-ink-muted">Demo data only. Everything resets on reload.</p>
          <fieldset className="flex flex-col">
            <legend className="mb-1 text-ink-muted">List state</legend>
            {STATES.map(([v, label]) => (
              <label key={v} htmlFor={`ds-${v}`} className="flex h-8 items-center gap-2 rounded-[4px] px-1 hover:bg-surface">
                <input id={`ds-${v}`} type="radio" name="devstate" checked={s.devState === v} onChange={() => s.setDevState(v)} className="accent-white" />
                {label}
              </label>
            ))}
          </fieldset>
          <label htmlFor="fail-post" className="flex h-8 items-center gap-2 rounded-[4px] px-1 hover:bg-surface">
            <input id="fail-post" type="checkbox" checked={s.failNextPost} onChange={(e) => s.setFailNextPost(e.target.checked)} className="accent-white" />
            Fail the next post
          </label>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls="proto-panel"
        onClick={() => setOpen((o) => !o)}
        className="hairline h-11 rounded-[4px] bg-elevated px-3 text-ink-muted hover:text-ink md:h-8"
      >
        {open ? "Hide prototype controls" : "Prototype"}
      </button>
    </div>
  );
}
