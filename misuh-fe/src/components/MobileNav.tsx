"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";
import { useStore } from "@/lib/store";

function Tab({ href, label, icon }: { href: string; label: string; icon: string }) {
  const active = usePathname() === href;
  return (
    <Link href={href} aria-label={label} aria-current={active ? "page" : undefined} className="flex h-14 flex-1 items-center justify-center">
      <Icon name={active ? `${icon}-active` : icon} />
    </Link>
  );
}

// Phone navigation: Home, New misuh, and Yours. Search and More are in the header.
export function MobileNav() {
  const s = useStore();
  return (
    <nav
      aria-label="Main"
      className="hairline-t fixed inset-x-0 bottom-0 z-30 flex bg-base/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-[12px] md:hidden"
    >
      <Tab href="/" label="Home" icon="home" />
      <button type="button" onClick={() => s.openComposer()} className="flex h-14 flex-1 items-center justify-center" aria-label="New misuh">
        <span className="flex h-9 w-12 items-center justify-center rounded-[8px] bg-white">
          <Icon name="plus" />
        </span>
      </button>
      <Tab href="/yours" label="Yours" icon="yours" />
    </nav>
  );
}
