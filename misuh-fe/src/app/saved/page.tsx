import { redirect } from "next/navigation";

// Saved is now a tab inside Yours (Figma 127:3762). Old links keep working.
export default function Saved() {
  redirect("/yours?tab=saved");
}
