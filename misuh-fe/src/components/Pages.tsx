"use client";

import { useStore } from "@/lib/store";
import { EmptyState, PrimaryButton } from "./Feedback";
import { Icon } from "./Icon";

export function SignInNeeded({ what }: { what: string }) {
  const s = useStore();
  return (
    <EmptyState
      title={`Sign in to see your ${what}`}
      body="Your lists are tied to your pseudonym, not your real name."
      action={<PrimaryButton onClick={() => s.requireAuth(() => {})}>Sign in</PrimaryButton>}
    />
  );
}

export function NewMisuhAction() {
  const s = useStore();
  return (
    <PrimaryButton onClick={() => s.openComposer()}>
      <Icon name="plus" />
      New misuh
    </PrimaryButton>
  );
}
