import type { Metadata } from "next";

export const metadata: Metadata = { title: "Misuh" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
