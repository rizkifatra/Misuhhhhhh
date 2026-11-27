"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar, Icon } from "./Icon";
import { useStore } from "@/lib/store";
import { USERS } from "@/lib/mock-data";

export function SearchBox() {
  const s = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(pathname === "/search" ? params.get("q") ?? "" : "");
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pathname !== "/search") setQ("");
  }, [pathname]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const users = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return USERS.slice(0, 2);
    return USERS.filter((u) => u.username.includes(t)).slice(0, 5);
  }, [q]);

  const go = (term: string, tab: "trending" | "user" = "trending") => {
    const t = term.trim();
    if (!t) return;
    if (s.user) s.addRecent(t);
    setOpen(false);
    input.current?.blur();
    router.push(`/search?q=${encodeURIComponent(t)}&tab=${tab}`);
  };

  return (
    <div ref={wrap} role="search" className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
        className="flex h-9 items-center rounded-full bg-surface px-3 focus-within:outline focus-within:outline-[1.5px] focus-within:outline-offset-2 focus-within:outline-white"
      >
        <label htmlFor="search" className="sr-only">
          Search misuh and users
        </label>
        <input
          ref={input}
          id="search"
          type="search"
          autoComplete="off"
          value={q}
          placeholder="Search"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              input.current?.blur();
            }
          }}
          className="h-full flex-1 bg-transparent text-ink outline-none focus-visible:outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQ("");
              input.current?.focus();
            }}
            className="flex size-6 items-center justify-center rounded-[4px] hover:bg-line"
          >
            <Icon name="close" />
          </button>
        )}
      </form>

      {open && (
        <>
          <div className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 fixed inset-x-0 bottom-0 top-[56px] z-20" aria-hidden="true" onMouseDown={() => setOpen(false)} />
          <div id="search-suggestions" className="hairline absolute left-0 right-0 top-[44px] z-30 overflow-hidden rounded-[8px] bg-elevated shadow-2xl">
            {!q.trim() &&
              s.user &&
              s.recent.map((r) => (
                <button key={r} type="button" onClick={() => go(r)} className="hairline-b flex h-11 w-full items-center gap-3 px-3 text-left hover:bg-surface">
                  <Icon name="clock" />
                  <span className="sr-only">Recent search: </span>
                  <span className="font-semibold">{r}</span>
                </button>
              ))}
            {q.trim() && (
              <button type="button" onClick={() => go(q)} className="hairline-b flex h-11 w-full items-center gap-3 px-3 text-left hover:bg-surface">
                <Icon name="search" />
                <span>
                  Search misuh for <span className="font-semibold">&ldquo;{q.trim()}&rdquo;</span>
                </span>
              </button>
            )}
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => go(u.username, "user")}
                className="hairline-b flex h-11 w-full items-center gap-3 px-3 text-left last:border-b-0 hover:bg-surface"
              >
                <Avatar />
                <span className="sr-only">User: </span>
                <span className="font-semibold lowercase">{u.username}</span>
              </button>
            ))}
            {q.trim() && users.length === 0 && <p className="px-3 py-3 text-ink-muted">No users named &ldquo;{q.trim()}&rdquo;.</p>}
          </div>
        </>
      )}
    </div>
  );
}
