import { loadLegalDoc } from "@/lib/legal";
import { LegalGuestExit } from "@/components/LegalGuestExit";
import { LegalTabs } from "@/components/LegalTabs";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Legal" };

export default function Legal() {
  return (
    <>
      <h1 className="sr-only">Legal</h1>
      <LegalGuestExit />
      <LegalTabs terms={loadLegalDoc("terms")} privacy={loadLegalDoc("privacy")} />
    </>
  );
}
