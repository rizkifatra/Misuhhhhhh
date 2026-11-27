"use client";

import { useStore } from "@/lib/store";
import { ME_ID } from "@/lib/mock-data";
import { EmptyState } from "@/components/Feedback";
import { NewMisuhAction, SignInNeeded } from "@/components/Pages";
import { ListFrame, PostList } from "@/components/PostList";

export default function Yours() {
  const s = useStore();
  const mine = s.posts.filter((p) => p.authorId === ME_ID).sort((a, b) => b.createdAt - a.createdAt);
  return (
    <>
      <h1 className="sr-only">Yours</h1>
      <ListFrame>
        {!s.user ? (
          <SignInNeeded what="misuh" />
        ) : (
          <PostList posts={mine} empty={<EmptyState title="You haven't posted yet" body="Your misuh will show up here." action={<NewMisuhAction />} />} />
        )}
      </ListFrame>
    </>
  );
}
