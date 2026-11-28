"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { Icon } from "./Icon";
import { GhostButton, PrimaryButton } from "./Feedback";

export function ModalFrame({
  open,
  onOpenChange,
  title,
  description,
  children,
  hideTitleVisually = false,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  hideTitleVisually?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="backdrop-blur-[12px] bg-base/20 motion-reduce:backdrop-blur-none motion-reduce:bg-base/85 fixed inset-0 z-40" />
        <Dialog.Content
          aria-describedby={description ? undefined : undefined}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[min(439px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 overflow-y-auto rounded-[4px] bg-elevated p-3"
        >
          <div className="flex items-start gap-3">
            <span className="size-5 shrink-0" aria-hidden="true" />
            <div className="flex flex-1 flex-col items-center gap-1 text-center">
              <Dialog.Title className={`font-semibold ${hideTitleVisually ? "sr-only" : ""}`}>{title}</Dialog.Title>
              {description ? <Dialog.Description className="text-ink-muted">{description}</Dialog.Description> : <Dialog.Description className="sr-only">{title}</Dialog.Description>}
            </div>
            <Dialog.Close className="tap -m-1.5 rounded-[4px] hover:bg-surface" aria-label="Close">
              <Icon name="close" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
}) {
  return (
    <ModalFrame open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <div className="flex flex-col items-center gap-3">
        <PrimaryButton
          onClick={() => {
            onConfirm();
            onOpenChange(false);
          }}
        >
          {confirmLabel}
        </PrimaryButton>
        <GhostButton onClick={() => onOpenChange(false)}>{cancelLabel}</GhostButton>
      </div>
    </ModalFrame>
  );
}

const REASONS = [
  ["pii", "Shares someone's personal info"],
  ["harassment", "Harassment or bullying"],
  ["threat", "Threat of violence"],
  ["hate", "Hate against a group"],
  ["minor_sexual", "Sexual content involving a minor"],
  ["spam", "Spam or scam"],
  ["self_harm", "Someone may hurt themselves"],
  ["other", "Something else"],
] as const;

export function ReportDialog({
  open,
  onOpenChange,
  onSend,
  title = "Report this misuh",
  description = "The author won't know who reported it.",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSend: () => void;
  title?: string;
  description?: string;
}) {
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const close = (o: boolean) => {
    if (!o) {
      setReason(null);
      setNote("");
    }
    onOpenChange(o);
  };
  return (
    <ModalFrame open={open} onOpenChange={close} title={title} description={description}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!reason) return;
          onSend();
          close(false);
        }}
      >
        <fieldset className="flex flex-col">
          <legend className="sr-only">Reason</legend>
          {REASONS.map(([value, label]) => (
            <label key={value} htmlFor={`r-${value}`} className="flex min-h-9 items-center gap-3 rounded-[4px] px-3 hover:bg-surface">
              <input
                id={`r-${value}`}
                type="radio"
                name="reason"
                value={value}
                checked={reason === value}
                onChange={() => setReason(value)}
                className="size-4 accent-white"
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <div className="flex flex-col gap-1">
          <label htmlFor="report-note" className="text-ink-muted">
            Anything else we should know? (optional)
          </label>
          <textarea
            id="report-note"
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            className="resize-none rounded-[4px] bg-surface px-3 py-1 text-ink placeholder:text-ink-muted"
          />
        </div>
        <div className="flex justify-center">
          <PrimaryButton type="submit" disabled={!reason}>
            Send report
          </PrimaryButton>
        </div>
      </form>
    </ModalFrame>
  );
}
