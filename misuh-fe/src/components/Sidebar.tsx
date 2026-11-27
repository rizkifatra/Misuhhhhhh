"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, Icon } from "./Icon";
import { useStore } from "@/lib/store";

export const NAV = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/yours", label: "Yours", icon: "yours" },
  { href: "/laughed", label: "Laughed", icon: "laughed" },
  { href: "/shared", label: "Shared", icon: "shared" },
  { href: "/saved", label: "Saved", icon: "saved" },
];
export const MORE = [
  { href: "/drafts", label: "Draft", icon: "draft" },
  { href: "/hidden", label: "Hidden", icon: "eye-off" },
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
      className={`flex h-10 items-center gap-3.5 rounded-[8px] px-3 transition-colors ${compact ? "w-11 justify-center px-0" : "w-[220px]"} ${
        active ? "bg-surface font-semibold text-ink" : "text-ink-muted hover:bg-surface/80 hover:text-ink"
      }`}
    >
      <Icon name={active ? `${icon}-active` : icon} />
      {!compact && <span className="text-[14px]">{label}</span>}
    </Link>
  );
}

export function AccountMenu({ compact }: { compact?: boolean }) {
  const s = useStore();
  const router = useRouter();
  if (!s.user) return null;
  return (
    <Menu.Root>
      <Menu.Trigger
        className={`flex h-10 items-center gap-3.5 rounded-[8px] px-3 transition-colors hover:bg-surface data-[state=open]:bg-surface ${compact ? "w-11 justify-center px-0" : "w-[220px]"}`}
        aria-label={`Account: ${s.user.username}`}
      >
        <Avatar />
        {!compact && <span className="truncate lowercase text-ink-soft">{s.user.username}</span>}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content side="top" align="start" sideOffset={4} className="z-40 w-[220px] rounded-[8px] bg-elevated shadow-[0_8px_24px_rgba(0,0,0,0.5)]">
          <Menu.Item
            className="flex h-10 items-center gap-3.5 rounded-[6px] px-3 outline-none data-[highlighted]:bg-surface"
            onSelect={() => {
              s.signOut();
              router.push("/");
            }}
          >
            <span className="flex-1">Log out</span>
            <Icon name="logout" />
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function Sidebar({ compact = false }: { compact?: boolean }) {
  const s = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [more, setMore] = useState(MORE.some((m) => m.href === pathname));

  useEffect(() => {
    if (MORE.some((m) => m.href === pathname)) setMore(true);
  }, [pathname]);

  return (
    <nav aria-label="Main" className="flex h-full flex-col justify-between pb-5">
      <div className="flex flex-col">
        {NAV.map((n) => (
          <NavLink key={n.href} {...n} compact={compact} />
        ))}
        {more && (
          <>
            {MORE.map((n) => (
              <NavLink key={n.href} {...n} compact={compact} />
            ))}
            <button
              type="button"
              onClick={() => {
                s.signOut();
                router.push("/");
              }}
              aria-label={compact ? "Log out" : undefined}
              className={`flex h-10 items-center gap-3.5 rounded-[8px] px-3 text-ink-muted transition-colors hover:bg-surface hover:text-ink ${compact ? "w-11 justify-center px-0" : "w-[220px]"}`}
            >
              <Icon name="logout" />
              {!compact && <span className="text-[14px]">Log out</span>}
            </button>
          </>
        )}
        <button
          type="button"
          aria-expanded={more}
          aria-label={compact ? (more ? "Less" : "More") : undefined}
          onClick={() => setMore((m) => !m)}
          className={`flex h-10 items-center gap-3.5 rounded-[8px] px-3 text-ink-muted transition-colors hover:bg-surface hover:text-ink ${compact ? "w-11 justify-center px-0" : "w-[220px]"}`}
        >
          <Icon name={more ? "chevron-up" : "chevron-down"} />
          {!compact && <span className="text-[14px]">{more ? "Less" : "More"}</span>}
        </button>
        <button
          type="button"
          onClick={() => s.openComposer()}
          aria-label={compact ? "New misuh" : undefined}
          className={`mt-1 flex h-10 items-center gap-3.5 rounded-[8px] bg-white px-3 font-semibold text-inverse shadow-sm transition-all hover:bg-ink-soft active:bg-[#aaaaaa] ${compact ? "w-11 justify-center px-0" : "w-[220px]"}`}
        >
          <Icon name="plus" />
          {!compact && <span className="text-[14px]">New misuh</span>}
        </button>
      </div>
      <AccountMenu compact={compact} />
    </nav>
  );
}

