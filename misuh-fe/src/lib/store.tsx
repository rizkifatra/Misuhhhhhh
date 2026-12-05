"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { DevState, Draft, Interaction, InteractionKind, Post, Toast, ToastIcon, User } from "./types";
import { apiFetch } from "./api";
import { sendEmailCode, signInWithGoogle, signOut as signOutAuth, subscribeToAuthChanges, verifyEmailCode } from "./auth";

export const MAX_LEN = 500;

export type PostError = "too_long" | "empty" | "network";
export type EmailCodeResult = "sent" | "rate_limited" | "failed";

export function validatePost(body: string): PostError | null {
  const t = body.trim();
  if (!t) return "empty";
  if ([...body].length > MAX_LEN) return "too_long";
  return null;
}

type Store = {
  user: User | null;
  authLoading: boolean;
  pendingEmail: string | null;
  authBusy: boolean;
  emailCode: string;
  setEmailCode: (code: string) => void;
  startGoogleSignIn: () => Promise<void>;
  usersById: Record<string, User>;
  posts: Post[];
  myPosts: Post[];
  myInteractions: Record<InteractionKind, Post[]>;
  interactions: Interaction[];
  drafts: Draft[];
  notInterested: Set<string>;
  /** Users the viewer marked Not interested: their posts leave Home and Search. */
  mutedUsers: Set<string>;
  recent: string[];
  toasts: Toast[];
  devState: DevState;
  failNextPost: boolean;
  gateOpen: boolean;
  composer: { open: boolean; draftId: string | null; text: string };

  startEmail: (email: string) => Promise<EmailCodeResult>;
  cancelEmail: () => void;
  signIn: () => void;
  /** Post sign-in logo animation (Figma prototype 137:4327). `from` is where the "Welcome to" logo was. */
  intro: { from: { x: number; y: number; w: number; h: number } | null } | null;
  /** Called by the intro once the screen is covered: the session actually starts here. */
  commitSignIn: () => Promise<void>;
  endIntro: () => void;
  /** showGate: blur the feed behind the sign-in panel (desktop, as in Figma "After Click - Log out"). */
  signOut: (opts?: { showGate?: boolean }) => void;
  refreshing: boolean;
  refreshHome: () => void;

  requireAuth: (fn: () => void) => void;
  closeGate: () => void;

  has: (postId: string, kind: InteractionKind) => boolean;
  count: (postId: string, kind: InteractionKind) => number;
  toggle: (postId: string, kind: "laugh" | "save") => void;
  share: (postId: string) => void;
  markNotInterested: (postId: string) => void;
  undoNotInterested: (postId: string) => void;
  setHidden: (postId: string, hidden: boolean) => void;
  deletePost: (postId: string) => void;
  report: (postId: string) => void;
  muteUser: (userId: string) => void;
  unmuteUser: (userId: string) => void;
  reportUser: (userId: string) => void;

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
  const [authLoading, setAuthLoading] = useState(true);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [emailCode, setEmailCode] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [myInteractions, setMyInteractions] = useState<Record<InteractionKind, Post[]>>({ laugh: [], share: [], save: [] });
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [notInterested, setNotInterested] = useState<Set<string>>(new Set());
  const [mutedUsers, setMutedUsers] = useState<Set<string>>(new Set());
  const [recent, setRecent] = useState<string[]>([]);
  const [recentOwnerId, setRecentOwnerId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [devState, setDevState] = useState<DevState>("normal");
  const [failNextPost, setFailNextPost] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const [composer, setComposer] = useState({ open: false, draftId: null as string | null, text: "" });
  const [refreshing, setRefreshing] = useState(false);
  const [intro, setIntro] = useState<Store["intro"]>(null);
  const toastId = useRef(0);
  const authInitialized = useRef(false);
  const authSyncSequence = useRef(0);
  const authUserId = useRef<string | null>(null);
  const interactionsRequest = useRef(0);
  const emailSendInFlight = useRef(false);

  const toast = useCallback((text: string, icon: ToastIcon = "check") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-1), { id, text, icon }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  const loadPosts = useCallback(async () => {
    setDevState("loading");
    try {
      const data = await apiFetch<Post[]>("/api/posts");
      const list = data.map((post) => ({ ...post, createdAt: Number(post.createdAt) }));
      setPosts(list);
      setDevState(list.length ? "normal" : "empty");
    } catch {
      setDevState("offline");
    }
  }, []);

  const loadMyPosts = useCallback(async () => {
    if (!user) {
      setMyPosts([]);
      return;
    }
    try {
      const data = await apiFetch<Post[]>("/api/my/posts");
      setMyPosts(data.map((post) => ({ ...post, createdAt: Number(post.createdAt) })));
    } catch {
      setMyPosts([]);
    }
  }, [user]);

  const loadMyInteractions = useCallback(async (userId: string | null) => {
    const requestId = ++interactionsRequest.current;
    if (!userId) {
      setMyInteractions({ laugh: [], share: [], save: [] });
      return;
    }

    try {
      const [laughed, shared, saved] = await Promise.all([
        apiFetch<Post[]>("/api/my/laughed"),
        apiFetch<Post[]>("/api/my/shared"),
        apiFetch<Post[]>("/api/my/saved"),
      ]);
      const normalize = (items: Post[] | null) => {
        if (items == null) return [];
        if (!Array.isArray(items)) throw new Error("Personal interaction endpoint returned invalid data.");
        return items.map((post) => ({ ...post, createdAt: Number(post.createdAt) }));
      };
      if (requestId === interactionsRequest.current) {
        setMyInteractions({
          laugh: normalize(laughed),
          share: normalize(shared),
          save: normalize(saved),
        });
      }
    } catch (error) {
      if (requestId === interactionsRequest.current) {
        setMyInteractions({ laugh: [], share: [], save: [] });
        console.error("Could not load persisted user interactions.", error);
        toast("Couldn't load your saved activity. Please refresh and try again.", "alert");
      }
    }
  }, [toast]);

  const syncUser = useCallback(async (sessionUserId: string | null) => {
    const sequence = ++authSyncSequence.current;
    if (!authInitialized.current) setAuthLoading(true);
    if (authUserId.current !== sessionUserId) {
      authUserId.current = sessionUserId;
      setUser(null);
    }

    if (!sessionUserId) {
      authInitialized.current = true;
      setAuthLoading(false);
      return;
    }

    try {
      const profile = await apiFetch<User>("/api/users/me");
      if (profile.id !== sessionUserId || !profile.username) {
        throw new Error("The API returned a profile that doesn't match the authenticated user.");
      }
      if (sequence === authSyncSequence.current) setUser(profile);
    } catch (error) {
      if (sequence === authSyncSequence.current) {
        setUser(null);
        console.error("Could not load the authenticated user's database profile.", error);
        toast("Couldn't load your account profile. Please refresh and try again.", "alert");
      }
    } finally {
      if (sequence === authSyncSequence.current) {
        authInitialized.current = true;
        setAuthLoading(false);
      }
    }
  }, [toast]);

  useEffect(() => {
    void loadPosts();
    let unsubscribe = () => {};
    try {
      unsubscribe = subscribeToAuthChanges((sessionUserId) => {
        queueMicrotask(() => void syncUser(sessionUserId));
      });
    } catch (error) {
      authInitialized.current = true;
      setAuthLoading(false);
      console.error("Could not initialize Supabase authentication.", error);
      toast("Authentication isn't configured. Check the Supabase settings.", "alert");
    }
    return () => {
      unsubscribe();
      authSyncSequence.current += 1;
    };
  }, [loadPosts, syncUser, toast]);

  useEffect(() => {
    void loadMyPosts();
  }, [loadMyPosts]);

  useEffect(() => {
    void loadMyInteractions(user?.id ?? null);
  }, [loadMyInteractions, user?.id]);

  const currentUserId = user?.id;
  useEffect(() => {
    if (!currentUserId) {
      setRecent([]);
      setRecentOwnerId(null);
      return;
    }

    const key = `misuh-recent-searches:${currentUserId}`;
    let restored: string[] = [];
    try {
      const stored = window.localStorage.getItem(key);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (!Array.isArray(parsed) || !parsed.every((item): item is string => typeof item === "string")) {
          throw new Error("Stored recent searches are invalid.");
        }
        restored = parsed.slice(0, 10);
      }
    } catch (error) {
      console.error("Could not restore recent searches.", error);
    }
    setRecent(restored);
    setRecentOwnerId(currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId || recentOwnerId !== currentUserId) return;
    try {
      window.localStorage.setItem(`misuh-recent-searches:${currentUserId}`, JSON.stringify(recent));
    } catch (error) {
      console.error("Could not save recent searches.", error);
    }
  }, [currentUserId, recent, recentOwnerId]);

  const usersById = useMemo(() => {
    const map: Record<string, User> = {};
    for (const post of posts) if (post.author) map[post.authorId] = post.author;
    if (user) map[user.id] = user;
    return map;
  }, [posts, user]);

  const commitSignIn = async () => {
    if (authBusy || !pendingEmail || pendingEmail === "google") return;
    setAuthBusy(true);
    try {
      const signedIn = await verifyEmailCode(pendingEmail, emailCode);
      if (!signedIn) throw new Error("Email verification returned no user.");
      setPendingEmail(null);
      setGateOpen(false);
      setAuthLoading(true);
    } catch {
      setIntro(null);
      toast("That code may be invalid or expired. Check it or request a new one.", "alert");
    } finally {
      setAuthBusy(false);
    }
  };

  const requireAuth = useCallback(
    (fn: () => void) => {
      if (user) fn();
      else setGateOpen(true);
    },
    [user],
  );

  const has = useCallback(
    (postId: string, kind: InteractionKind) =>
      !!user &&
      (interactions.some((i) => i.postId === postId && i.kind === kind && i.userId === user.id) ||
        myInteractions[kind].some((post) => post.id === postId)),
    [interactions, myInteractions, user],
  );
  const count = useCallback((postId: string, kind: InteractionKind) => {
    const post = posts.find((item) => item.id === postId);
    const total = kind === "laugh" ? post?.laughs : kind === "share" ? post?.shares : post?.saves;
    return total ?? interactions.filter((i) => i.postId === postId && i.kind === kind).length;
  }, [interactions, posts]);

  const store: Store = {
    user,
    authLoading,
    pendingEmail,
    authBusy,
    emailCode,
    setEmailCode,
    usersById,
    posts,
    myPosts,
    myInteractions,
    interactions,
    drafts,
    notInterested,
    mutedUsers,
    recent,
    toasts,
    devState,
    failNextPost,
    gateOpen,
    composer,

    startEmail: async (email) => {
      if (emailSendInFlight.current) return "failed";
      emailSendInFlight.current = true;
      setEmailCode("");
      setAuthBusy(true);
      const normalizedEmail = email.trim().toLowerCase();
      try {
        await sendEmailCode(normalizedEmail);
        setPendingEmail(normalizedEmail);
        return "sent";
      } catch (error) {
        if (error instanceof Error && /rate.?limit|too many requests/i.test(error.message)) {
          return "rate_limited";
        }
        return "failed";
      } finally {
        emailSendInFlight.current = false;
        setAuthBusy(false);
      }
    },
    cancelEmail: () => {
      setPendingEmail(null);
      setEmailCode("");
    },
    startGoogleSignIn: async () => {
      setAuthBusy(true);
      try {
        await signInWithGoogle();
      } catch (error) {
        console.error("Could not start Google sign-in.", error);
        toast("Could not start Google sign-in. Check Supabase provider settings.", "alert");
        setAuthBusy(false);
      }
    },
    signIn: () => {
      if (intro) return;
      // Play the logo animation from the visible "Welcome to MISUH!" logo; the intro commits the sign-in
      // once the guest screen is covered. Reduced motion signs in straight away.
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const el = Array.from(document.querySelectorAll<HTMLElement>("[data-brand-logo]")).find((e) => e.getBoundingClientRect().width > 0);
        const r = el?.getBoundingClientRect();
        setIntro({ from: r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null });
        return;
      }
      commitSignIn();
    },
    commitSignIn,
    signOut: (opts) => {
      setAuthLoading(true);
      void signOutAuth()
        .then(() => {
          authUserId.current = null;
          setUser(null);
          setComposer({ open: false, draftId: null, text: "" });
          setGateOpen(!!opts?.showGate);
          setAuthLoading(false);
          toast("You’re now logged out", "logout");
        })
        .catch((error) => {
          setAuthLoading(false);
          console.error("Could not sign out.", error);
          toast("Could not log out. Please try again.", "alert");
        });
    },
    intro,
    endIntro: () => setIntro(null),
    refreshing,
    // Refresh in-memory feed data without reloading the page.
    refreshHome: () => {
      setRefreshing(true);
      void loadPosts().finally(() => setRefreshing(false));
    },

    requireAuth,
    closeGate: () => setGateOpen(false),

    has,
    count,
    toggle: (postId, kind) =>
      requireAuth(() => {
        void apiFetch<{ laughCount: number; saveCount: number; active: boolean }>(`/api/posts/${postId}/interact`, {
          method: "POST",
          body: JSON.stringify({ kind }),
        }).then((result) => {
          setInteractions((list) => {
            const without = list.filter((i) => !(i.postId === postId && i.kind === kind && i.userId === user?.id));
            return result.active && user ? [...without, { postId, kind, userId: user.id, at: Date.now() }] : without;
          });
          setPosts((list) => list.map((p) => p.id !== postId ? p : {
            ...p,
            laughs: kind === "laugh" ? result.laughCount : p.laughs,
            saves: kind === "save" ? result.saveCount : p.saves,
          }));
          void loadMyInteractions(user?.id ?? null);
        }).catch(() => toast("Couldn't update reaction", "alert"));
      }),
    share: (postId) => {
      void apiFetch<{ shares: number }>(`/api/posts/${postId}/share`, { method: "POST" })
        .then(({ shares }) => {
          setPosts((list) => list.map((p) => p.id === postId ? { ...p, shares } : p));
          if (user) setInteractions((list) => [...list, { postId, kind: "share", userId: user.id, at: Date.now() }]);
          void loadMyInteractions(user?.id ?? null);
        })
        .catch(() => toast("Couldn't record share", "alert"));
    },
    markNotInterested: (postId) =>
      requireAuth(() => {
        setNotInterested((s) => new Set(s).add(postId));
        toast("Post has been hidden", "eye");
      }),
    undoNotInterested: (postId) => {
      setNotInterested((s) => {
        const next = new Set(s);
        next.delete(postId);
        return next;
      });
      toast("Post is visible again", "check");
    },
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
    muteUser: (userId) =>
      requireAuth(() => {
        setMutedUsers((s) => new Set(s).add(userId));
        toast("Posts from this user are hidden", "eye");
      }),
    unmuteUser: (userId) => {
      setMutedUsers((s) => {
        const next = new Set(s);
        next.delete(userId);
        return next;
      });
      toast("Posts from this user are visible again", "check");
    },
    reportUser: () => toast("Report sent. We'll review it", "flag"),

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
      void apiFetch<Post>("/api/posts", { method: "POST", body: JSON.stringify({ body: composer.text.trim() }) })
        .then((p) => {
          const post = { ...p, createdAt: Number(p.createdAt) };
          setPosts((ps) => [post, ...ps]);
          setMyPosts((ps) => [post, ...ps]);
          if (composer.draftId) setDrafts((ds) => ds.filter((d) => d.id !== composer.draftId));
          setComposer({ open: false, draftId: null, text: "" });
          toast("Misuh created", "check");
        })
        .catch(() => toast("Couldn't create misuh", "alert"));
      return null;
    },
    saveDraft: () => {
      const text = composer.text;
      void apiFetch<Draft>("/api/drafts", { method: "POST", body: JSON.stringify({ id: composer.draftId ?? "", body: text }) })
        .then((draft) => {
          setDrafts((ds) => [draft, ...ds.filter((item) => item.id !== draft.id)]);
          setComposer({ open: false, draftId: null, text: "" });
          toast("Misuh drafted", "file");
        })
        .catch(() => toast("Couldn't save draft", "alert"));
    },
    deleteDraft: (id) => {
      void apiFetch(`/api/drafts/${id}`, { method: "DELETE" })
        .then(() => {
          setDrafts((ds) => ds.filter((d) => d.id !== id));
          toast("Draft has been deleted", "trash");
        })
        .catch(() => toast("Couldn't delete draft", "alert"));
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
  const { posts, notInterested, mutedUsers } = useStore();
  return posts.filter((p) => p.status === "published" && !notInterested.has(p.id) && !mutedUsers.has(p.authorId)).sort((a, b) => b.createdAt - a.createdAt);
}
