import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  worker: { format: "es" },
  plugins: [
    react(),
    // Recovery must work before the application's JS chunks can be loaded.
    {
      name: "plus-offline-recovery",
      transformIndexHtml(html) {
        const wanted = new Set([
          "Startup failed",
          "Records preserved",
          "Retry",
          "Check for Update",
          "Waiting",
          "Details",
          "Error",
        ]);
        const catalog = Object.fromEntries(
          readFileSync("src/plus/translations.txt", "utf8")
            .trim()
            .split("\n")
            .map((row) => row.trim().split("|"))
            .filter(([key]) => wanted.has(key))
            .map(([key, ...labels]) => [key, labels]),
        );
        return html.replace("/* PLUS_RECOVERY */ {}", () =>
          JSON.stringify(catalog).replaceAll("<", "\\u003c"),
        );
      },
    },
    VitePWA({
      registerType: "autoUpdate",
      includeManifestIcons: false, // The Workbox PNG glob covers each PLUS asset once.
      manifest: {
        name: "MQSIO PLUS",
        short_name: "MQSIO PLUS",
        description: "Field evidence, precisely located.",
        theme_color: "#0B5ED7",
        background_color: "#E8F3FF",
        display: "standalone",
        start_url: ".",
        icons: [
          {
            src: "plus/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "plus/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "plus/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        globPatterns: ["**/*.{js,css,html,svg,png}"],
        globIgnores: ["mqsio-*.png", "geocamera-*.png"],
      },
    }),
  ],
});
