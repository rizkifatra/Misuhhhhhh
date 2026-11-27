"use client";

import { useStore } from "@/lib/store";
import { ME_ID } from "@/lib/mock-data";
import type { InteractionKind } from "@/lib/types";
import { EmptyState, PrimaryButton } from "./Feedback";
import { Icon } from "./Icon";
import { ListFrame, PostList } from "./PostList";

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

const LISTS: Record<Exclude<InteractionKind, never>, { title: string; icon: string; empty: string; body: string; what: string }> = {
  laugh: { title: "Laughed", icon: "empty-laughed", empty: "Laughed empty", body: "Nothing funny enough to make you laugh. Yet", what: "laughs" },
  share: { title: "Shared", icon: "empty-shared", empty: "Shared empty", body: "Sharing isn't scaring", what: "shares" },
  save: { title: "Saved", icon: "empty-saved", empty: "Saved empty", body: "Your save list is in its minimalist era", what: "saved misuh" },
};

export function InteractionListPage({ kind }: { kind: InteractionKind }) {
  const s = useStore();
  const cfg = LISTS[kind];
  const posts = s.interactions
    .filter((i) => i.userId === ME_ID && i.kind === kind)
    .sort((a, b) => b.at - a.at)
    .map((i) => s.posts.find((p) => p.id === i.postId))
    .filter((p): p is NonNullable<typeof p> => !!p && p.status === "published");
  return (
    <>
      <h1 className="sr-only">{cfg.title}</h1>
      <ListFrame>{!s.user ? <SignInNeeded what={cfg.what} /> : <PostList posts={posts} empty={<EmptyState icon={cfg.icon} title={cfg.empty} body={cfg.body} />} />}</ListFrame>
    </>
  );
}
