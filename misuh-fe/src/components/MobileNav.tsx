"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "./Icon";
import { useStore } from "@/lib/store";

const SHEET = [
  { href: "/laughed", label: "Laughed", icon: "laughed" },
  { href: "/shared", label: "Shared", icon: "shared" },
  { href: "/drafts", label: "Draft", icon: "draft" },
  { href: "/legal", label: "Legal", icon: "legal" },
];

function Tab({ href, label, icon }: { href: string; label: string; icon: string }) {
  const active = usePathname() === href;
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] leading-3 ${active ? "font-semibold text-ink" : "text-ink-muted"}`}>
      <Icon name={active ? `${icon}-active` : icon} />
      {label}
    </Link>
  );
}

// Phone navigation (proposal, not in Figma): bottom bar with the primary destinations.
export function MobileNav() {
  const s = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  const moreActive = SHEET.some((x) => x.href === pathname);
  return (
    <>
      <nav aria-label="Main" className="hairline-t fixed inset-x-0 bottom-0 z-30 flex bg-base pb-[env(safe-area-inset-bottom)] md:hidden">
        <Tab href="/" label="Home" icon="home" />
        <Tab href="/yours" label="Yours" icon="yours" />
        <button type="button" onClick={() => s.openComposer()} className="flex h-14 flex-1 items-center justify-center" aria-label="New misuh">
          <span className="flex size-9 items-center justify-center rounded-[4px] bg-white">
            <Icon name="plus" />
          </span>
        </button>
        <Tab href="/saved" label="Saved" icon="saved" />
        <button
          type="button"
          onClick={() => setMore(true)}
          aria-haspopup="dialog"
          className={`flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] leading-3 ${moreActive ? "font-semibold text-ink" : "text-ink-muted"}`}
        >
          <Icon name="menu" />
          More
        </button>
      </nav>
      <Dialog.Root open={more} onOpenChange={setMore}>
        <Dialog.Portal>
          <Dialog.Overlay className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 fixed inset-0 z-40" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 rounded-t-[4px] bg-elevated px-2 pb-[max(16px,env(safe-area-inset-bottom))] pt-2">
            <Dialog.Title className="sr-only">More</Dialog.Title>
            <Dialog.Description className="sr-only">More pages and account</Dialog.Description>
            <ul className="flex flex-col">
              {SHEET.map((x) => (
                <li key={x.href}>
                  <Link href={x.href} onClick={() => setMore(false)} className="flex h-11 items-center gap-3 rounded-[4px] px-3 hover:bg-surface">
                    <Icon name={pathname === x.href ? `${x.icon}-active` : x.icon} />
                    {x.label}
                  </Link>
                </li>
              ))}
              <li className="hairline-t mt-1 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMore(false);
                    s.signOut();
                    router.push("/");
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-[4px] px-3 hover:bg-surface"
                >
                  <Icon name="logout" />
                  <span className="flex-1 text-left">Log out</span>
                  <span className="truncate lowercase text-ink-muted">{s.user?.username}</span>
                </button>
              </li>
            </ul>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
