import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide the draggable "N" dev badge (dev-only, never in production). It sat
  // on top of the workout overlay's "‹ Prev" button and its drag code threw
  // "releasePointerCapture … No active pointer" when tapped there. Moving it
  // wouldn't help: the overlay uses all four corners. Next.js still shows
  // compile/runtime errors with this off.
  devIndicators: false,
};

export default nextConfig;
