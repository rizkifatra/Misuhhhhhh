"use client";

import * as Accordion from "@radix-ui/react-accordion";
import { Avatar, Icon } from "./Icon";
import { PostCard } from "./PostCard";
import { ProfileLink } from "./ProfileLink";
import { SkeletonList } from "./Feedback";
import { useStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import type { InteractionKind, User } from "@/lib/types";
import { useEffect, useState } from "react";

const SECTIONS: { kind: InteractionKind; label: string; icon: string; empty: string }[] = [
  { kind: "laugh", label: "Laugh", icon: "laugh", empty: "No laughs yet" },
  { kind: "share", label: "Shared", icon: "share", empty: "No shares yet" },
  { kind: "save", label: "Saved", icon: "save", empty: "No saves yet" },
];

type InteractionListState = { status: "loading" | "ready" | "error"; users: User[] };

function InteractionList({ postId, kind, count, empty }: { postId: string; kind: InteractionKind; count: number; empty: string }) {
  const [state, setState] = useState<InteractionListState>({ status: "loading", users: [] });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setState((current) => ({ status: "loading", users: current.users }));
    void apiFetch<User[] | null>(`/api/posts/${postId}/interactions?kind=${kind}`)
      .then((users) => {
        if (users !== null && !Array.isArray(users)) throw new Error("Post interaction API returned invalid data.");
        if (active) setState({ status: "ready", users: users ?? [] });
      })
      .catch((error) => {
        console.error("Could not load post interactions.", error);
        if (active) setState({ status: "error", users: [] });
      });
    return () => {
      active = false;
    };
  }, [postId, kind, count, retry]);

  if (state.status === "loading" && state.users.length === 0) return <SkeletonList rows={1} />;
  if (state.status === "error") {
    return (
      <p className="hairline-t flex items-center justify-between gap-3 px-3 py-3 text-ink-muted" role="alert">
        Couldn&apos;t load this list.
        <button type="button" onClick={() => setRetry((current) => current + 1)} className="tap rounded-[4px] px-2 font-semibold text-ink hover:bg-surface">
          Try again
        </button>
      </p>
    );
  }
  if (state.users.length === 0) return <p className="hairline-t px-3 py-3 text-ink-muted">{empty}</p>;
  return (
    <ul>
      {state.users.map((user) => (
        <li key={user.id} className="hairline-t">
          <ProfileLink userId={user.id} className="flex h-11 w-full items-center gap-3 px-3 text-left lowercase hover:bg-surface">
            <Avatar seed={user.username} />
            <span className="font-semibold">{user.username}</span>
          </ProfileLink>
        </li>
      ))}
    </ul>
  );
}

export function DetailPanel({ postId, onClose }: { postId: string; onClose?: () => void }) {
  const s = useStore();
  const post = s.posts.find((p) => p.id === postId);
  if (!post || (post.status !== "published" && post.authorId !== "u-me")) {
    return (
      <div className="hairline flex items-start gap-3 rounded-[4px] p-3" role="alert">
        <div className="flex-1">
          <p className="font-semibold">This misuh isn&apos;t available anymore.</p>
          <p className="text-ink-muted">It may have been deleted or hidden by its author.</p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close detail" className="tap -m-1.5 rounded-[4px] hover:bg-surface">
            <Icon name="close" />
          </button>
        )}
      </div>
    );
  }
  return (
    <section aria-label="Misuh detail" className="flex flex-col gap-5">
      <div className="hairline overflow-hidden rounded-[4px]">
        <PostCard post={post} expanded onClose={onClose} />
      </div>
      <Accordion.Root type="multiple" defaultValue={["laugh"]} className="flex flex-col gap-5">
        {SECTIONS.map((sec) => {
          const field = sec.kind === "laugh" ? "laughs" : sec.kind === "share" ? "shares" : "saves";
          const count = post[field] ?? 0;
          return (
            <Accordion.Item key={sec.kind} value={sec.kind} className="hairline overflow-hidden rounded-[4px]">
              <Accordion.Header>
                <Accordion.Trigger className="group flex h-11 w-full items-center gap-3 px-3 text-left hover:bg-surface">
                  <Icon name={sec.icon} />
                  <span className="flex-1 font-semibold">{sec.label}</span>
                  <span className="text-ink-soft">{count}</span>
                  <Icon name="acc-down" className="group-data-[state=open]:hidden" />
                  <Icon name="acc-up" className="hidden group-data-[state=open]:block" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content>
                {!s.user ? (
                  <p className="hairline-t px-3 py-3 text-ink-muted">Sign in to see who.</p>
                ) : (
                  <InteractionList postId={post.id} kind={sec.kind} count={count} empty={sec.empty} />
                )}
              </Accordion.Content>
            </Accordion.Item>
          );
        })}
      </Accordion.Root>
    </section>
  );
}
