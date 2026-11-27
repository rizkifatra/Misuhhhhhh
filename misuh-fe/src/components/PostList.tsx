"use client";

import { useSearchParams } from "next/navigation";
import { EmptyState, ErrorState, SkeletonList } from "./Feedback";
import { PostCard } from "./PostCard";
import { useStore } from "@/lib/store";
import type { Post } from "@/lib/types";

export function ListFrame({ children }: { children: React.ReactNode }) {
  return <div className="hairline min-h-[calc(100dvh-140px)] overflow-hidden rounded-[8px] bg-elevated/40 backdrop-blur-xs">{children}</div>;
}

export function PostList({ posts, empty }: { posts: Post[]; empty: React.ReactNode }) {
  const s = useStore();
  const selected = useSearchParams().get("post");
  if (s.devState === "loading") return <SkeletonList />;
  if (s.devState === "error" || s.devState === "offline") return <ErrorState offline={s.devState === "offline"} onRetry={() => s.setDevState("normal")} />;
  if (s.devState === "empty" || posts.length === 0) return <>{empty}</>;
  return (
    <ul>
      {posts.map((p, i) => (
        <li key={p.id} className={i ? "hairline-t" : ""}>
          <PostCard post={p} selected={selected === p.id} />
        </li>
      ))}
    </ul>
  );
}

export { EmptyState };
