"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";
import { useStore } from "@/lib/store";
import { findBySlug, profileHref } from "@/lib/profile";
import { ReportDialog } from "@/components/Dialogs";
import { EmptyState, ErrorState, PrimaryButton, SkeletonList } from "@/components/Feedback";
import { Icon } from "@/components/Icon";
import { itemCls } from "@/components/PostCard";
import { ListFrame } from "@/components/PostList";
import { ProfileFrame, type ProfileTab, profileMenuContent, profileMenuTrigger, useProfileLists } from "@/components/ProfileFrame";

const EMPTY: Record<ProfileTab, React.ReactNode> = {
  post: <EmptyState title="No misuh yet" body="Nothing posted here" />,
  laughed: <EmptyState icon="empty-laughed" title="Nothing here yet" body="No laughs yet" />,
  shared: <EmptyState icon="empty-shared" title="Nothing here yet" body="No shares yet" />,
  saved: <EmptyState icon="empty-saved" title="Nothing here yet" body="No saves yet" />,
};

// Another user's profile (Figma 125:2885).
export default function UserProfile() {
  const s = useStore();
  const router = useRouter();
  const { username } = useParams<{ username: string }>();
  const [user, setUser] = useState<User | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  useEffect(() => {
    let active = true;
    setProfileLoading(true);
    setProfileError(false);
    const query = decodeURIComponent(username).replace(/-/g, " ");
    void apiFetch<User[]>(`/api/search/users?q=${encodeURIComponent(query)}`)
      .then((results) => { if (active) setUser(findBySlug(results, username) ?? null); })
      .catch((error) => {
        console.error("Could not load the requested user profile.", error);
        if (active) {
          setUser(null);
          setProfileError(true);
        }
      })
      .finally(() => { if (active) setProfileLoading(false); });
    return () => { active = false; };
  }, [username, retryCount]);
  const isMe = !!s.user && user?.id === s.user?.id;
  const lists = useProfileLists(user?.id ?? "", (p) => p.status === "published");

  // Your own profile is Yours.
  useEffect(() => {
    if (isMe) router.replace("/yours");
  }, [isMe, router]);

  if (!s.user) {
    return (
      <>
        <h1 className="sr-only">Profile</h1>
        <ListFrame>
          <EmptyState
            title="Sign in to see this profile"
            body="Profiles show what a pseudonym posted, laughed at, shared and saved."
            action={<PrimaryButton onClick={() => s.requireAuth(() => {})}>Sign in</PrimaryButton>}
          />
        </ListFrame>
      </>
    );
  }

  if (profileLoading) {
    return (
      <>
        <h1 className="sr-only">Profile</h1>
        <ListFrame><div aria-busy="true" aria-label="Loading profile"><SkeletonList rows={2} /></div></ListFrame>
      </>
    );
  }

  if (profileError) {
    return (
      <>
        <h1 className="sr-only">Profile</h1>
        <ListFrame><ErrorState what="profile" onRetry={() => setRetryCount((count) => count + 1)} /></ListFrame>
      </>
    );
  }

  if (!user || isMe) {
    return (
      <>
        <h1 className="sr-only">Profile</h1>
        <ListFrame>{!user && <EmptyState icon="empty-search" title="User not found" body="This pseudonym doesn't exist" />}</ListFrame>
      </>
    );
  }

  return (
    <>
      <h1 className="sr-only">Profile of {user.username}</h1>
      <ProfileFrame username={user.username} basePath={profileHref(user.username)} lists={lists} empty={EMPTY} menu={<OtherUserMenu userId={user.id} username={user.username} />} />
    </>
  );
}

// Copy link, Not interested (hide all their posts from Home and Search), Report.
function OtherUserMenu({ userId, username }: { userId: string; username: string }) {
  const s = useStore();
  const [report, setReport] = useState(false);
  const muted = s.mutedUsers.has(userId);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${profileHref(username)}`);
      s.toast("Link copied", "link");
    } catch {
      s.toast("Couldn't copy. Try again", "alert");
    }
  };
  return (
    <>
      <Menu.Root>
        <Menu.Trigger className={profileMenuTrigger} aria-label={`More options for ${username}`}>
          <Icon name="dots" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content align="end" sideOffset={4} className={profileMenuContent}>
            <Menu.Item className={itemCls} onSelect={copy}>
              <span className="flex-1">Copy link</span>
              <Icon name="link" />
            </Menu.Item>
            {muted ? (
              <Menu.Item className={itemCls} onSelect={() => s.unmuteUser(userId)}>
                <span className="flex-1">Unhide</span>
                <Icon name="eye" />
              </Menu.Item>
            ) : (
              <Menu.Item className={itemCls} onSelect={() => s.muteUser(userId)}>
                <span className="flex-1">Not interested</span>
                <Icon name="eye-off" />
              </Menu.Item>
            )}
            <Menu.Item className={itemCls} onSelect={() => setReport(true)}>
              <span className="flex-1">Report</span>
              <Icon name="flag" />
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
      <ReportDialog open={report} onOpenChange={setReport} onSend={() => s.reportUser(userId)} title="Report this user" description="They won't know who reported them." />
    </>
  );
}
