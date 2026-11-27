"use client";

import * as Tabs from "@radix-ui/react-tabs";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore, useFeed } from "@/lib/store";
import { USERS } from "@/lib/mock-data";
import { EmptyState } from "@/components/Feedback";
import { Avatar } from "@/components/Icon";
import { ListFrame, PostList } from "@/components/PostList";

export default function Search() {
  const params = useSearchParams();
  const router = useRouter();
  const s = useStore();
  const feed = useFeed();
  const q = (params.get("q") ?? "").trim();
  const tab = params.get("tab") === "user" ? "user" : "trending";
  const t = q.toLowerCase();
  const score = (id: string, at: number) => (s.count(id, "laugh") + 2 * s.count(id, "share") + 1.5 * s.count(id, "save")) / Math.pow((Date.now() - at) / 3_600_000 + 2, 1.5);
  const posts = feed.filter((p) => t && p.body.toLowerCase().includes(t)).sort((a, b) => score(b.id, b.createdAt) - score(a.id, a.createdAt));
  const users = USERS.filter((u) => t && u.username.includes(t));

  return (
    <>
      <h1 className="sr-only">Search results for {q}</h1>
      <ListFrame>
        <Tabs.Root value={tab} onValueChange={(v) => router.replace(`/search?q=${encodeURIComponent(q)}&tab=${v}`)}>
          <Tabs.List aria-label="Result type" className="hairline-b grid grid-cols-2">
            {[
              ["trending", "Trending"],
              ["user", "User"],
            ].map(([v, label]) => (
              <Tabs.Trigger key={v} value={v} className="h-11 border-b border-transparent font-semibold text-ink-muted hover:text-ink data-[state=active]:border-white data-[state=active]:text-ink">
                {label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          <Tabs.Content value="trending">
            <PostList posts={posts} empty={<EmptyState title="Nothing found" body={`No misuh matches "${q}". Try another word.`} />} />
          </Tabs.Content>
          <Tabs.Content value="user">
            {users.length === 0 ? (
              <EmptyState title="Nothing found" body={`No users named "${q}".`} />
            ) : (
              <ul>
                {users.map((u, i) => (
                  <li key={u.id} className={i ? "hairline-t" : ""}>
                    <button type="button" onClick={() => s.toast("Profiles are coming soon", "alert")} className="flex h-11 w-full items-center gap-3 px-3 text-left hover:bg-surface">
                      <Avatar />
                      <span className="font-semibold lowercase">{u.username}</span>
                      <span className="ml-auto text-ink-muted">Profile coming soon</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Tabs.Content>
        </Tabs.Root>
      </ListFrame>
    </>
  );
}
