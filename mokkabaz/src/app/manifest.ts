import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Mokkabaz – Stempelkarte",
    short_name: "Mokkabaz",
    description: "Ihre digitale Stempelkarte für das Café Mokkabaz in Groß-Gerau.",
    start_url: "/karte",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f1e8",
    theme_color: "#2b1d16",
    lang: "de-DE",
    categories: ["food", "lifestyle", "shopping"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "QR-Code zeigen", url: "/karte", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mitarbeiter-Scanner", url: "/mitarbeiter", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
