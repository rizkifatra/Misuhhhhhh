import type { Interaction, Post, User } from "./types";

// Demo data for the local prototype. Not real users or real posts.
const ADJ = ["oranye", "ngantuk", "galau", "santai", "lapar", "kalem", "receh", "bingung", "sabar", "nekat", "mager", "baper"];
const NOUN = ["kucing", "bebek", "cilok", "kopi", "ojol", "seblak", "kancil", "tahu", "panda", "martabak", "komodo", "cendol"];

export function generateUsername(seed = Math.random()): string {
  const a = ADJ[Math.floor(seed * 997) % ADJ.length];
  const n = NOUN[Math.floor(seed * 7919) % NOUN.length];
  const d = String(Math.floor(seed * 900) + 100);
  return `${n} ${a} ${d}`;
}

export const ME_ID = "00000000-0000-0000-0000-000000000001";

export const USERS: User[] = [
  { id: "u1", username: "kucing oranye 482" },
  { id: "u2", username: "bebek ngantuk 117" },
  { id: "u3", username: "cilok galau 903" },
  { id: "u4", username: "kopi santai 256" },
  { id: "u5", username: "ojol lapar 731" },
  { id: "u6", username: "seblak kalem 640" },
  { id: "u7", username: "kancil receh 388" },
  { id: "u8", username: "tahu bingung 519" },
];

const MIN = 60_000;
const H = 60 * MIN;
// Rounded to the minute so server and client compute the same seed timestamps.
const now = Math.floor(Date.now() / MIN) * MIN;

const BODIES: [string, number][] = [
  ["Meeting jam 8 pagi buat bahas hal yang bisa dikirim lewat chat. Tiga orang ngomong, sisanya pura-pura sinyal jelek.", 12 * MIN],
  ["Bayar kos tanggal 1, gajian tanggal 25. Tanggal 26 sampai 31 itu genre horor.", 47 * MIN],
  ["Udah pesan kopi less sugar, yang datang manisnya kayak janji mantan.", 1 * H],
  ["Kenapa sih grup keluarga selalu kirim info yang bikin panik jam 5 subuh.", 2 * H],
  ["Hari ini produktif banget: buka laptop, tutup laptop, buka lagi, rebahan.", 3 * H],
  ["Antrean ATM panjang, yang di depan cek saldo lima kali. Aku sabar, aku kuat.", 5 * H],
  ["Mau resign tiap Senin, tiap Jumat lupa.", 8 * H],
  ["Tetangga renovasi rumah dari jam 7 pagi. Rumahnya udah bagus, mentalku yang perlu direnovasi.", 11 * H],
  ["Ditanya kapan nikah sama orang yang belum bayar utang ke aku.", 20 * H],
  ["Motor mogok pas hujan, abang bengkel bilang \"wah ini parah\" sambil senyum.", 26 * H],
];

export const SEED_POSTS: Post[] = BODIES.map(([body, ago], i) => ({
  id: `p${i + 1}`,
  authorId: USERS[i % USERS.length].id,
  body,
  createdAt: now - ago,
  status: "published",
}));

// A few posts by the signed-in demo user so "Yours" has content.
export const SEED_MY_POSTS: Post[] = [
  { id: "m1", authorId: ME_ID, body: "Janc*k, printer kantor macet lagi pas mau kirim laporan.", createdAt: now - 4 * H, status: "published" },
  { id: "m2", authorId: ME_ID, body: "Belajar masak dari video 1 menit, prakteknya 2 jam, hasilnya gosong.", createdAt: now - 30 * H, status: "hidden_by_owner" },
];

function pick(postId: string, kind: Interaction["kind"], userIdx: number[]): Interaction[] {
  return userIdx.map((u, j) => ({ postId, userId: USERS[u].id, kind, at: now - (j + 1) * 7 * MIN }));
}

export const SEED_INTERACTIONS: Interaction[] = [
  ...pick("p1", "laugh", [1, 2]), ...pick("p1", "share", [3, 4]), ...pick("p1", "save", [5, 6]),
  ...pick("p2", "laugh", [0, 3, 4]),
  ...pick("p3", "laugh", [5]), ...pick("p3", "share", [6]),
  ...pick("p4", "laugh", [0, 1]), ...pick("p4", "save", [2]),
  ...pick("p5", "laugh", [2, 3, 4, 5]), ...pick("p5", "share", [1, 7]), ...pick("p5", "save", [0]),
  ...pick("p7", "laugh", [6, 7]), ...pick("p7", "save", [1, 3]),
  ...pick("p9", "laugh", [0, 2, 4]), ...pick("p9", "share", [5]),
  ...pick("m1", "laugh", [1, 4]),
];

export const SEED_RECENT = ["meeting", "kos"];
export function relativeTime(t: number, nowMs = Date.now()): string {
  const s = Math.max(0, Math.floor((nowMs - t) / 1000));
  if (s < 60) return "now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return `${Math.floor(d / 7)}w`;
}
