import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "THOMU Life OS",
    short_name: "Life OS",
    description: "YOUR LIFE. YOUR SYSTEM. YOUR FUTURE.",
    start_url: "/",
    display: "standalone",
    background_color: "#0D0F12",
    theme_color: "#0D0F12",
    orientation: "any",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
