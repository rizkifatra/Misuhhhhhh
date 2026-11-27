"use client";

import * as Accordion from "@radix-ui/react-accordion";
import { Avatar, Icon } from "./Icon";
import { PostCard } from "./PostCard";
import { useStore } from "@/lib/store";
import { relativeTime } from "@/lib/mock-data";
import type { InteractionKind } from "@/lib/types";

const SECTIONS: { kind: InteractionKind; label: string; icon: string; empty: string }[] = [
  { kind: "laugh", label: "Laugh", icon: "laugh", empty: "No laughs yet" },
  { kind: "share", label: "Shared", icon: "share", empty: "No shares yet" },
  { kind: "save", label: "Saved", icon: "save", empty: "No saves yet" },
];

export function DetailPanel({ postId }: { postId: string }) {
  const s = useStore();
  const post = s.posts.find((p) => p.id === postId);
  if (!post || (post.status !== "published" && post.authorId !== "u-me")) {
    return (
      <div className="hairline rounded-[4px] p-3" role="alert">
        <p className="font-semibold">This misuh isn&apos;t available anymore.</p>
        <p className="text-ink-muted">It may have been deleted or hidden by its author.</p>
      </div>
    );
  }
  return (
    <section aria-label="Misuh detail" className="flex flex-col gap-5">
      <div className="hairline overflow-hidden rounded-[8px] bg-elevated/40">
        <PostCard post={post} expanded />
      </div>
      <Accordion.Root type="multiple" defaultValue={["laugh"]} className="flex flex-col gap-4">
        {SECTIONS.map((sec) => {
          const list = s.interactions.filter((i) => i.postId === post.id && i.kind === sec.kind).sort((a, b) => b.at - a.at);
          return (
            <Accordion.Item key={sec.kind} value={sec.kind} className="hairline overflow-hidden rounded-[8px] bg-elevated/40">
              <Accordion.Header>
                <Accordion.Trigger className="group flex h-11 w-full items-center gap-3 px-3.5 text-left hover:bg-surface">
                  <Icon name={sec.icon} />
                  <span className="flex-1 font-semibold">{sec.label}</span>
                  <span className="text-ink-soft">{list.length}</span>
                  <Icon name="acc-down" className="group-data-[state=open]:hidden" />
                  <Icon name="acc-up" className="hidden group-data-[state=open]:block" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content>
                {!s.user ? (
                  <p className="hairline-t px-3.5 py-3 text-ink-muted">Sign in to see who.</p>
                ) : list.length === 0 ? (
                  <p className="hairline-t px-3.5 py-3 text-ink-muted">{sec.empty}</p>
                ) : (
                  <ul>
                    {list.map((i) => (
                      <li key={`${i.userId}-${i.kind}`} className="hairline-t flex h-11 items-center gap-3 px-3.5 lowercase">
                        <Avatar />
                        <span className="font-semibold">{s.usersById[i.userId]?.username}</span>
                        <span className="text-ink-muted">{relativeTime(i.at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Accordion.Content>
            </Accordion.Item>
          );
        })}
      </Accordion.Root>
    </section>
  );
}
