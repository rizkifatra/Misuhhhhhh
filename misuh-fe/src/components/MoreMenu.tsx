"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { useState } from "react";
import { Icon } from "./Icon";
import { useIsPhone } from "./ShareMenu";

export type MoreItem = { label: string; icon: string; onSelect: () => void; muted?: boolean };

const ITEM = "flex h-9 w-full items-center gap-3 px-3 text-[12px] outline-none data-[highlighted]:bg-surface rounded-[4px]";

export function MoreMenu({ label, groups, triggerClassName }: { label: string; groups: MoreItem[][]; triggerClassName: string }) {
  const phone = useIsPhone();
  const [open, setOpen] = useState(false);
  const items = groups.flat();

  if (phone) {
    return (
      <>
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={label} className={`${triggerClassName} ${open ? "bg-surface" : ""}`}>
          <Icon name="dots" />
        </button>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fade-in fixed inset-0 z-40 bg-base/60 backdrop-blur-[12px] motion-reduce:bg-base/85 motion-reduce:backdrop-blur-none" />
            <Dialog.Content
              aria-describedby={undefined}
              className="sheet-in fixed inset-x-0 bottom-0 z-50 flex flex-col gap-2 rounded-t-[16px] bg-elevated px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-2"
            >
              <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-line-strong" aria-hidden="true" />
              <Dialog.Title className="sr-only">{label}</Dialog.Title>
              <ul className="flex flex-col gap-2">
                {items.map((item) => (
                  <li key={item.label} className="overflow-hidden rounded-[12px] bg-line">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        requestAnimationFrame(item.onSelect);
                      }}
                      className={`flex h-14 w-full items-center gap-3 px-4 text-left text-[14px] font-semibold active:bg-line-strong ${item.muted ? "text-ink-muted" : "text-ink"}`}
                    >
                      <span className="flex-1">{item.label}</span>
                      <Icon name={item.icon} />
                    </button>
                  </li>
                ))}
              </ul>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </>
    );
  }

  return (
    <Menu.Root>
      <Menu.Trigger className={`${triggerClassName} data-[state=open]:bg-surface`} aria-label={label}>
        <Icon name="dots" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} className="z-40 w-[220px] rounded-[4px] bg-elevated p-0 shadow-[0_8px_24px_rgba(0,0,0,0.5)]">
          {items.map((item) => (
            <Menu.Item key={item.label} className={`${ITEM} ${item.muted ? "text-ink-muted" : ""}`} onSelect={item.onSelect}>
              <span className="flex-1">{item.label}</span>
              <Icon name={item.icon} />
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
