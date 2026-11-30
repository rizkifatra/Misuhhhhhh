"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore, useFeed } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";
import { EmptyState, ErrorState, PrimaryButton } from "@/components/Feedback";
import { Avatar } from "@/components/Icon";
import { ListFrame, PostList } from "@/components/PostList";
import { ProfileLink } from "@/components/ProfileLink";
import { TabsFrame, TabsPanel } from "@/components/TabsFrame";

export default function Search() {
  const params = useSearchParams();
  const router = useRouter();
  const s = useStore();
  const feed = useFeed();
  const [users, setUsers] = useState<User[]>([]);
  const [usersError, setUsersError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const q = (params.get("q") ?? "").trim();
  const tab = params.get("tab") === "user" ? "user" : "trending";
  const t = q.toLowerCase();
  const score = (id: string, at: number) => (s.count(id, "laugh") + 2 * s.count(id, "share") + 1.5 * s.count(id, "save")) / Math.pow((Date.now() - at) / 3_600_000 + 2, 1.5);
  const posts = feed.filter((p) => t && p.body.toLowerCase().includes(t)).sort((a, b) => score(b.id, b.createdAt) - score(a.id, a.createdAt));
  useEffect(() => {
    if (!s.user || tab !== "user" || !q) {
      setUsers([]);
      setUsersError(false);
      return;
    }
    let active = true;
    setUsers([]);
    setUsersError(false);
    void apiFetch<User[]>(`/api/search/users?q=${encodeURIComponent(q)}`)
      .then((result) => {
        if (!Array.isArray(result)) throw new Error("User search API returned a non-array response.");
        if (active) setUsers(result);
      })
      .catch((error) => {
        console.error("Could not search users.", error);
        if (active) {
          setUsers([]);
          setUsersError(true);
        }
      });
    return () => { active = false; };
  }, [q, retryCount, s.user, tab]);

  // Guests: search needs sign-in, also when the URL is opened directly.
  if (!s.user) {
    return (
      <>
        <h1 className="sr-only">Search</h1>
        <ListFrame>
          <EmptyState
            icon="empty-search"
            title="Sign in to search"
            body="Search misuh and users after you sign in."
            action={<PrimaryButton onClick={() => s.requireAuth(() => {})}>Sign in</PrimaryButton>}
          />
        </ListFrame>
      </>
    );
  }

  return (
    <>
      <h1 className="sr-only">Search results for {q}</h1>
      <TabsFrame
        value={tab}
        onValueChange={(v) => router.replace(`/search?q=${encodeURIComponent(q)}&tab=${v}`, { scroll: false })}
        label="Result type"
        tabs={[
          ["trending", "Trending"],
          ["user", "User"],
        ]}
      >
        <TabsPanel value="trending">
          <PostList posts={posts} empty={<EmptyState icon="empty-search" title="Nothing found" body="You see nothing" />} />
        </TabsPanel>
        <TabsPanel value="user">
          {usersError ? (
            <ErrorState what="users" onRetry={() => setRetryCount((count) => count + 1)} />
          ) : users.length === 0 ? (
            <EmptyState icon="empty-search" title="Nothing found" body="You see nothing" />
          ) : (
            <ul>
              {users.map((u, i) => (
                <li key={u.id} className={i ? "hairline-t" : ""}>
                  <ProfileLink userId={u.id} className="flex h-11 w-full items-center gap-3 px-3 text-left hover:bg-surface">
                    <Avatar seed={u.username} />
                    <span className="font-semibold lowercase">{u.username}</span>
                  </ProfileLink>
                </li>
              ))}
            </ul>
          )}
        </TabsPanel>
      </TabsFrame>
    </>
  );
}
