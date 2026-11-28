import { redirect } from "next/navigation";

// Shared is now a tab inside Yours (Figma 127:3762). Old links keep working.
export default function Shared() {
  redirect("/yours?tab=shared");
}
