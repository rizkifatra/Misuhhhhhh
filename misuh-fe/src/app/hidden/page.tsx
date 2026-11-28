"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { ME_ID } from "@/lib/mock-data";
import { EmptyState } from "@/components/Feedback";
import { SignInNeeded } from "@/components/Pages";
import { ListFrame, PostList } from "@/components/PostList";
import { TabsFrame, TabsPanel } from "@/components/TabsFrame";

const TABS = [
  ["yours", "Yours"],
  ["public", "Public"],
] as const;

// Hidden: own posts the user hid (Yours) and other people's posts marked "Not interested" (Public).
export default function Hidden() {
  const s = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") === "public" ? "public" : "yours";
  const byNewest = <T extends { createdAt: number }>(a: T, b: T) => b.createdAt - a.createdAt;
  const yours = s.posts.filter((p) => p.authorId === ME_ID && p.status === "hidden_by_owner").sort(byNewest);
  const publicPosts = s.posts.filter((p) => p.authorId !== ME_ID && p.status === "published" && s.notInterested.has(p.id)).sort(byNewest);
  const empty = <EmptyState icon="empty-hidden" title="Hidden empty" body="You see everything" />;

  return (
    <>
      <h1 className="sr-only">Hidden</h1>
      {!s.user ? (
        <ListFrame>
          <SignInNeeded what="hidden misuh" />
        </ListFrame>
      ) : (
        <TabsFrame
          value={tab}
          onValueChange={(v) => router.replace(v === "public" ? "/hidden?tab=public" : "/hidden", { scroll: false })}
          label="Hidden from"
          tabs={TABS}
        >
          <TabsPanel value="yours">
            <PostList posts={yours} empty={empty} />
          </TabsPanel>
          <TabsPanel value="public">
            <PostList posts={publicPosts} empty={empty} />
          </TabsPanel>
        </TabsFrame>
      )}
    </>
  );
}
