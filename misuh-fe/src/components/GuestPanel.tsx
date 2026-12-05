"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, Logo } from "./Icon";
import { GhostButton, PrimaryButton } from "./Feedback";
import { useStore } from "@/lib/store";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EMAIL_CODE_COOLDOWN_MS = 60_000;

export function GuestPanel({ onDone }: { onDone?: () => void }) {
  const s = useStore();
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [resendCooldown, setResendCooldown] = useState<{ email: string; until: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  const busy = s.authBusy;

  useEffect(() => {
    if (!resendCooldown) return;
    const timer = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);
      setResendCooldown((current) => current && current.until <= currentTime ? null : current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const activeEmail = (s.pendingEmail ?? email).trim().toLowerCase();
  const cooldownSeconds = resendCooldown?.email === activeEmail
    ? Math.max(0, Math.ceil((resendCooldown.until - now) / 1000))
    : 0;

  const requestEmailCode = async (targetEmail: string) => {
    const normalizedEmail = targetEmail.trim().toLowerCase();
    const result = await s.startEmail(normalizedEmail);
    if (result === "sent") {
      setError("");
      setNow(Date.now());
      setResendCooldown({ email: normalizedEmail, until: Date.now() + EMAIL_CODE_COOLDOWN_MS });
    } else if (result === "rate_limited") {
      setError("Too many codes have been requested for this email. Please wait before trying again.");
      setNow(Date.now());
      setResendCooldown({ email: normalizedEmail, until: Date.now() + EMAIL_CODE_COOLDOWN_MS });
    } else {
      setError("Could not send a sign-in code. Check your connection and try again.");
    }
  };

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
        className="flex w-[220px] max-w-full flex-col gap-10 max-md:w-full max-md:gap-6"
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
            Open the sign-in link in your email, or enter its 6-digit code, sent to{" "}
            <span className="font-semibold">{s.pendingEmail}</span>.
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
            className="h-7 rounded-[4px] bg-surface px-3 tracking-[0.3em] text-ink placeholder:tracking-normal placeholder:text-ink-muted max-md:h-11 max-md:text-[16px]"
            placeholder="123456"
          />
          <p id="otp-error" role="alert" className="text-[#ff8a80]">
            {error}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <PrimaryButton type="submit" disabled={busy} className="max-md:!w-full">
            {busy ? "Signing in…" : "Verify code"}
          </PrimaryButton>
          <GhostButton
            type="button"
            disabled={busy || cooldownSeconds > 0}
            className="max-md:!w-full"
            onClick={() => {
              if (s.pendingEmail) void requestEmailCode(s.pendingEmail);
            }}
          >
            {cooldownSeconds > 0 ? `Resend email in ${cooldownSeconds}s` : "Resend sign-in email"}
          </GhostButton>
          <GhostButton
            type="button"
            className="max-md:!w-full"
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
      className="flex w-[220px] max-w-full flex-col gap-10 max-md:w-full max-md:gap-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!EMAIL_RE.test(email.trim())) {
          setError("Enter a valid email, like nama@email.com");
          emailRef.current?.focus();
          return;
        }
        void requestEmailCode(email);
      }}
    >
      <div className="flex flex-col gap-1 max-md:text-center">
        <h2 className="flex items-center gap-1.5 font-semibold max-md:justify-center">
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
          className="h-7 rounded-[4px] bg-surface px-3 text-ink placeholder:text-ink-muted max-md:h-11 max-md:text-[16px]"
        />
        <p id="email-error" role="alert" className="text-[#ff8a80]">
          {error}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <PrimaryButton type="submit" disabled={busy || cooldownSeconds > 0} className="max-md:!w-full">
          <Icon name="mail" />
          {busy ? "Sending code…" : cooldownSeconds > 0 ? `Try again in ${cooldownSeconds}s` : "Continue with email"}
        </PrimaryButton>
        <GhostButton
          type="button"
          disabled={busy}
          className="max-md:!w-full"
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
