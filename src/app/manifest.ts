import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Neurone — Culture générale et raisonnement",
    short_name: "Neurone",
    description:
      "Neurone est un terrain d'entraînement pour la culture générale et le raisonnement intellectuel.",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f2eee2",
    theme_color: "#f2eee2",
    categories: ["education", "games", "entertainment"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Test de QI", short_name: "QI", url: "/qi", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Thèmes", short_name: "Thèmes", url: "/themes", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Raisonnement", short_name: "Raisonnement", url: "/raisonnement", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Défi du jour", short_name: "Défi", url: "/defi", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
