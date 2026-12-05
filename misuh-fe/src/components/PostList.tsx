"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { EmptyState, ErrorState, SkeletonList } from "./Feedback";
import { PostCard } from "./PostCard";
import { useStore } from "@/lib/store";
import type { Post } from "@/lib/types";

const GUEST_POST_LIMIT = 20;//limitation unlogin user

export function ListFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-list-frame=""
      className="no-scrollbar relative h-[calc(100dvh-80px-var(--mobile-nav-h,0px)-var(--page-title-h,0px))] overflow-y-auto overscroll-contain break-words border-t-[0.5px] border-line max-md:-mx-4 md:h-[calc(100dvh-76px)] md:rounded-[4px] md:border-[0.5px]"
    >
      {children}
    </div>
  );
}

export function PostList({ posts, empty }: { posts: Post[]; empty: React.ReactNode }) {
  const s = useStore();
  const { requireAuth } = s;
  const pathname = usePathname();
  const selected = useSearchParams().get("post");
  const guestLimitRef = useRef<HTMLLIElement>(null);
  const guestFeed = pathname === "/" && !s.user;

  useEffect(() => {
    if (!guestFeed || posts.length <= GUEST_POST_LIMIT) return;
    const sentinel = guestLimitRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) requireAuth(() => {});
    }, { threshold: 0.1 });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [guestFeed, posts.length, requireAuth]);

  if (s.devState === "loading" || s.refreshing) return <SkeletonList />;
  if (s.devState === "error" || s.devState === "offline") return <ErrorState offline={s.devState === "offline"} onRetry={() => s.setDevState("normal")} />;
  if (s.devState === "empty" || posts.length === 0) return <>{empty}</>;
  return (
    <ul>
      {posts.slice(0, guestFeed ? GUEST_POST_LIMIT : undefined).map((p, i) => (
        <li key={p.id} className={i ? "hairline-t" : ""}>
          <PostCard post={p} selected={selected === p.id} />
        </li>
      ))}
      {guestFeed && posts.length > GUEST_POST_LIMIT && (
        <li ref={guestLimitRef} aria-hidden="true" className="h-px" />
      )}
    </ul>
  );
}

export { EmptyState };
