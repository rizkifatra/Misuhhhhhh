"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState } from "react";
import { Avatar, Icon } from "./Icon";
import { ConfirmDialog, ReportDialog } from "./Dialogs";
import { useStore } from "@/lib/store";
import { relativeTime } from "@/lib/mock-data";
import { ME_ID } from "@/lib/mock-data";
import type { Post } from "@/lib/types";

export function shareUrl(id: string) {
  return typeof window === "undefined" ? `/m?id=${id}` : `${window.location.origin}/m?id=${id}`;
}

export function useOpenPost() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (id: string) => {
    if (window.matchMedia("(min-width: 1280px)").matches && pathname !== "/m") {
      const p = new URLSearchParams(params.toString());
      p.set("post", id);
      router.push(`${pathname}?${p.toString()}`, { scroll: false });
    } else {
      router.push(`/m?id=${id}`);
    }
  };
}

function ActionButton({ icon, activeIcon, active, count, label, onClick }: { icon: string; activeIcon: string; active: boolean; count: number; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={label === "Share" ? undefined : active}
      aria-label={`${label}${count ? `, ${count}` : ""}`}
      className="tap -mx-1.5 gap-1 rounded-[4px] px-1.5 text-ink-soft hover:bg-surface active:bg-line"
    >
      <Icon name={active ? activeIcon : icon} />
      {count > 0 && <span aria-hidden="true">{count}</span>}
    </button>
  );
}

export function ActionBar({ post }: { post: Post }) {
  const s = useStore();
  const doShare = () =>
    s.requireAuth(async () => {
      const url = shareUrl(post.id);
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ url, text: post.body.slice(0, 80) });
        } catch {
          return;
        }
      } else {
        try {
          await navigator.clipboard.writeText(url);
          s.toast("Link copied", "link");
        } catch {
          s.toast("Couldn't copy. Try again", "alert");
          return;
        }
      }
      s.share(post.id);
    });
  return (
    <div className="flex items-center gap-3">
      <ActionButton icon="laugh" activeIcon="laugh-active" label="Laugh" active={s.has(post.id, "laugh")} count={s.count(post.id, "laugh")} onClick={() => s.toggle(post.id, "laugh")} />
      <ActionButton icon="share" activeIcon="share-active" label="Share" active={s.has(post.id, "share")} count={s.count(post.id, "share")} onClick={doShare} />
      <ActionButton icon="save" activeIcon="save-active" label="Save" active={s.has(post.id, "save")} count={s.count(post.id, "save")} onClick={() => s.toggle(post.id, "save")} />
    </div>
  );
}

const itemCls =
  "flex h-9 w-full items-center gap-3 px-3 text-[12px] outline-none data-[highlighted]:bg-surface rounded-[4px]";

export function PostMenu({ post }: { post: Post }) {
  const s = useStore();
  const own = post.authorId === ME_ID && !!s.user;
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
  return (
    <>
      <Menu.Root>
        <Menu.Trigger className="tap -m-1.5 rounded-[4px] hover:bg-surface data-[state=open]:bg-surface" aria-label="More options">
          <Icon name="dots" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content align="end" sideOffset={4} className="z-40 w-[220px] rounded-[4px] bg-elevated p-0 shadow-[0_8px_24px_rgba(0,0,0,0.5)]">
            <Menu.Item className={itemCls} onSelect={copy}>
              <span className="flex-1">Copy link</span>
              <Icon name="link" />
            </Menu.Item>
            {own ? (
              <>
                <Menu.Item className={itemCls} onSelect={() => s.setHidden(post.id, post.status !== "hidden_by_owner")}>
                  <span className="flex-1">{post.status === "hidden_by_owner" ? "Unhide" : "Hide"}</span>
                  <Icon name={post.status === "hidden_by_owner" ? "eye" : "eye-off"} />
                </Menu.Item>
                <Menu.Item className={`${itemCls} text-ink-muted`} onSelect={() => setConfirm(true)}>
                  <span className="flex-1">Delete</span>
                  <Icon name="trash" />
                </Menu.Item>
              </>
            ) : (
              <>
                <Menu.Item className={itemCls} onSelect={() => s.markNotInterested(post.id)}>
                  <span className="flex-1">Not interested</span>
                  <Icon name="eye-off" />
                </Menu.Item>
                <Menu.Item className={itemCls} onSelect={() => s.requireAuth(() => setReport(true))}>
                  <span className="flex-1">Report</span>
                  <Icon name="flag" />
                </Menu.Item>
              </>
            )}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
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

const STATUS_LABEL: Record<string, string> = {
  hidden_by_owner: "Hidden",
  under_review: "Under review",
  removed: "Removed for breaking the rules",
};

export function PostCard({ post, expanded = false, selected = false }: { post: Post; expanded?: boolean; selected?: boolean }) {
  const s = useStore();
  const open = useOpenPost();
  const author = s.usersById[post.authorId];
  const isMe = post.authorId === ME_ID && !!s.user;
  return (
    <article aria-labelledby={`a-${post.id}`} className={`flex items-start gap-3.5 p-4 transition-colors ${selected ? "bg-surface" : "hover:bg-surface/40"}`}>
      <Avatar />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 whitespace-nowrap lowercase">
            <h2 id={`a-${post.id}`} className="truncate font-semibold tracking-tight">
              {author?.username}
              {isMe && <span className="sr-only"> (you)</span>}
            </h2>
            <span className="text-[13px] text-ink-muted">
              <span className="sr-only">posted </span>
              <time dateTime={new Date(post.createdAt).toISOString()} suppressHydrationWarning>{relativeTime(post.createdAt)}</time>
            </span>
            {STATUS_LABEL[post.status] && (
              <span className="ml-1 rounded-[4px] border-[0.5px] border-line-strong px-1.5 text-[11px] normal-case leading-[18px] text-ink-soft">{STATUS_LABEL[post.status]}</span>
            )}
          </div>
          {expanded ? (
            <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed lowercase text-ink/95">{post.body}</p>
          ) : (
            <button type="button" onClick={() => open(post.id)} className="-mx-1 rounded-[4px] px-1 text-left lowercase hover:text-ink-soft">
              <span className="line-clamp-2 break-words text-[15px] leading-relaxed text-ink/95">{post.body}</span>
              <span className="sr-only">. Open misuh</span>
            </button>
          )}
        </div>
        {post.status === "published" && <ActionBar post={post} />}
      </div>
      <div className="self-start">
        <PostMenu post={post} />
      </div>
    </article>
  );
}
