"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";

// Post sign-in micro interaction (Figma prototype 137:4327, frames 1 to 5).
// One continuous timeline, so there are no pauses between steps (each Figma step is 1.25s):
//   0.00–0.50s  every other piece of content fades out; the logo stays where "Welcome to MISUH!" shows it
//   0.50–1.75s  only then the logo travels to the centre of the empty screen
//   1.75–4.25s  the logo tilts 2° → -2° → 2°
//   4.25–5.50s  the logo travels into its place in the header (the cover stays, so nothing else shows yet)
//   5.50–6.00s  the cover fades out and Home appears around the logo, which is already in place
// Only transform and opacity animate, so the browser runs it off the main thread and the sign-in render
// (at 0.5s, behind the cover) cannot make it stutter.
const CLEAR = 500;
const STEP = 1250;
const REVEAL = 500;
const TOTAL = CLEAR + STEP * 4 + REVEAL;
const SMOOTH = "cubic-bezier(0.65, 0, 0.35, 1)"; // ease-in-out: no jolt where one step meets the next
const LOGO_W = 51;
const LOGO_H = 12;

type Box = { x: number; y: number; w: number };

// Box = the logo's on-screen rect (top-left + width). The image is 51×12 and scales around its centre,
// so translate to where its centre must land.
const place = ({ x, y, w }: Box, deg: number) => {
  const h = (w * LOGO_H) / LOGO_W;
  return `translate(${x + w / 2 - LOGO_W / 2}px, ${y + h / 2 - LOGO_H / 2}px) scale(${w / LOGO_W}) rotate(${deg}deg)`;
};

const at = (ms: number) => ms / TOTAL;

/** Where the header logo sits. It is laid out for guests too (only hidden), so it can be measured up front. */
function headerLogoBox(): Box {
  const img = document.querySelector<HTMLElement>('header a[aria-label="MISUH! home"] img');
  if (!img) return { x: 52, y: 20, w: LOGO_W };
  // offsetLeft/Top ignore the 2° tilt, unlike getBoundingClientRect.
  const r = img.getBoundingClientRect();
  return { x: r.left + (r.width - img.offsetWidth) / 2, y: r.top + (r.height - img.offsetHeight) / 2, w: img.offsetWidth };
}

export function SignInIntro() {
  const s = useStore();
  const bg = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLImageElement>(null);
  const intro = s.intro;

  useEffect(() => {
    if (!intro || !bg.current || !logo.current) return;
    const center: Box = { x: window.innerWidth / 2 - LOGO_W / 2, y: window.innerHeight / 2 - LOGO_H / 2, w: LOGO_W };
    const from: Box = intro.from ? { x: intro.from.x, y: intro.from.y, w: intro.from.w } : center;
    const to = headerLogoBox();

    const cover = bg.current.animate(
      [
        { opacity: 0, offset: 0, easing: "ease-in-out" },
        { opacity: 1, offset: at(CLEAR) },
        { opacity: 1, offset: at(CLEAR + STEP * 4), easing: "ease-out" },
        { opacity: 0, offset: 1 },
      ],
      { duration: TOTAL, fill: "forwards" },
    );
    const move = logo.current.animate(
      [
        { transform: place(from, 2), opacity: intro.from ? 1 : 0, offset: 0 },
        { transform: place(from, 2), opacity: intro.from ? 1 : 0, offset: at(CLEAR), easing: SMOOTH },
        { transform: place(center, 2), opacity: 1, offset: at(CLEAR + STEP), easing: SMOOTH },
        { transform: place(center, -2), offset: at(CLEAR + STEP * 2), easing: SMOOTH },
        { transform: place(center, 2), offset: at(CLEAR + STEP * 3), easing: SMOOTH },
        { transform: place(to, 2), offset: at(CLEAR + STEP * 4) },
        { transform: place(to, 2), offset: 1 },
      ],
      { duration: TOTAL, fill: "forwards" },
    );

    // The session starts once the guest screen is fully covered, and at the latest when the intro ends.
    let committed = false;
    const commitOnce = () => {
      if (committed) return;
      committed = true;
      s.commitSignIn();
    };
    const commit = window.setTimeout(commitOnce, CLEAR);
    let disposed = false;
    cover.finished
      .then(() => {
        if (disposed) return;
        commitOnce();
        s.endIntro(); // the header logo shows in the same frame the overlay goes, at the same spot
      })
      .catch(() => {
        // Cancelled by our own cleanup (React re-running the effect): the next run takes over.
        if (disposed) return;
        // Interrupted for another reason: finish the sign-in anyway.
        commitOnce();
        s.endIntro();
      });
    return () => {
      disposed = true;
      window.clearTimeout(commit);
      cover.cancel();
      move.cancel();
    };
    // Runs once per intro; the store callbacks only call state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intro]);

  if (!intro) return null;
  return (
    <div className="fixed inset-0 z-[100]" role="status" aria-live="polite">
      <span className="sr-only">Signing in</span>
      <div ref={bg} className="absolute inset-0 bg-base opacity-0" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={logo}
        src="/icons/logo.svg"
        width={LOGO_W}
        height={LOGO_H}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute left-0 top-0 origin-center will-change-transform"
        style={{ transform: place(intro.from ? { x: intro.from.x, y: intro.from.y, w: intro.from.w } : { x: -999, y: -999, w: LOGO_W }, 2) }}
      />
    </div>
  );
}
