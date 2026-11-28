import type { Metadata } from "next";

export const metadata: Metadata = { title: "Draft" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
