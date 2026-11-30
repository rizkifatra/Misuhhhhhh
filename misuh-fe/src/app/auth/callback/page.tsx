"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { completeOAuthSignIn } from "@/lib/auth";

export default function AuthCallback() {
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.search);
    const providerError = params.get("error_description") ?? params.get("error");
    const code = params.get("code");
    if (providerError) {
      setError(providerError);
      return;
    }

    void completeOAuthSignIn(code ?? "")
      .then(() => window.location.replace("/"))
      .catch((cause: unknown) => {
        console.error("Google sign-in callback failed.", cause);
        setError("We couldn't complete sign-in. Please try again.");
      });
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-base px-4">
      <div className="flex w-full max-w-[360px] flex-col items-center gap-3 text-center">
        <h1 className="font-semibold">{error ? "Sign-in didn’t finish" : "Finishing sign-in…"}</h1>
        {error ? (
          <>
            <p role="alert" className="text-[12px] text-ink-muted">{error}</p>
            <Link href="/" className="rounded-[4px] bg-white px-3 py-2 text-[12px] font-semibold text-inverse">
              Back to MISUH!
            </Link>
          </>
        ) : (
          <div className="skeleton h-2 w-32 rounded-full" aria-hidden="true" />
        )}
      </div>
    </main>
  );
}
