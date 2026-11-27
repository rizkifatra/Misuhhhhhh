"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import type { DevState } from "@/lib/types";

const STATES: [DevState, string][] = [
  ["normal", "Normal"],
  ["loading", "Loading"],
  ["empty", "Empty"],
  ["error", "Error"],
  ["offline", "Offline"],
];

// Prototype controls so every list state can be reviewed. Remove when real data is wired.
export function DevPanel() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-[68px] right-3 z-40 flex flex-col items-end md:bottom-3">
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
