"use client";

import * as Tabs from "@radix-ui/react-tabs";

// One tab style everywhere (Figma 108:2489, 125:2885, 127:3762): active = white, semibold, 0.5px white underline; others muted.
const TRIGGER =
  "h-11 border-b-[0.5px] border-transparent text-ink-muted hover:text-ink data-[state=active]:border-white data-[state=active]:font-semibold data-[state=active]:text-ink";

// Shared tabbed frame (Legal, Hidden, Search). The frame fits the viewport:
// the tab bar stays put and only the active panel scrolls.
// The data attribute lets globals.css trim the page padding so the window itself never scrolls.
export function TabsFrame({
  value,
  onValueChange,
  label,
  tabs,
  header,
  children,
}: {
  value: string;
  onValueChange: (v: string) => void;
  label: string;
  tabs: readonly (readonly [string, React.ReactNode])[];
  /** Optional row above the tabs (profile header). It stays fixed with the tabs. */
  header?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Tabs.Root
      data-tabs-frame=""
      value={value}
      onValueChange={onValueChange}
      className="flex h-[calc(100dvh-80px-var(--mobile-nav-h,0px)-var(--page-title-h,0px))] flex-col overflow-hidden break-words border-t-[0.5px] border-line max-md:-mx-4 md:h-[calc(100dvh-76px)] md:rounded-[4px] md:border-[0.5px]"
    >
      {header}
      <Tabs.List aria-label={label} className="hairline-b grid shrink-0" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map(([v, text]) => (
          <Tabs.Trigger key={v} value={v} className={TRIGGER}>
            {text}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {children}
    </Tabs.Root>
  );
}

// Radix gives each panel tabIndex 0, so keyboard users can focus it and scroll with the arrow keys.
// relative: absolutely positioned children (sr-only text) stay inside the scroll area instead of stretching the page.
export function TabsPanel({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <Tabs.Content value={value} className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-offset-[-2px]">
      {children}
    </Tabs.Content>
  );
}
