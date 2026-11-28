"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";

// Guests see Legal over a blurred, inert shell (Figma 105:2054). This link gives keyboard users a way back.
export function LegalGuestExit() {
  const s = useStore();
  if (s.user) return null;
  return (
    <Link
      href="/"
      className="sr-only focus:not-sr-only focus:mb-3 focus:inline-flex focus:h-7 focus:items-center focus:rounded-[4px] focus:bg-white focus:px-3 focus:font-semibold focus:text-inverse"
    >
      Back to home
    </Link>
  );
}
