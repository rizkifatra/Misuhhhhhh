"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import type { InteractionKind, Post } from "@/lib/types";
import { Avatar, Icon } from "./Icon";
import { PostList } from "./PostList";
import { TabsFrame, TabsPanel } from "./TabsFrame";

export const PROFILE_TABS = [
  ["post", "Post"],
  ["laughed", "Laughed"],
  ["shared", "Shared"],
  ["saved", "Saved"],
] as const;
export type ProfileTab = (typeof PROFILE_TABS)[number][0];

const KIND: Record<Exclude<ProfileTab, "post">, InteractionKind> = { laughed: "laugh", shared: "share", saved: "save" };

/** Current tab from ?tab=, Post by default. */
export function useProfileTab(): ProfileTab {
  const raw = useSearchParams().get("tab");
  return PROFILE_TABS.some(([v]) => v === raw) ? (raw as ProfileTab) : "post";
}

/** The four lists for one user: their posts, then what they laughed at, shared and saved. */
export function useProfileLists(userId: string, posted: (p: Post) => boolean): Record<ProfileTab, Post[]> {
  const s = useStore();
  const acted = (kind: InteractionKind) =>
    userId === s.user?.id
      ? s.myInteractions[kind].filter((p) => p.status === "published")
      : s.interactions
          .filter((i) => i.userId === userId && i.kind === kind)
          .map((i) => s.posts.find((p) => p.id === i.postId))
          .filter((p): p is Post => !!p && p.status === "published");
  return {
    post: (userId === s.user?.id ? s.myPosts : s.posts.filter((p) => p.authorId === userId)).filter(posted).sort((a, b) => b.createdAt - a.createdAt),
    laughed: acted(KIND.laughed),
    shared: acted(KIND.shared),
    saved: acted(KIND.saved),
  };
}

// Profile layout shared by Yours (Figma 127:3762) and other users (Figma 125:2885):
// header (avatar, name, menu, close) above Post / Laughed / Shared / Saved. Header and tabs stay put, the list scrolls.
export function ProfileFrame({
  username,
  basePath,
  lists,
  empty,
  menu,
  closable = true,
}: {
  username: string;
  /** Path of the Post tab; other tabs add ?tab=. */
  basePath: string;
  lists: Record<ProfileTab, Post[]>;
  empty: Record<ProfileTab, React.ReactNode>;
  /** The `•••` menu (it differs between Yours and other users). */
  menu: React.ReactNode;
  /** Close (X) back to Home. Other users' profiles have it; Yours does not. */
  closable?: boolean;
}) {
  const router = useRouter();
  const tab = useProfileTab();
  return (
    <TabsFrame
      value={tab}
      onValueChange={(v) => router.replace(v === "post" ? basePath : `${basePath}?tab=${v}`, { scroll: false })}
      label={`${username}'s lists`}
      tabs={PROFILE_TABS}
      header={
        <div className="flex h-11 shrink-0 items-center gap-3 px-3">
          <Avatar seed={username} />
          <p className="min-w-0 flex-1 truncate font-semibold lowercase">{username}</p>
          {/* Same pair as the post detail: More, then Close (back to Home). */}
          <div className="flex items-center gap-3">
            {menu}
            {closable && (
              <button type="button" onClick={() => router.push("/")} aria-label="Close profile" className="tap -m-1.5 rounded-[4px] hover:bg-surface">
                <Icon name="close" />
              </button>
            )}
          </div>
        </div>
      }
    >
      {PROFILE_TABS.map(([v]) => (
        <TabsPanel key={v} value={v}>
          <PostList posts={lists[v]} empty={empty[v]} />
        </TabsPanel>
      ))}
    </TabsFrame>
  );
}

/** Shared `•••` trigger + panel styling for profile menus. */
export const profileMenuTrigger = "tap -m-1.5 rounded-[4px] hover:bg-surface data-[state=open]:bg-surface";
export const profileMenuContent = "z-40 w-[220px] rounded-[4px] bg-elevated p-0 shadow-[0_8px_24px_rgba(0,0,0,0.5)]";
