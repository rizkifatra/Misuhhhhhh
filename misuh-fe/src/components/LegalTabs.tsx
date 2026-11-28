"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { LegalDoc } from "@/lib/legal";
import { TabsFrame, TabsPanel } from "./TabsFrame";

// Figma 108:2489: one framed column, tabs on top (active = white semibold + white underline), sections below.
export function LegalTabs({ terms, privacy }: { terms: LegalDoc; privacy: LegalDoc }) {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") === "privacy" ? "privacy" : "terms";
  const docs = [
    ["terms", terms],
    ["privacy", privacy],
  ] as const;

  return (
    <TabsFrame
      value={tab}
      onValueChange={(v) => router.replace(v === "privacy" ? "/legal?tab=privacy" : "/legal", { scroll: false })}
      label="Legal documents"
      tabs={docs.map(([v, doc]) => [v, doc.title] as const)}
    >
      {docs.map(([v, doc]) => (
        <TabsPanel key={v} value={v}>
          <h2 className="sr-only">
            {doc.title}, {doc.version}
          </h2>
          {doc.sections.map((sec, i) => (
            <section key={sec.heading} className={`flex flex-col gap-1 p-3 lowercase ${i ? "hairline-t" : ""}`}>
              <h3 className="font-semibold">{sec.heading}</h3>
              <div className="flex flex-col gap-3 text-ink-muted">
                {sec.paragraphs.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </TabsPanel>
      ))}
    </TabsFrame>
  );
}
