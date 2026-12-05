"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { MORE } from "./Sidebar";
import { SearchBox } from "./SearchBox";
import { useStore } from "@/lib/store";

function PageShell({
  open,
  onOpenChange,
  title,
  closeIcon = "close",
  closeLabel = "Back",
  onQueryChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  closeIcon?: string;
  closeLabel?: string;
  onQueryChange?: (query: string) => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-base/60 backdrop-blur-[12px] md:hidden" />
        <Dialog.Content className="fixed inset-0 z-50 flex flex-col bg-base pb-[env(safe-area-inset-bottom)] md:hidden">
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <div className="flex h-14 shrink-0 items-center gap-3 px-4">
            <Dialog.Close className="tap -ml-2 rounded-[8px] hover:bg-surface" aria-label={closeLabel}>
              <Icon name={closeIcon} />
            </Dialog.Close>
            {title === "Search" ? (
              <SearchBox autoFocus showRecentSuggestions={false} fullPageSuggestions showIcon onQueryChange={onQueryChange} />
            ) : (
              <p className="flex-1 font-semibold">{title}</p>
            )}
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function MobileSearchPage({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const store = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const initialQuery = params.get("q") ?? "";
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery(pathname === "/search" ? initialQuery : "");
  }, [initialQuery, open, pathname]);

  const search = (term: string) => {
    const value = term.trim();
    if (!value) return;
    store.addRecent(value);
    onOpenChange(false);
    router.push(`/search?q=${encodeURIComponent(value)}&tab=trending`);
  };

  return (
    <PageShell open={open} onOpenChange={onOpenChange} title="Search" onQueryChange={setQuery}>
      {!query.trim() && store.recent.length > 0 && (
        <section className="px-4 pt-3">
          <h2 className="mb-3 font-semibold">Recent</h2>
          <ul className="flex flex-wrap gap-2">
            {store.recent.map((term) => (
              <li key={term}>
                <button
                  type="button"
                  onClick={() => search(term)}
                  className="flex h-9 items-center gap-2 rounded-[8px] bg-surface px-3 font-semibold hover:bg-line"
                >
                  {term}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageShell>
  );
}

export function MobileMorePage({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const pathname = usePathname();
  return (
    <PageShell open={open} onOpenChange={onOpenChange} title="More" closeIcon="chevron-up" closeLabel="Less">
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <ul className="flex flex-col px-2">
          {MORE.map(({ href, label, icon }) => {
            const active = pathname === href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => onOpenChange(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-12 items-center gap-3 rounded-[8px] px-3 ${active ? "bg-surface font-semibold text-ink" : "hover:bg-surface"}`}
                >
                  <Icon name={active ? `${icon}-active` : icon} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </PageShell>
  );
}
