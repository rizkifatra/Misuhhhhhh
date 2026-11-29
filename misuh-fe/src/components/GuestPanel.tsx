"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, Logo } from "./Icon";
import { GhostButton, PrimaryButton } from "./Feedback";
import { useStore } from "@/lib/store";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function GuestPanel({ onDone }: { onDone?: () => void }) {
  const s = useStore();
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const busy = s.authBusy;

  useEffect(() => {
    if (s.gateOpen && !s.pendingEmail) emailRef.current?.focus();
  }, [s.gateOpen, s.pendingEmail]);

  useEffect(() => {
    if (s.pendingEmail && s.pendingEmail !== "google") codeRef.current?.focus();
  }, [s.pendingEmail]);

  // No onboarding step: the pseudonym is assigned once and the user stays on the current page.
  const finishSignIn = () => {
    onDone?.();
    s.signIn();
  };

  if (s.pendingEmail && s.pendingEmail !== "google") {
    return (
      <form
        className="flex w-[220px] max-w-full flex-col gap-10"
        onSubmit={(e) => {
          e.preventDefault();
          if (!/^\d{6}$/.test(s.emailCode)) {
            setError("Enter the 6-digit code from your email.");
            codeRef.current?.focus();
            return;
          }
          finishSignIn();
        }}
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold">Check your email</h2>
          <p className="break-words">
            Enter the 6-digit verification code sent to <span className="font-semibold">{s.pendingEmail}</span>.
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="otp" className="text-ink-muted">
            Code
          </label>
          <input
            ref={codeRef}
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={s.emailCode}
            aria-invalid={!!error}
            aria-describedby="otp-error otp-hint"
            onChange={(e) => {
              s.setEmailCode(e.target.value.replace(/\D/g, ""));
              setError("");
            }}
            className="h-7 rounded-[4px] bg-surface px-3 tracking-[0.3em] text-ink placeholder:tracking-normal placeholder:text-ink-muted"
            placeholder="123456"
          />
          <p id="otp-error" role="alert" className="text-[#ff8a80]">
            {error}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Verify code"}
          </PrimaryButton>
          <GhostButton
            onClick={() => {
              s.cancelEmail();
              s.setEmailCode("");
              setError("");
            }}
          >
            Use another email
          </GhostButton>
        </div>
      </form>
    );
  }

  return (
    <form
      className="flex w-[220px] max-w-full flex-col gap-10"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!EMAIL_RE.test(email.trim())) {
          setError("Enter a valid email, like nama@email.com");
          emailRef.current?.focus();
          return;
        }
        s.startEmail(email.trim());
      }}
    >
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-1.5 font-semibold">
          Welcome to <Logo data-brand-logo="" className="h-[10px] w-auto rotate-2" />
        </h2>
        <p>Let your thoughts out, without worrying what others think.</p>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-ink-muted">
          Email
        </label>
        <input
          ref={emailRef}
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          aria-invalid={!!error}
          aria-describedby="email-error"
          onChange={(e) => {
            setEmail(e.target.value);
            setError("");
          }}
          placeholder="nama@email.com"
          className="h-7 rounded-[4px] bg-surface px-3 text-ink placeholder:text-ink-muted"
        />
        <p id="email-error" role="alert" className="text-[#ff8a80]">
          {error}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <PrimaryButton type="submit" disabled={busy}>
          <Icon name="mail" />
          {busy ? "Sending code…" : "Continue with email"}
        </PrimaryButton>
        <GhostButton
          type="button"
          disabled={busy}
          onClick={() => void s.startGoogleSignIn()}
        >
          <Icon name="google" />
          Continue with Google
        </GhostButton>
      </div>
      <p className="text-[10px] leading-4 text-ink-muted">
        By continuing, you confirm you&apos;re 18 or older, agree to the{" "}
        <Link href="/legal" onClick={() => s.closeGate()} className="underline hover:text-ink">
          Terms
        </Link>{" "}
        and acknowledge the{" "}
        <Link href="/legal?tab=privacy" onClick={() => s.closeGate()} className="underline hover:text-ink">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  );
}
