"use client";

import { Icon } from "./Icon";
import { useStore } from "@/lib/store";

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-[84px] z-50 md:bottom-5">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="absolute bottom-0 left-1/2 flex w-[220px] max-md:w-[calc(100vw-32px)] items-center gap-3 rounded-[4px] bg-white px-3 py-2 text-[12px] font-semibold text-inverse"
          style={{ animation: "toast-in 160ms ease-out", transform: "translateX(-50%)" }}
        >
          <Icon name={`toast-${t.icon}`} />
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: string; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 p-3 text-center">
      {icon && <Icon name={icon} size={40} />}
      <div className="flex flex-col gap-1">
        <p className="font-semibold text-ink">{title}</p>
        <p className="text-ink-muted">{body}</p>
      </div>
      {action}
    </div>
  );
}

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading misuh">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={`flex gap-3 p-3 ${i ? "hairline-t" : ""}`}>
          <div className="skeleton size-5 rounded-full" />
          <div className="flex flex-1 flex-col gap-2 pt-0.5">
            <div className="skeleton h-3 w-28" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-3/5" />
            <div className="mt-1 flex gap-3">
              <div className="skeleton h-4 w-8" />
              <div className="skeleton h-4 w-8" />
              <div className="skeleton h-4 w-8" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ offline, onRetry, what = "misuh" }: { offline?: boolean; onRetry: () => void; what?: string }) {
  return (
    <div role="alert" className="flex min-h-[420px] flex-col items-center justify-center gap-3 p-3 text-center">
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{offline ? "You're offline" : `Couldn't load ${what}`}</p>
        <p className="text-ink-muted">{offline ? "Connect to the internet and try again." : "Check your connection and try again."}</p>
      </div>
      <button type="button" onClick={onRetry} className="rounded-[4px] bg-white px-3 py-2 font-semibold text-inverse hover:bg-ink-soft active:bg-[#aaaaaa]">
        Try again
      </button>
    </div>
  );
}

export function PrimaryButton({ children, className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={`flex h-9 w-[220px] max-w-full items-center justify-center gap-3 rounded-[4px] bg-white px-3 text-[12px] max-md:h-11 max-md:text-[14px] font-semibold text-inverse hover:bg-ink-soft active:bg-[#aaaaaa] disabled:opacity-50 disabled:hover:bg-white disabled:active:bg-white ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={`flex h-9 w-[220px] max-w-full items-center justify-center gap-3 rounded-[4px] px-3 text-[12px] max-md:h-11 max-md:text-[14px] font-semibold text-ink hover:bg-surface active:bg-line ${className}`}
    >
      {children}
    </button>
  );
}
