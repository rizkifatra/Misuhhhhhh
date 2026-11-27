"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Composer } from "./Composer";
import { DetailPanel } from "./DetailPanel";
import { DevPanel } from "./DevPanel";
import { Toasts } from "./Feedback";
import { GuestPanel } from "./GuestPanel";
import { Icon, Logo } from "./Icon";
import { MobileNav } from "./MobileNav";
import { SearchBox } from "./SearchBox";
import { Sidebar } from "./Sidebar";
import { useStore } from "@/lib/store";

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

function Shell({ children }: { children: React.ReactNode }) {
  const s = useStore();
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const isXl = useIsXl();
  const postId = params.get("post");
  const wide = pathname === "/legal";
  const guest = !s.user;

  useEffect(() => {
    if (!s.gateOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && s.closeGate();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s.gateOpen, s]);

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

      <header className="fixed inset-x-0 top-0 z-30 border-b-[0.5px] border-line/60 bg-base/90 backdrop-blur-md">
        <div className="mx-auto grid h-[56px] max-w-[1440px] grid-cols-[auto_1fr_auto] items-center gap-3 px-4 md:grid-cols-[64px_minmax(0,600px)] md:justify-center md:gap-5 md:px-10 xl:grid-cols-[minmax(0,440px)_minmax(0,440px)_minmax(0,440px)]">
          <Link href="/" className="flex h-11 items-center rounded-[4px] md:h-9 md:px-3" aria-label="MISUH! home">
            <Logo />
          </Link>
          <Suspense>
            <SearchBox />
          </Suspense>
          {guest && (
            <button type="button" onClick={() => s.requireAuth(() => {})} className="h-7 rounded-[4px] bg-white px-3 font-semibold text-inverse hover:bg-ink-soft xl:hidden">
              Sign in
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1440px] px-4 pt-[56px] md:px-10">
        <div className="relative grid gap-5 pb-24 pt-3 md:grid-cols-[64px_minmax(0,600px)] md:justify-center md:pb-10 xl:grid-cols-[minmax(0,440px)_minmax(0,440px)_minmax(0,440px)]">
          {/* Column 1: fixed sidebar / guest panel */}
          <aside className="relative hidden md:block">
            <div className="fixed top-[56px] z-30 h-[calc(100dvh-56px)]">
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

          {/* Column 2 (and 3 for wide pages): scrollable feed */}
          <main id="main" tabIndex={-1} className={`min-w-0 outline-none ${wide ? "xl:col-span-2" : ""}`}>
            {children}
          </main>

          {/* Column 3: fixed post detail on wide screens */}
          {!wide && (
            <div className="hidden xl:block">
              {postId && isXl && (
                <div className="fixed top-[56px] h-[calc(100dvh-56px)] overflow-y-auto">
                  <div className="flex flex-col gap-2 pt-3">
                    <DetailPanel postId={postId} />
                    <button type="button" onClick={closeDetail} className="flex h-8 items-center gap-2 self-end rounded-[4px] px-2 text-ink-muted hover:bg-surface hover:text-ink">
                      <span>Close detail</span>
                      <Icon name="close" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Guest blur: always blur feed columns for unauthenticated users */}
          {guest && isXl && (
            <div className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 absolute inset-y-0 right-0 z-20 hidden rounded-[4px] xl:block" style={{ left: "calc((100% - 40px) / 3 + 20px)" }} aria-hidden="true" />
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="assertive">
        {guest ? "Sign in to laugh, share, save or post." : ""}
      </p>

      {/* Sign-in gate (tablet and phone) */}
      <Dialog.Root open={guest && s.gateOpen && !isXl} onOpenChange={(o) => !o && s.closeGate()}>
        <Dialog.Portal>
          <Dialog.Overlay className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 fixed inset-0 z-40" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 flex justify-center rounded-t-[4px] bg-elevated px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-4 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[4px] md:p-6">
            <Dialog.Title className="sr-only">Sign in to MISUH!</Dialog.Title>
            <Dialog.Description className="sr-only">Sign in to laugh, share, save or post.</Dialog.Description>
            <Dialog.Close className="tap absolute right-2 top-2 rounded-[4px] hover:bg-surface" aria-label="Close">
              <Icon name="close" />
            </Dialog.Close>
            <GuestPanel />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {!guest && <MobileNav />}
      <Composer />
      <Toasts />
      <DevPanel />
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
