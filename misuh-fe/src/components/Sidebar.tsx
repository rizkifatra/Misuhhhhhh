"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { useStore } from "@/lib/store";

export const NAV = [
  { href: "/", label: "Home", icon: "home" },
  // Laughed, Shared and Saved are tabs inside Yours (Figma 127:3762).
  { href: "/yours", label: "Yours", icon: "yours" },
];
export const MORE = [
  { href: "/drafts", label: "Draft", icon: "draft" },
  { href: "/hidden", label: "Hidden", icon: "hidden" },
  { href: "/legal", label: "Legal", icon: "legal" },
];

function NavLink({ href, label, icon, compact }: { href: string; label: string; icon: string; compact?: boolean }) {
  const pathname = usePathname();
  const active = pathname === href;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      aria-label={compact ? label : undefined}
      className={`flex h-9 items-center gap-3 rounded-[4px] px-3 ${compact ? "w-11 justify-center px-0" : "w-[220px]"} ${
        active ? "bg-surface font-semibold text-ink" : "text-ink-muted hover:bg-surface hover:text-ink"
      }`}
    >
      <Icon name={active ? `${icon}-active` : icon} />
      {!compact && <span>{label}</span>}
    </Link>
  );
}

export function Sidebar({ compact = false }: { compact?: boolean }) {
  const s = useStore();
  const pathname = usePathname();
  const [more, setMore] = useState(MORE.some((m) => m.href === pathname));
  useEffect(() => {
    if (MORE.some((m) => m.href === pathname)) setMore(true);
  }, [pathname]);
  return (
    <nav aria-label="Main" className="flex h-full flex-col pb-5">
      <div className="flex flex-col">
        {NAV.map((n) => (
          <NavLink key={n.href} {...n} compact={compact} />
        ))}
        {more && MORE.map((n) => <NavLink key={n.href} {...n} compact={compact} />)}
        <button
          type="button"
          aria-expanded={more}
          aria-label={compact ? (more ? "Less" : "More") : undefined}
          onClick={() => setMore((m) => !m)}
          className={`flex h-9 items-center gap-3 rounded-[4px] px-3 text-ink-muted hover:bg-surface hover:text-ink ${compact ? "w-11 justify-center px-0" : "w-[220px]"}`}
        >
          <Icon name={more ? "chevron-up" : "chevron-down"} />
          {!compact && <span>{more ? "Less" : "More"}</span>}
        </button>
        <button
          type="button"
          onClick={() => s.openComposer()}
          aria-label={compact ? "New misuh" : undefined}
          className={`mt-0 flex h-9 items-center gap-3 rounded-[4px] bg-white px-3 font-semibold text-inverse hover:bg-ink-soft active:bg-[#aaaaaa] ${compact ? "w-11 justify-center px-0" : "w-[220px]"}`}
        >
          <Icon name="plus" />
          {!compact && <span>New misuh</span>}
        </button>
      </div>
    </nav>
  );
}
