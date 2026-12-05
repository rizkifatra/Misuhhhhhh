"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar, Icon } from "./Icon";
import { useStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";
import { profileHref } from "@/lib/profile";

export function SearchBox({
  autoFocus = false,
  showRecentSuggestions = true,
  fullPageSuggestions = false,
  showIcon = false,
  onQueryChange,
}: {
  autoFocus?: boolean;
  showRecentSuggestions?: boolean;
  fullPageSuggestions?: boolean;
  showIcon?: boolean;
  onQueryChange?: (query: string) => void;
} = {}) {
  const s = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(pathname === "/search" ? params.get("q") ?? "" : "");
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [userSearchError, setUserSearchError] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pathname !== "/search") {
      setQ("");
      onQueryChange?.("");
    }
  }, [onQueryChange, pathname]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (!s.user || !term) {
      setUsers([]);
      setUserSearchError(false);
      return;
    }
    let active = true;
    setUserSearchError(false);
    const timer = setTimeout(() => {
      void apiFetch<User[]>(`/api/search/users?q=${encodeURIComponent(term)}`)
        .then((result) => {
          if (!Array.isArray(result)) throw new Error("User search API returned a non-array response.");
          if (active) setUsers(result);
        })
        .catch((error) => {
          console.error("Could not load user suggestions.", error);
          if (active) {
            setUsers([]);
            setUserSearchError(true);
          }
        });
    }, 200);
    return () => { active = false; clearTimeout(timer); };
  }, [q, s.user]);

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
        className={`flex h-9 items-center rounded-[8px] bg-surface pl-3 pr-1 focus-within:outline focus-within:outline-[1.5px] focus-within:outline-offset-2 focus-within:outline-white md:h-7 md:rounded-[4px] ${showIcon ? "gap-2" : ""}`}
      >
        <label htmlFor="search" className="sr-only">
          Search misuh and users
        </label>
        {showIcon && <Icon name="search" size={16} />}
        <input
          ref={input}
          id="search"
          type="search"
          autoFocus={autoFocus}
          autoComplete="off"
          value={q}
          placeholder="Search"
          // Guests: search needs sign-in. Clicking or typing opens the sign-in gate; tabbing past stays harmless.
          readOnly={!s.user}
          onPointerDown={(e) => {
            if (s.user) return;
            e.preventDefault();
            s.requireAuth(() => {});
          }}
          onFocus={() => s.user && (q.trim() || showRecentSuggestions) && setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            onQueryChange?.(e.target.value);
            setOpen(!!e.target.value.trim() || showRecentSuggestions);
          }}
          onKeyDown={(e) => {
            if (!s.user && e.key !== "Tab" && e.key !== "Escape") {
              e.preventDefault();
              s.requireAuth(() => {});
              return;
            }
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
              if (!showRecentSuggestions) setOpen(false);
              input.current?.focus();
            }}
            className="flex size-8 items-center justify-center rounded-[4px] hover:bg-line md:size-6"
          >
            <Icon name="close" />
          </button>
        )}
      </form>

      {open && (
        <>
          {!fullPageSuggestions && (
            <div className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 fixed inset-x-0 bottom-0 top-14 z-20 md:top-[52px]" aria-hidden="true" onMouseDown={() => setOpen(false)} />
          )}
          <div
            id="search-suggestions"
            className={
              fullPageSuggestions
                ? "fixed inset-x-0 top-14 z-30 overflow-hidden bg-base"
                : "hairline absolute left-0 right-0 top-[44px] z-30 overflow-hidden rounded-[4px] bg-elevated md:top-[40px]"
            }
          >
            {!q.trim() &&
              showRecentSuggestions &&
              s.user &&
              s.recent.map((r) => (
                <button key={r} type="button" onClick={() => go(r)} className="hairline-b flex h-11 w-full items-center gap-3 px-3 text-left hover:bg-surface">
                  <Icon name="clock" />
                  <span className="sr-only">Recent search: </span>
                  <span className="font-semibold">{r}</span>
                </button>
              ))}
            {q.trim() && (
              <button
                type="button"
                onClick={() => go(q)}
                className={`hairline-b flex w-full items-center gap-3 text-left hover:bg-surface ${fullPageSuggestions ? "h-12 px-4" : "h-11 px-3"}`}
              >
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
                onClick={() => {
                  // Picking a user opens their profile. Guests get the sign-in gate, like search itself.
                  setOpen(false);
                  s.requireAuth(() => router.push(profileHref(u.username)));
                }}
                className={`hairline-b flex w-full items-center gap-3 text-left last:border-b-0 hover:bg-surface ${fullPageSuggestions ? "h-12 px-4" : "h-11 px-3"}`}
              >
                <Avatar seed={u.username} />
                <span className="sr-only">User: </span>
                <span className="font-semibold lowercase">{u.username}</span>
              </button>
            ))}
            {q.trim() && userSearchError && <p role="status" className={`${fullPageSuggestions ? "px-4" : "px-3"} py-3 text-ink-muted`}>Couldn&rsquo;t load user suggestions.</p>}
            {q.trim() && !userSearchError && users.length === 0 && <p className={`${fullPageSuggestions ? "px-4" : "px-3"} py-3 text-ink-muted`}>No users named &ldquo;{q.trim()}&rdquo;.</p>}
          </div>
        </>
      )}
    </div>
  );
}
