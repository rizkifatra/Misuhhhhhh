export type PostStatus = "published" | "hidden_by_owner" | "under_review" | "removed";

export type User = { id: string; username: string };

export type Post = {
  id: string;
  authorId: string;
  body: string;
  createdAt: number;
  status: PostStatus;
};

export type InteractionKind = "laugh" | "share" | "save";

export type Interaction = { postId: string; userId: string; kind: InteractionKind; at: number };

export type Draft = { id: string; body: string; updatedAt: number };

export type DevState = "normal" | "loading" | "error" | "offline" | "empty";

export type ToastIcon = "check" | "file" | "link" | "eye" | "trash" | "flag" | "alert";

export type Toast = { id: number; text: string; icon: ToastIcon };
