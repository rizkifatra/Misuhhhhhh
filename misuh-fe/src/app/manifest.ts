import type { MetadataRoute } from "next";

// Web app manifest: home-screen and install icons for Android/Chrome. The "UH!" artwork keeps
// a wide margin, so the same 512 px file also works as a maskable (adaptive) icon.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MISUH!",
    short_name: "MISUH!",
    description: "Let your thoughts out, without worrying what others think.",
    start_url: "/",
    display: "standalone",
    background_color: "#101010",
    theme_color: "#101010",
    icons: [
      { src: "/icons/app-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/app-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/app-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
