"use client";

import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { profileHref } from "@/lib/profile";
import { EmptyState } from "@/components/Feedback";
import { NewMisuhAction, SignInNeeded } from "@/components/Pages";
import { MoreMenu } from "@/components/MoreMenu";
import { ListFrame } from "@/components/PostList";
import { ProfileFrame, type ProfileTab, profileMenuTrigger, useProfileLists, useProfileTab } from "@/components/ProfileFrame";

const EMPTY: Record<ProfileTab, React.ReactNode> = {
  post: <EmptyState title="You haven't posted yet" body="Your misuh will show up here." action={<NewMisuhAction />} />,
  laughed: <EmptyState icon="empty-laughed" title="Laughed empty" body="Nothing funny enough to make you laugh. Yet" />,
  shared: <EmptyState icon="empty-shared" title="Shared empty" body="Sharing isn't scaring" />,
  saved: <EmptyState icon="empty-saved" title="Saved empty" body="Your save list is in its minimalist era" />,
};

const SIGN_IN_WHAT: Record<ProfileTab, string> = { post: "misuh", laughed: "laughs", shared: "shares", saved: "saved misuh" };

// Yours (Figma 127:3762): your own posts plus Laughed, Shared and Saved in one page.
export default function Yours() {
  const s = useStore();
  const tab = useProfileTab();
  // Posts you hid live in Hidden > Yours, not here.
  const lists = useProfileLists(s.user?.id ?? "",  (p) => p.status !== "hidden_by_owner");
  if (!s.user) {
    return (
      <>
        <h1 className="sr-only">Yours</h1>
        <ListFrame>
          <SignInNeeded what={SIGN_IN_WHAT[tab]} />
        </ListFrame>
      </>
    );
  }
  return (
    <>
      <h1 className="sr-only">Yours</h1>
      <ProfileFrame username={s.user.username} basePath="/yours" lists={lists} empty={EMPTY} menu={<YoursMenu username={s.user.username} />} closable={false} />
    </>
  );
}

// Copy link (your public profile) and Log out. Log out lives here only, not in the navigation.
function YoursMenu({ username }: { username: string }) {
  const s = useStore();
  const router = useRouter();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${profileHref(username)}`);
      s.toast("Link copied", "link");
    } catch {
      s.toast("Couldn't copy. Try again", "alert");
    }
  };
  return (
    <MoreMenu
      label="More options for your account"
      triggerClassName={profileMenuTrigger}
      groups={[
        [{ label: "Copy link", icon: "link", onSelect: copy }],
        [
          {
            label: "Log out",
            icon: "logout",
            onSelect: () => {
              s.signOut({ showGate: window.matchMedia("(min-width: 1280px)").matches });
              router.push("/");
            },
          },
        ],
      ]}
    />
  );
}
