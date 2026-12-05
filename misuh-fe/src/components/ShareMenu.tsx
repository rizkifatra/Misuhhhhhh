"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

type ShareMenuProps = {
  postId: string;
  url: string;
  text: string;
  trigger: (props: { onClick?: () => void }) => React.ReactNode;
};

export function useIsPhone() {
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setPhone(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return phone;
}

const targets = [
  { id: "copy", label: "Copy link" },
  { id: "whatsapp", label: "Share to WhatsApp" },
  { id: "threads", label: "Share to Threads" },
  { id: "more", label: "More options" },
] as const;

function whatsappUrl(text: string, url: string) {
  return `https://api.whatsapp.com/send/?text=${encodeURIComponent(`${text} ${url}`)}`;
}

export function ShareMenu({ postId, url, text, trigger }: ShareMenuProps) {
  const store = useStore();
  const phone = useIsPhone();
  const [sheetOpen, setSheetOpen] = useState(false);

  const share = async (target: (typeof targets)[number]["id"]) => {
    if (target === "copy") {
      try {
        await navigator.clipboard.writeText(url);
        store.toast("Link copied", "link");
      } catch {
        store.toast("Couldn't copy. Try again", "alert");
        return;
      }
    } else if (target === "whatsapp") {
      return;
    } else if (target === "threads") {
      window.open(`https://www.threads.net/intent/post?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener,noreferrer");
    } else if (navigator.share) {
      try {
        await navigator.share({ url, text });
      } catch {
        return;
      }
    } else {
      return;
    }
    store.share(postId);
  };

  if (!store.user) return <>{trigger({ onClick: () => store.requireAuth(() => {}) })}</>;

  const menuItems = targets.filter((item) => item.id !== "more" || typeof navigator !== "undefined" && !!navigator.share);
  if (phone) {
    return (
      <>
        {trigger({ onClick: () => setSheetOpen(true) })}
        <Dialog.Root open={sheetOpen} onOpenChange={setSheetOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-base/60 backdrop-blur-[12px]" />
            <Dialog.Content className="sheet-in fixed inset-x-0 bottom-0 z-50 rounded-t-[12px] bg-elevated px-2 pb-[max(16px,env(safe-area-inset-bottom))] pt-2">
              <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-line-strong" aria-hidden="true" />
              <Dialog.Title className="px-3 pb-2 text-[14px] font-semibold">Share misuh</Dialog.Title>
              <Dialog.Description className="sr-only">Choose where to share this misuh.</Dialog.Description>
              {menuItems.map((item) =>
                item.id === "whatsapp" ? (
                  <a
                    key={item.id}
                    href={whatsappUrl(text, url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      setSheetOpen(false);
                      store.share(postId);
                    }}
                    className="flex h-12 w-full items-center rounded-[8px] px-3 text-left text-[14px] hover:bg-surface"
                  >
                    {item.label}
                  </a>
                ) : (
                  <button key={item.id} type="button" onClick={() => { setSheetOpen(false); void share(item.id); }} className="flex h-12 w-full items-center rounded-[8px] px-3 text-left text-[14px] hover:bg-surface">
                    {item.label}
                  </button>
                ),
              )}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </>
    );
  }

  return (
    <Menu.Root>
      <Menu.Trigger asChild>{trigger({})}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="start" sideOffset={4} className="z-40 w-[220px] rounded-[4px] bg-elevated p-1 shadow-[0_8px_24px_rgba(0,0,0,0.5)]">
          {menuItems.map((item) =>
            item.id === "whatsapp" ? (
              <Menu.Item key={item.id} asChild>
                <a
                  href={whatsappUrl(text, url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => store.share(postId)}
                  className="flex h-9 w-full items-center rounded-[4px] px-3 text-[12px] outline-none data-[highlighted]:bg-surface"
                >
                  {item.label}
                </a>
              </Menu.Item>
            ) : (
              <Menu.Item key={item.id} onSelect={() => void share(item.id)} className="flex h-9 w-full items-center rounded-[4px] px-3 text-[12px] outline-none data-[highlighted]:bg-surface">
                {item.label}
              </Menu.Item>
            ),
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
