"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { generateUsername } from "@/lib/mock-data";
import { GhostButton, PrimaryButton } from "@/components/Feedback";
import { Avatar } from "@/components/Icon";

// Proposal screen (design gap G-3): first sign-in, show the generated pseudonym.
export default function Welcome() {
  const s = useStore();
  const router = useRouter();
  const [name, setName] = useState("");
  const [adult, setAdult] = useState(false);
  useEffect(() => setName(generateUsername()), []);
  useEffect(() => {
    if (!s.pendingEmail && !s.user) router.replace("/");
  }, [s.pendingEmail, s.user, router]);

  return (
    <div className="hairline flex flex-col gap-10 rounded-[4px] p-3">
      <div className="flex flex-col gap-1">
        <h1 className="font-semibold">You&apos;ll post as</h1>
        <p className="text-ink-muted">Other people only see this name. Never your email.</p>
      </div>
      <div className="flex items-center gap-3">
        <Avatar />
        <p className="flex-1 font-semibold lowercase" aria-live="polite">
          {name}
        </p>
        <GhostButton className="w-auto" onClick={() => setName(generateUsername())}>
          Shuffle name
        </GhostButton>
      </div>
      <div className="flex flex-col gap-3">
        <label htmlFor="adult" className="flex items-center gap-3">
          <input id="adult" type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="size-4 accent-white" />
          I&apos;m 18 or older
        </label>
        <p className="text-ink-muted">Tip: don&apos;t use your real name, workplace or anything that points to you.</p>
      </div>
      <PrimaryButton
        disabled={!adult || !name}
        onClick={() => {
          s.signIn(name);
          router.push("/");
        }}
      >
        Start posting
      </PrimaryButton>
    </div>
  );
}
