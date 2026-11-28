"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { ME_ID } from "@/lib/mock-data";
import { profileHref } from "@/lib/profile";

// Opens a user's profile. Your own name goes to Yours; guests get the sign-in gate.
export function ProfileLink({
  userId,
  className = "",
  hiddenFromAT = false,
  children,
}: {
  userId: string;
  className?: string;
  /** For a second link to the same profile (the avatar next to the name): skip it for keyboard and screen readers. */
  hiddenFromAT?: boolean;
  children: React.ReactNode;
}) {
  const s = useStore();
  const user = s.usersById[userId];
  const a11y = hiddenFromAT ? { tabIndex: -1, "aria-hidden": true as const } : {};
  if (!user) return <span className={className}>{children}</span>;
  if (!s.user) {
    return (
      <button type="button" onClick={() => s.requireAuth(() => {})} className={className} {...a11y}>
        {children}
      </button>
    );
  }
  return (
    <Link href={userId === ME_ID ? "/yours" : profileHref(user.username)} className={className} {...a11y}>
      {children}
    </Link>
  );
}
