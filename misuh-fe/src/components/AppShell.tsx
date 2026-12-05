"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Composer } from "./Composer";
import { DetailPanel } from "./DetailPanel";
import { DevPanel } from "./DevPanel";
import { PrimaryButton, Toasts } from "./Feedback";
import { GuestPanel } from "./GuestPanel";
import { Icon, Logo } from "./Icon";
import { MobileNav } from "./MobileNav";
import { MobileMorePage, MobileSearchPage } from "./MobilePages";
import { SearchBox } from "./SearchBox";
import { SignInIntro } from "./SignInIntro";
import { Sidebar } from "./Sidebar";
import { useStore } from "@/lib/store";
import { markView } from "@/lib/nav-history";

const PAGE_TITLES: Record<string, string> = { "/drafts": "Draft", "/hidden": "Hidden", "/legal": "Legal" };

function useIsXl() {
  const [xl, setXl] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 1280px)");
    const on = () => setXl(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return xl;
}

// Width of an element, kept in sync on resize. Used to size fixed panels to their grid column.
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState<number>();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

// True while the element's content is taller than the element itself (it can scroll).
function useOverflows<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    const ro = new ResizeObserver(check);
    ro.observe(el);
    // Content changes (another post, a list opened) resize the children, not the box.
    const mo = new MutationObserver(() => {
      ro.disconnect();
      ro.observe(el);
      Array.from(el.children).forEach((c) => ro.observe(c));
      check();
    });
    mo.observe(el, { childList: true, subtree: true });
    Array.from(el.children).forEach((c) => ro.observe(c));
    check();
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);
  return [ref, overflows] as const;
}

function Shell({ children }: { children: React.ReactNode }) {
  const s = useStore();
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const isXl = useIsXl();
  const [detailCol, detailWidth] = useWidth<HTMLDivElement>();
  const [detailBox, detailScrolls] = useOverflows<HTMLDivElement>();
  const postId = params.get("post");
  const guest = !s.user;
  const [searchPage, setSearchPage] = useState(false);
  const [morePage, setMorePage] = useState(false);
  const pageTitle = guest ? null : PAGE_TITLES[pathname] ?? null;
  const routeKey = `${pathname}?${params.toString()}`;
  // Guest on /legal (desktop): the documents stay sharp, everything else is blurred and inert (Figma 105:2054).
  const legalFocus = guest && pathname === "/legal" && isXl;
  const guestState = useRef(s);
  guestState.current = s;

  useEffect(() => {
    setSearchPage(false);
    setMorePage(false);
  }, [routeKey]);

  // Give guests a short preview, then ask them to sign in as they scroll into the sixth post.
  useEffect(() => {
    if (!guest || pathname !== "/") return;
    const previewCount = 6;
    const check = () => {
      const cards = document.querySelectorAll("#main article");
      if (cards.length < 3) return;
      const trigger = cards[Math.min(previewCount, cards.length - 1) - 1];
      const frameTop = trigger.closest("[data-list-frame]")?.getBoundingClientRect().top ?? 64;
      if (trigger.getBoundingClientRect().top <= frameTop && !guestState.current.gateOpen) {
        guestState.current.requireAuth(() => {});
      }
    };
    const options = { passive: true, capture: true } as const;
    document.addEventListener("scroll", check, options);
    document.addEventListener("wheel", check, options);
    document.addEventListener("touchmove", check, options);
    return () => {
      document.removeEventListener("scroll", check, options);
      document.removeEventListener("wheel", check, options);
      document.removeEventListener("touchmove", check, options);
    };
  }, [guest, pathname]);

  // One view per page change (query changes like ?post= or ?tab= do not count).
  useEffect(() => {
    markView();
  }, [pathname]);

  useEffect(() => {
    if (!s.gateOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && s.closeGate();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s.gateOpen, s]);

  // Desktop sign-in gate: the blurred feed must not scroll underneath (phones and tablets use a dialog, which locks scroll itself).
  // scrollbar-gutter: stable keeps the scrollbar space, so locking does not shift the layout.
  const gateLock = guest && s.gateOpen && isXl;
  useEffect(() => {
    if (!gateLock) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [gateLock]);

  useEffect(() => {
    if (!legalFocus) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && router.push("/");
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [legalFocus, router]);

  const closeDetail = () => {
    const p = new URLSearchParams(params.toString());
    p.delete("post");
    const qs = p.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-[4px] focus:bg-white focus:px-3 focus:py-2 focus:text-inverse">
        Skip to content
      </a>
      {/* --mobile-nav-h: space the fixed phone controls take, used by full-height frames. */}
      <div className={`mx-auto w-full max-w-[1440px] px-4 md:px-10 ${guest ? "max-md:[--mobile-nav-h:calc(76px+env(safe-area-inset-bottom))]" : "[--mobile-nav-h:calc(57px+env(safe-area-inset-bottom))]"}`}>
        {/* Fixed (not sticky) so the header never moves, including on overscroll bounce. The spacer below keeps its height in the flow. */}
        <header className="fixed inset-x-0 top-0 z-30 bg-base" inert={legalFocus}>
          <div className="mx-auto grid h-14 w-full max-w-[1440px] grid-cols-[44px_1fr_44px] items-center gap-3 px-4 md:h-[52px] md:grid-cols-[64px_minmax(0,600px)] md:justify-center md:gap-5 md:px-10 xl:grid-cols-[minmax(0,440px)_minmax(0,440px)_minmax(0,440px)]">
          {!guest && (
            <div className="md:hidden">
              <button type="button" onClick={() => setMorePage(true)} aria-haspopup="dialog" aria-label="More" className="tap -ml-2 rounded-[4px] hover:bg-surface">
                <Icon name="chevron-down" />
              </button>
            </div>
          )}
          {/* Guests on desktop see no header logo (Figma 78:8547): the brand is in the sign-in panel ("Welcome to MISUH!").
              "invisible" keeps the column, so the search stays in place, and takes the link out of the tab order. */}
          <Link
            href="/"
            className={`flex h-11 items-center rounded-[4px] max-md:col-start-2 max-md:justify-self-center md:h-9 md:px-3 ${guest ? "xl:invisible" : ""} ${s.intro ? "invisible" : ""}`}
            aria-label="MISUH! home"
            onClick={(e) => {
              // Signed in: the logo refreshes the home feed. Guests just navigate home.
              if (!s.user) return;
              e.preventDefault();
              if (s.refreshing) return;
              if (pathname !== "/") router.push("/");
              router.refresh();
              window.scrollTo({ top: 0 });
              s.refreshHome();
            }}
          >
            {/* Resting tilt is 2deg; it swings to -2deg while the feed refreshes. */}
            <Logo className={`transition-transform duration-200 ease-out motion-reduce:transition-none ${s.refreshing ? "-rotate-2" : "rotate-2"}`} />
          </Link>
          <p className="sr-only" aria-live="polite">
            {s.refreshing ? "Refreshing misuh" : ""}
          </p>
          <div className="min-w-0 max-md:hidden">
            <Suspense>
              <SearchBox />
            </Suspense>
          </div>
          {guest && (
            <button type="button" onClick={() => s.requireAuth(() => {})} className="h-7 rounded-[4px] bg-white px-3 font-semibold text-inverse hover:bg-ink-soft max-md:hidden xl:hidden">
              Sign in
            </button>
          )}
          {!guest && (
            <div className="col-start-3 flex items-center justify-end md:hidden">
              <button type="button" onClick={() => setSearchPage(true)} aria-haspopup="dialog" aria-label="Search" className="tap -mr-2 rounded-[4px] hover:bg-surface">
                <Icon name="search" />
              </button>
            </div>
          )}
          </div>
        </header>
        <div className="h-14 md:h-[52px]" aria-hidden="true" />

        <div className="shell-grid relative grid gap-5 pb-24 pt-3 md:grid-cols-[64px_minmax(0,600px)] md:justify-center md:pb-10 xl:grid-cols-[minmax(0,440px)_minmax(0,440px)_minmax(0,440px)]">
          {/* Column 1: navigation, or the sign-in panel for guests */}
          {/* Fixed (not sticky) so the nav never moves, even at the end of the feed. No left set: it keeps its column position. */}
          <aside className="hidden md:block" inert={legalFocus}>
            <div className={`fixed top-[64px] h-[calc(100dvh-76px)] ${guest && !legalFocus ? "z-50" : ""}`}>
            {guest ? (
              <div className="hidden h-full flex-col justify-center pb-24 xl:flex">
                <GuestPanel />
              </div>
            ) : (
              <>
                <div className="hidden h-full xl:block">
                  <Sidebar />
                </div>
                <div className="h-full xl:hidden">
                  <Sidebar compact />
                </div>
              </>
            )}
            </div>
          </aside>

          {/* Column 2 */}
          <main id="main" tabIndex={-1} className={`min-w-0 outline-none ${legalFocus ? "relative z-50" : ""} ${pageTitle ? "max-md:[--page-title-h:40px]" : ""}`}>
            {pageTitle && (
              <p aria-hidden="true" className="pb-4 text-[18px] font-bold leading-6 md:hidden">
                {pageTitle}
              </p>
            )}
            {children}
          </main>

          {/* Column 3: post detail on wide screens. Fixed like the sidebar, so it never moves with the feed.
              The empty grid cell gives the panel its width. */}
          <div ref={detailCol} className="hidden xl:block">
            <div
              ref={detailBox}
              // Fits the screen: the wheel passes through and scrolls the feed.
              // Taller than the screen: the panel scrolls itself and never hands the scroll to the feed.
              className={`no-scrollbar fixed top-[64px] max-h-[calc(100dvh-76px)] ${detailScrolls ? "overflow-y-auto overscroll-contain" : "overflow-hidden"}`}
              style={{ width: detailWidth }}
            >
              {postId && isXl && <DetailPanel postId={postId} onClose={closeDetail} />}
            </div>
          </div>

          {/* Sign-in gate (desktop): blur the feed, focus the email field */}
          {guest && s.gateOpen && isXl && (
            <div className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 fixed inset-0 z-40 hidden xl:block" onClick={() => s.closeGate()} aria-hidden="true" />
          )}

          {/* Guest on Legal (desktop): blur the shell; clicking the blur goes back home. The top band blurs text scrolling under the header. */}
          {legalFocus && (
            <>
              <div className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 fixed inset-0 z-40" onClick={() => router.push("/")} aria-hidden="true" />
              <div className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 fixed inset-x-0 top-0 z-[60] h-[64px]" onClick={() => router.push("/")} aria-hidden="true" />
            </>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="assertive">
        {guest && s.gateOpen ? "Sign in to laugh, share, save or post." : ""}
      </p>

      {/* Sign-in gate (tablet and phone) */}
      <Dialog.Root open={guest && s.gateOpen && !isXl} onOpenChange={(o) => !o && s.closeGate()}>
        <Dialog.Portal>
          <Dialog.Overlay className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 fixed inset-0 z-40" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 flex justify-center rounded-t-[4px] bg-elevated px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-8 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[4px] md:p-6">
            <Dialog.Title className="sr-only">Sign in to MISUH!</Dialog.Title>
            <Dialog.Description className="sr-only">Sign in to laugh, share, save or post.</Dialog.Description>
            <GuestPanel />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {!guest && <MobileNav />}
      {guest && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-base px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 md:hidden">
          <PrimaryButton onClick={() => s.requireAuth(() => {})} className="!h-11 !w-full !text-[14px]">
            Sign in
          </PrimaryButton>
        </div>
      )}
      {!guest && <MobileSearchPage open={searchPage} onOpenChange={setSearchPage} />}
      {!guest && <MobileMorePage open={morePage} onOpenChange={setMorePage} />}
      <Composer />
      <Toasts />
      <SignInIntro />
      <DevPanel />
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const s = useStore();
  return (
    <Suspense>
      {s.authLoading ? (
        <main className="flex min-h-dvh items-center justify-center bg-base px-4" role="status" aria-live="polite">
          <div className="flex w-full max-w-[220px] flex-col items-center gap-4">
            <Logo className="h-3 w-auto rotate-2" />
            <div className="h-0.5 w-24 overflow-hidden rounded-full bg-line" aria-hidden="true">
              <div className="loading-bar h-full w-1/3 rounded-full bg-white" />
            </div>
            <p className="text-center text-ink-muted">Loading…</p>
          </div>
        </main>
      ) : (
        <Shell>{children}</Shell>
      )}
    </Suspense>
  );
}
