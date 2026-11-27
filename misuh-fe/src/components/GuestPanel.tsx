"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, Logo } from "./Icon";
import { GhostButton, PrimaryButton } from "./Feedback";
import { useStore } from "@/lib/store";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function GuestPanel({ onDone }: { onDone?: () => void }) {
  const s = useStore();
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!s.pendingEmail) emailRef.current?.focus();
  }, [s.pendingEmail]);

  useEffect(() => {
    if (s.pendingEmail && s.pendingEmail !== "google") codeRef.current?.focus();
  }, [s.pendingEmail]);

  const goWelcome = () => {
    onDone?.();
    s.closeGate();
    router.push("/welcome");
  };

  if (s.pendingEmail && s.pendingEmail !== "google") {
    return (
      <form
        className="flex w-[220px] max-w-full flex-col gap-10"
        onSubmit={(e) => {
          e.preventDefault();
          if (!/^\d{6}$/.test(code)) {
            setError("Enter the 6-digit code from your email.");
            codeRef.current?.focus();
            return;
          }
          setBusy(true);
          setTimeout(() => {
            setBusy(false);
            goWelcome();
          }, 500);
        }}
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold">Check your email</h2>
          <p className="break-words">
            We sent a 6-digit code to <span className="font-semibold">{s.pendingEmail}</span>.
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
            value={code}
            aria-invalid={!!error}
            aria-describedby="otp-error otp-hint"
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, ""));
              setError("");
            }}
            className="h-7 rounded-[4px] bg-surface px-3 tracking-[0.3em] text-ink placeholder:tracking-normal placeholder:text-ink-muted"
            placeholder="123456"
          />
          <p id="otp-error" role="alert" className="text-[#ff8a80]">
            {error}
          </p>
          <p id="otp-hint" className="text-ink-muted">
            Prototype: any 6 digits work.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? "Checking…" : "Verify code"}
          </PrimaryButton>
          <GhostButton
            onClick={() => {
              s.cancelEmail();
              setCode("");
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
        setBusy(true);
        setTimeout(() => {
          setBusy(false);
          s.startEmail(email.trim());
        }, 500);
      }}
    >
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-1.5 font-semibold">
          Welcome to <Logo className="h-[10px] w-auto" />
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
          onClick={() => {
            s.signIn(s.shuffleName());
            router.push("/");
          }}
        >
          <Icon name="google" />
          Continue with Google
        </GhostButton>
      </div>
      <p className="text-[10px] leading-4 text-ink-muted">
        By continuing, you agree to the{" "}
        <Link href="/legal#terms" className="underline hover:text-ink">
          Terms
        </Link>{" "}
        and acknowledge the{" "}
        <Link href="/legal#privacy" className="underline hover:text-ink">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  );
}
