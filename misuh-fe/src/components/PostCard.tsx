"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { forwardRef, useState } from "react";
import { Avatar, Icon } from "./Icon";
import { ConfirmDialog, ReportDialog } from "./Dialogs";
import { useStore } from "@/lib/store";
import { relativeTime } from "@/lib/time";
import { ProfileLink } from "./ProfileLink";
import type { Post } from "@/lib/types";
import { maskSensitiveText, splitPostLinks } from "@/lib/privacy";
import { ShareMenu } from "./ShareMenu";
import { MoreMenu } from "./MoreMenu";

function PostBody({ body }: { body: string }) {
  const displayBody = maskSensitiveText(body);
  return (
    <>
      {splitPostLinks(displayBody).map((part, index) => <span key={index}>{part.text}</span>)}
    </>
  );
}

export function shareUrl(id: string) {
  return typeof window === "undefined" ? `/m?id=${id}` : `${window.location.origin}/m?id=${id}`;
}

export function useOpenPost() {
  const s = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (id: string) => {
    // Guests: opening the detail needs sign-in (Figma 78:8547).
    if (!s.user) {
      s.requireAuth(() => {});
      return;
    }
    if (window.matchMedia("(min-width: 1280px)").matches && pathname !== "/m") {
      const p = new URLSearchParams(params.toString());
      p.set("post", id);
      router.push(`${pathname}?${p.toString()}`, { scroll: false });
    } else {
      router.push(`/m?id=${id}`);
    }
  };
}

type ActionButtonProps = { icon: string; activeIcon: string; active: boolean; count: number; label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>;

const ActionButton = forwardRef<HTMLButtonElement, ActionButtonProps>(function ActionButton(
  { icon, activeIcon, active, count, label, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={label === "Share" ? undefined : active}
      aria-label={`${label}${count ? `, ${count}` : ""}`}
      {...rest}
      className="tap -mx-1.5 gap-1 rounded-[4px] px-1.5 text-ink-soft hover:bg-surface active:bg-line"
    >
      <Icon name={active ? activeIcon : icon} />
      {count > 0 && <span aria-hidden="true">{count}</span>}
    </button>
  );
});

export function ActionBar({ post }: { post: Post }) {
  const s = useStore();
  const safeBody = maskSensitiveText(post.body);
  const excerpt = safeBody.length > 120 ? `${safeBody.slice(0, 117)}…` : safeBody;
  return (
    <div className="flex items-center gap-3 max-md:gap-5">
      <ActionButton icon="laugh" activeIcon="laugh-active" label="Laugh" active={s.has(post.id, "laugh")} count={s.count(post.id, "laugh")} onClick={() => s.toggle(post.id, "laugh")} />
      <ShareMenu
        postId={post.id}
        url={shareUrl(post.id)}
        text={`"${excerpt}" di MISUH!`}
        trigger={({ onClick }) => <ActionButton icon="share" activeIcon="share-active" label="Share" active={s.has(post.id, "share")} count={s.count(post.id, "share")} onClick={onClick ?? (() => {})} />}
      />
      <ActionButton icon="save" activeIcon="save-active" label="Save" active={s.has(post.id, "save")} count={s.count(post.id, "save")} onClick={() => s.toggle(post.id, "save")} />
    </div>
  );
}

export const itemCls =
  "flex h-9 w-full items-center gap-3 px-3 text-[12px] outline-none data-[highlighted]:bg-surface rounded-[4px]";

export function PostMenu({ post }: { post: Post }) {
  const s = useStore();
  const own = post.authorId === s.user?.id;
  const [confirm, setConfirm] = useState(false);
  const [report, setReport] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl(post.id));
      s.toast("Link copied", "link");
    } catch {
      s.toast("Couldn't copy. Try again", "alert");
    }
  };
  if (!s.user) {
    return (
      <button type="button" onClick={() => s.requireAuth(() => {})} className="tap -m-1.5 rounded-[4px] hover:bg-surface" aria-label="More options">
        <Icon name="dots" />
      </button>
    );
  }
  return (
    <>
      <MoreMenu
        label="More options"
        triggerClassName="tap -m-1.5 rounded-[4px] hover:bg-surface"
        groups={
          own
            ? [
                [{ label: "Copy link", icon: "link", onSelect: copy }],
                [
                  {
                    label: post.status === "hidden_by_owner" ? "Unhide" : "Hide",
                    icon: post.status === "hidden_by_owner" ? "eye" : "eye-off",
                    onSelect: () => s.setHidden(post.id, post.status !== "hidden_by_owner"),
                  },
                  { label: "Delete", icon: "trash", muted: true, onSelect: () => setConfirm(true) },
                ],
              ]
            : [
                [{ label: "Copy link", icon: "link", onSelect: copy }],
                [
                  s.notInterested.has(post.id)
                    ? { label: "Unhide", icon: "eye", onSelect: () => s.undoNotInterested(post.id) }
                    : { label: "Not interested", icon: "eye-off", onSelect: () => s.markNotInterested(post.id) },
                ],
                [{ label: "Report", icon: "flag", onSelect: () => s.requireAuth(() => setReport(true)) }],
              ]
        }
      />
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this misuh?"
        description="It disappears for everyone. This can't be undone."
        confirmLabel="Delete misuh"
        cancelLabel="Keep it"
        onConfirm={() => s.deletePost(post.id)}
      />
      <ReportDialog open={report} onOpenChange={setReport} onSend={() => s.report(post.id)} />
    </>
  );
}

// No label for hidden_by_owner: those posts only appear on the Hidden page, which already says so.
const STATUS_LABEL: Record<string, string> = {
  under_review: "Under review",
  removed: "Removed for breaking the rules",
};

export function PostCard({ post, expanded = false, selected = false, onClose }: { post: Post; expanded?: boolean; selected?: boolean; onClose?: () => void }) {
  const s = useStore();
  const open = useOpenPost();
  const author = s.usersById[post.authorId];
  const isMe = post.authorId === s.user?.id;
  return (
    <article aria-labelledby={`a-${post.id}`} className={`flex items-start gap-3 p-3 max-md:px-4 max-md:py-4 ${selected ? "bg-surface" : ""}`}>
      <ProfileLink userId={post.authorId} hiddenFromAT className="shrink-0 rounded-full">
        <Avatar seed={author?.username} />
      </ProfileLink>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1 whitespace-nowrap lowercase">
            <h2 id={`a-${post.id}`} className="truncate font-semibold">
              <ProfileLink userId={post.authorId} className="rounded-[4px] hover:underline">
                {author?.username}
                {isMe && <span className="sr-only"> (you)</span>}
              </ProfileLink>
            </h2>
            <span className="text-ink-muted">
              <span className="sr-only">posted </span>
              <time dateTime={new Date(post.createdAt).toISOString()} suppressHydrationWarning>{relativeTime(post.createdAt)}</time>
            </span>
            {STATUS_LABEL[post.status] && (
              <span className="ml-1 rounded-[4px] border-[0.5px] border-line-strong px-1.5 text-[11px] normal-case leading-[18px] text-ink-soft">{STATUS_LABEL[post.status]}</span>
            )}
          </div>
          {expanded ? (
            <p className="whitespace-pre-wrap break-words lowercase"><PostBody body={post.body} /></p>
          ) : (
            <button type="button" onClick={() => open(post.id)} className="-mx-1 rounded-[4px] px-1 text-left lowercase hover:text-ink-soft">
              <span className="line-clamp-2 break-words"><PostBody body={post.body} /></span>
              <span className="sr-only">. Open misuh</span>
            </button>
          )}
        </div>
        {post.status === "published" && <ActionBar post={post} />}
      </div>
      <div className="flex items-center gap-3 self-start">
        <PostMenu post={post} />
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close detail" className="tap -m-1.5 rounded-[4px] hover:bg-surface">
            <Icon name="close" />
          </button>
        )}
      </div>
    </article>
  );
}
