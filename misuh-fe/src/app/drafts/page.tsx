"use client";

import { useStore } from "@/lib/store";
import { relativeTime } from "@/lib/time";
import { EmptyState, ErrorState, SkeletonList } from "@/components/Feedback";
import { Avatar } from "@/components/Icon";
import { SignInNeeded } from "@/components/Pages";
import { ListFrame } from "@/components/PostList";
import { MoreMenu } from "@/components/MoreMenu";

export default function Drafts() {
  const s = useStore();
  let content: React.ReactNode;
  if (!s.user) content = <SignInNeeded what="drafts" />;
  else if (s.devState === "loading") content = <SkeletonList rows={3} />;
  else if (s.devState === "error" || s.devState === "offline") content = <ErrorState offline={s.devState === "offline"} what="drafts" onRetry={() => s.setDevState("normal")} />;
  else if (s.devState === "empty" || s.drafts.length === 0) content = <EmptyState icon="empty-draft" title="Draft empty" body="No words waiting to be told" />;
  else
    content = (
      <ul>
        {s.drafts.map((d, i) => (
          <li key={d.id} className={`flex items-start gap-3 p-3 ${i ? "hairline-t" : ""}`}>
            <Avatar seed={s.user?.username} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-center gap-1 lowercase">
                <span className="font-semibold">{s.user?.username}</span>
                <span className="text-ink-muted">
                  <span className="sr-only">saved </span>
                  {relativeTime(d.updatedAt)}
                </span>
              </div>
              <button type="button" onClick={() => s.openComposer(d)} className="-mx-1 rounded-[4px] px-1 text-left lowercase hover:text-ink-soft">
                <span className="line-clamp-2 break-words">{d.body}</span>
                <span className="sr-only">. Continue this draft</span>
              </button>
            </div>
            <MoreMenu
              label="Draft options"
              triggerClassName="tap -m-1.5 self-start rounded-[4px] hover:bg-surface"
              groups={[[{ label: "Delete", icon: "trash", muted: true, onSelect: () => s.deleteDraft(d.id) }]]}
            />
          </li>
        ))}
      </ul>
    );
  return (
    <>
      <h1 className="sr-only">Drafts</h1>
      <ListFrame>{content}</ListFrame>
    </>
  );
}
