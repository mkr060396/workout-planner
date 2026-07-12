import type { MetadataRoute } from "next";

// ---------------------------------------------------------------------------
// Web App Manifest — this is what makes the app INSTALLABLE ("Add to Home
// Screen"). Next.js App Router turns this file into /manifest.webmanifest and
// automatically adds the <link rel="manifest"> tag for us.
//
// - display: "standalone" → launches fullscreen, no browser chrome (feels like
//   a real app).
// - theme_color → the pink used for the browser/OS UI accents.
// - background_color → the dark splash background shown while it loads.
// - icons → the home-screen icon. The "maskable" one has extra padding so
//   Android's icon mask (circle/squircle) never clips the artwork.
//
// Swap the PNGs in /public with your real logo later; these paths stay the same.
// ---------------------------------------------------------------------------

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Weekly Workout Planner",
    short_name: "Workout Planner",
    description: "Plan a training week of strength sessions and runs.",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0a0a",
    // Dark so the installed app's status bar blends with the UI (a single value
    // here — the per-scheme handling lives in layout.tsx's viewport.themeColor).
    theme_color: "#0a0a0a",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
