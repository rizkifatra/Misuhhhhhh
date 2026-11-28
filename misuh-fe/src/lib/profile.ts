import type { User } from "./types";

// Profile URLs use the username with dashes: "kucing oranye 482" -> /u/kucing-oranye-482.
// Usernames are lowercase words and digits separated by single spaces, so this is reversible.
export function profileSlug(username: string) {
  return username.trim().toLowerCase().replace(/\s+/g, "-");
}

export function profileHref(username: string) {
  return `/u/${encodeURIComponent(profileSlug(username))}`;
}

export function findBySlug(users: User[], slug: string) {
  const s = decodeURIComponent(slug).toLowerCase();
  return users.find((u) => profileSlug(u.username) === s);
}
