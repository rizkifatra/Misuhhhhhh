"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { DetailPanel } from "@/components/DetailPanel";

export default function SinglePost() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  return (
    <>
      <h1 className="sr-only">Misuh</h1>
      <button type="button" onClick={() => router.back()} className="mb-2 flex h-11 items-center md:h-9 rounded-[4px] px-2 text-ink-muted hover:bg-surface hover:text-ink">
        Back
      </button>
      <DetailPanel postId={id} />
    </>
  );
}
