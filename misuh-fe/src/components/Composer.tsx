"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar, Icon } from "./Icon";
import { GhostButton, PrimaryButton } from "./Feedback";
import { ModalFrame } from "./Dialogs";
import { MAX_LEN, useStore, type PostError } from "@/lib/store";

const ERRORS: Record<PostError, string> = {
  empty: "Write something first.",
  too_long: `Max ${MAX_LEN} characters. Shorten it a bit.`,
  network: "Couldn't post. Your text is still here, try again.",
};

export function Composer() {
  const s = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [error, setError] = useState<PostError | null>(null);
  const [askDraft, setAskDraft] = useState(false);
  const text = s.composer.text;
  const over = [...text].length > MAX_LEN;
  const empty = !text.trim();

  const requestClose = () => {
    if (empty) {
      s.closeComposer();
      setError(null);
    } else setAskDraft(true);
  };

  const submit = () => {
    const err = s.createPost();
    setError(err);
    if (!err && pathname === "/drafts") router.push("/");
  };

  return (
    <>
      <Dialog.Root open={s.composer.open && !askDraft} onOpenChange={(o) => !o && requestClose()}>
        <Dialog.Portal>
          <Dialog.Overlay className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 fixed inset-0 z-40" />
          <Dialog.Content className="fixed inset-0 z-50 flex flex-col gap-3 bg-base p-3 md:inset-auto md:bg-elevated md:left-1/2 md:top-1/2 md:w-[439px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[4px]">
            <div className="flex items-center gap-3">
              <span className="size-5" aria-hidden="true" />
              <Dialog.Title className="flex-1 text-center font-semibold">New misuh</Dialog.Title>
              <button type="button" onClick={requestClose} className="tap -m-1.5 rounded-[4px] hover:bg-surface" aria-label="Close">
                <Icon name="close" />
              </button>
            </div>
            <Dialog.Description className="sr-only">Write a misuh. It is public and shown under your pseudonym.</Dialog.Description>
            <form
              id="composer-form"
              className="flex min-h-0 flex-1 items-start gap-3 border-t-[0.5px] border-line pt-3 md:pb-7"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <Avatar seed={s.user?.username} />
              <div className="flex min-w-0 flex-1 flex-col gap-10">
                <div className="flex flex-1 flex-col gap-1">
                  <label htmlFor="composer-text" className="font-semibold lowercase">
                    {s.user?.username}
                    <span className="sr-only">, your misuh</span>
                  </label>
                  <textarea
                    id="composer-text"
                    autoFocus
                    value={text}
                    placeholder="Type here"
                    rows={3}
                    aria-invalid={!!error || over}
                    aria-describedby="composer-hint composer-error"
                    onChange={(e) => {
                      s.setComposerText(e.target.value);
                      if (error && error !== "network") setError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
                    }}
                    className="min-h-[60px] flex-1 resize-none bg-transparent text-ink outline-none focus-visible:outline-none placeholder:text-ink-muted md:flex-none"
                  />
                  <p id="composer-hint" className="text-ink-muted">
                    Sensitive details are automatically masked before your post is published.
                  </p>
                  <p id="composer-error" role="alert" className="text-[#ff8a80]">
                    {over ? ERRORS.too_long : error ? ERRORS[error] : ""}
                  </p>
                </div>
                <PrimaryButton type="submit" disabled={empty || over} className="max-md:hidden">
                  <Icon name="plus" />
                  New misuh
                </PrimaryButton>
              </div>
            </form>
            <div className="-mx-3 -mb-3 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 md:hidden">
              <PrimaryButton type="submit" form="composer-form" disabled={empty || over} className="!w-full">
                <Icon name="plus" />
                New misuh
              </PrimaryButton>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ModalFrame
        open={askDraft}
        onOpenChange={(o) => {
          if (!o) setAskDraft(false);
        }}
        title="Save to draft?"
        description="Edit & post later"
      >
        <div className="flex flex-col items-center gap-3">
          <PrimaryButton
            onClick={() => {
              s.saveDraft();
              setAskDraft(false);
              setError(null);
              router.push("/drafts");
            }}
          >
            Save
          </PrimaryButton>
          <GhostButton
            onClick={() => {
              s.closeComposer();
              setAskDraft(false);
              setError(null);
            }}
          >
            Don&apos;t save
          </GhostButton>
        </div>
      </ModalFrame>
    </>
  );
}
