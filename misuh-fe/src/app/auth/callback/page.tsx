"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { completeAuthCodeExchange, completeEmailLinkSignIn } from "@/lib/auth";

export default function AuthCallback() {
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.search);
    const errorCode = params.get("error_code");
    const providerError = params.get("error_description") ?? params.get("error");
    const code = params.get("code");
    if (providerError) {
      setError(errorCode === "otp_expired"
        ? "This sign-in link has expired or was already used. Return to MISUH and request a new email."
        : providerError);
      return;
    }

    const tokenHash = params.get("token_hash");
    const type = params.get("type");
    const completion = tokenHash && (type === "signup" || type === "magiclink" || type === "email")
      ? completeEmailLinkSignIn(tokenHash, type)
      : code
        ? completeAuthCodeExchange(code)
        : Promise.reject(new Error("Authentication callback did not include a valid sign-in token."));

    void completion
      .then(() => window.location.replace("/"))
      .catch(() => {
        setError("We couldn't complete sign-in. The link may have expired or was opened in a different browser. Request a new email and open it in this browser.");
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
