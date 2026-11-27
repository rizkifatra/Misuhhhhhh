"use client";

import { useFeed } from "@/lib/store";
import { EmptyState } from "@/components/Feedback";
import { NewMisuhAction } from "@/components/Pages";
import { ListFrame, PostList } from "@/components/PostList";

export default function Home() {
  const feed = useFeed();
  return (
    <>
      <h1 className="sr-only">Home feed</h1>
      <ListFrame>
        <PostList posts={feed} empty={<EmptyState title="No misuh yet" body="Be the first to let it out." action={<NewMisuhAction />} />} />
      </ListFrame>
    </>
  );
}
