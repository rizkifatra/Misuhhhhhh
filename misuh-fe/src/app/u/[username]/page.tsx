"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";
import { useStore } from "@/lib/store";
import { findBySlug, profileHref } from "@/lib/profile";
import { ReportDialog } from "@/components/Dialogs";
import { EmptyState, ErrorState, PrimaryButton, SkeletonList } from "@/components/Feedback";
import { MoreMenu } from "@/components/MoreMenu";
import { ListFrame } from "@/components/PostList";
import { ProfileFrame, type ProfileTab, profileMenuTrigger, useProfileLists } from "@/components/ProfileFrame";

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
      <MoreMenu
        label={`More options for ${username}`}
        triggerClassName={profileMenuTrigger}
        groups={[
          [{ label: "Copy link", icon: "link", onSelect: copy }],
          [muted
            ? { label: "Unhide", icon: "eye", onSelect: () => s.unmuteUser(userId) }
            : { label: "Not interested", icon: "eye-off", onSelect: () => s.muteUser(userId) }],
          [{ label: "Report", icon: "flag", onSelect: () => setReport(true) }],
        ]}
      />
      <ReportDialog open={report} onOpenChange={setReport} onSend={() => s.reportUser(userId)} title="Report this user" description="They won't know who reported them." />
    </>
  );
}
