"use client";

import { useStore } from "@/lib/store";
import { ME_ID } from "@/lib/mock-data";
import { EmptyState } from "@/components/Feedback";
import { SignInNeeded } from "@/components/Pages";
import { ListFrame, PostList } from "@/components/PostList";

export default function Hidden() {
  const s = useStore();
  const hidden = s.posts
    .filter((p) => p.authorId === ME_ID && p.status === "hidden_by_owner")
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <>
      <h1 className="sr-only">Hidden</h1>
      <ListFrame>
        {!s.user ? (
          <SignInNeeded what="hidden misuh" />
        ) : (
          <PostList
            posts={hidden}
            empty={
              <EmptyState
                icon="eye-off"
                title="Hidden empty"
                body="You haven't hidden any misuh yet."
              />
            }
          />
        )}
      </ListFrame>
    </>
  );
}
