import type { Metadata } from "next";

// The tab shows the pseudonym: "kucing oranye 482 • MISUH!". Only the public username is used.
export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  return { title: decodeURIComponent(username).replace(/-/g, " ") };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
