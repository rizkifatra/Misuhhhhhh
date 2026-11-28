import { redirect } from "next/navigation";

// Laughed is now a tab inside Yours (Figma 127:3762). Old links keep working.
export default function Laughed() {
  redirect("/yours?tab=laughed");
}
