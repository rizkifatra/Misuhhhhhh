"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { DevState, Draft, Interaction, InteractionKind, Post, Toast, ToastIcon, User } from "./types";
import { ME_ID, SEED_INTERACTIONS, SEED_MY_POSTS, SEED_POSTS, SEED_RECENT, USERS, generateUsername } from "./mock-data";

export const MAX_LEN = 500;

export type PostError = "too_long" | "empty" | "pii" | "network";

const PII_PATTERNS = [
  /(\+62|62|0)8[1-9][0-9]{6,11}/, // Indonesian mobile number
  /\b\d{16}\b/, // NIK
  /[^\s@]+@[^\s@]+\.[a-z]{2,}/i, // email address
];

export function validatePost(body: string): PostError | null {
  const t = body.trim();
  if (!t) return "empty";
  if (body.length > MAX_LEN) return "too_long";
  if (PII_PATTERNS.some((p) => p.test(body.replace(/[\s-]/g, "")) || p.test(body))) return "pii";
  return null;
}

type Store = {
  user: User | null;
  pendingEmail: string | null;
  usersById: Record<string, User>;
  posts: Post[];
  interactions: Interaction[];
  drafts: Draft[];
  notInterested: Set<string>;
  recent: string[];
  toasts: Toast[];
  devState: DevState;
  failNextPost: boolean;
  gateOpen: boolean;
  composer: { open: boolean; draftId: string | null; text: string };

  startEmail: (email: string) => void;
  cancelEmail: () => void;
  signIn: (username: string) => void;
  signOut: () => void;
  shuffleName: () => string;

  requireAuth: (fn: () => void) => void;
  closeGate: () => void;

  has: (postId: string, kind: InteractionKind) => boolean;
  count: (postId: string, kind: InteractionKind) => number;
  toggle: (postId: string, kind: "laugh" | "save") => void;
  share: (postId: string) => void;
  markNotInterested: (postId: string) => void;
  setHidden: (postId: string, hidden: boolean) => void;
  deletePost: (postId: string) => void;
  report: (postId: string) => void;

  openComposer: (draft?: Draft) => void;
  setComposerText: (text: string) => void;
  closeComposer: () => void;
  createPost: () => PostError | null;
  saveDraft: () => void;
  deleteDraft: (id: string) => void;

  addRecent: (q: string) => void;
  clearRecent: () => void;

  toast: (text: string, icon?: ToastIcon) => void;
  setDevState: (s: DevState) => void;
  setFailNextPost: (v: boolean) => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([...SEED_MY_POSTS, ...SEED_POSTS]);
  const [interactions, setInteractions] = useState<Interaction[]>(SEED_INTERACTIONS);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [notInterested, setNotInterested] = useState<Set<string>>(new Set());
  const [recent, setRecent] = useState<string[]>(SEED_RECENT);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [devState, setDevState] = useState<DevState>("normal");
  const [failNextPost, setFailNextPost] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const [composer, setComposer] = useState({ open: false, draftId: null as string | null, text: "" });
  const toastId = useRef(0);

  const usersById = useMemo(() => {
    const map: Record<string, User> = {};
    for (const u of USERS) map[u.id] = u;
    if (user) map[ME_ID] = user;
    else map[ME_ID] = { id: ME_ID, username: "pengguna misuh" };
    return map;
  }, [user]);

  const toast = useCallback((text: string, icon: ToastIcon = "check") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-1), { id, text, icon }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  const requireAuth = useCallback(
    (fn: () => void) => {
      if (user) fn();
      else setGateOpen(true);
    },
    [user],
  );

  const has = useCallback(
    (postId: string, kind: InteractionKind) => !!user && interactions.some((i) => i.postId === postId && i.kind === kind && i.userId === ME_ID),
    [interactions, user],
  );
  const count = useCallback((postId: string, kind: InteractionKind) => interactions.filter((i) => i.postId === postId && i.kind === kind).length, [interactions]);

  const store: Store = {
    user,
    pendingEmail,
    usersById,
    posts,
    interactions,
    drafts,
    notInterested,
    recent,
    toasts,
    devState,
    failNextPost,
    gateOpen,
    composer,

    startEmail: (email) => setPendingEmail(email),
    cancelEmail: () => setPendingEmail(null),
    signIn: (username) => {
      setUser({ id: ME_ID, username });
      setPendingEmail(null);
      setGateOpen(false);
    },
    signOut: () => {
      setUser(null);
      setComposer({ open: false, draftId: null, text: "" });
    },
    shuffleName: () => generateUsername(),

    requireAuth,
    closeGate: () => setGateOpen(false),

    has,
    count,
    toggle: (postId, kind) =>
      requireAuth(() =>
        setInteractions((list) =>
          list.some((i) => i.postId === postId && i.kind === kind && i.userId === ME_ID)
            ? list.filter((i) => !(i.postId === postId && i.kind === kind && i.userId === ME_ID))
            : [...list, { postId, kind, userId: ME_ID, at: Date.now() }],
        ),
      ),
    share: (postId) =>
      setInteractions((list) =>
        list.some((i) => i.postId === postId && i.kind === "share" && i.userId === ME_ID) ? list : [...list, { postId, kind: "share", userId: ME_ID, at: Date.now() }],
      ),
    markNotInterested: (postId) =>
      requireAuth(() => {
        setNotInterested((s) => new Set(s).add(postId));
        toast("Post has been hidden", "eye");
      }),
    setHidden: (postId, hidden) => {
      setPosts((ps) => ps.map((p) => (p.id === postId ? { ...p, status: hidden ? "hidden_by_owner" : "published" } : p)));
      toast(hidden ? "Post has been hidden" : "Post is visible again", hidden ? "eye" : "check");
    },
    deletePost: (postId) => {
      setPosts((ps) => ps.filter((p) => p.id !== postId));
      setInteractions((list) => list.filter((i) => i.postId !== postId));
      toast("Post has been deleted", "trash");
    },
    report: () => toast("Report sent. We'll review it", "flag"),

    openComposer: (draft) => requireAuth(() => setComposer({ open: true, draftId: draft?.id ?? null, text: draft?.body ?? "" })),
    setComposerText: (text) => setComposer((c) => ({ ...c, text })),
    closeComposer: () => setComposer({ open: false, draftId: null, text: "" }),
    createPost: () => {
      const err = validatePost(composer.text);
      if (err) return err;
      if (failNextPost) {
        setFailNextPost(false);
        return "network";
      }
      const p: Post = { id: `n${Date.now()}`, authorId: ME_ID, body: composer.text.trim(), createdAt: Date.now(), status: "published" };
      setPosts((ps) => [p, ...ps]);
      if (composer.draftId) setDrafts((ds) => ds.filter((d) => d.id !== composer.draftId));
      setComposer({ open: false, draftId: null, text: "" });
      toast("Misuh created", "check");
      return null;
    },
    saveDraft: () => {
      const text = composer.text;
      setDrafts((ds) => {
        if (composer.draftId) return ds.map((d) => (d.id === composer.draftId ? { ...d, body: text, updatedAt: Date.now() } : d));
        return [{ id: `d${Date.now()}`, body: text, updatedAt: Date.now() }, ...ds];
      });
      setComposer({ open: false, draftId: null, text: "" });
      toast("Misuh drafted", "file");
    },
    deleteDraft: (id) => {
      setDrafts((ds) => ds.filter((d) => d.id !== id));
      toast("Draft has been deleted", "trash");
    },

    addRecent: (q) => setRecent((r) => [q, ...r.filter((x) => x !== q)].slice(0, 10)),
    clearRecent: () => setRecent([]),

    toast,
    setDevState,
    setFailNextPost,
  };

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

/** Posts visible to the public feed for the current viewer. */
export function useFeed() {
  const { posts, notInterested } = useStore();
  return posts.filter((p) => p.status === "published" && !notInterested.has(p.id)).sort((a, b) => b.createdAt - a.createdAt);
}
