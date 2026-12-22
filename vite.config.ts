import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  root: "client",
  publicDir: "../public",
  plugins: [
    react(),
    VitePWA({
      // the service worker only exists in production builds; dev runs online as before
      registerType: "autoUpdate",
      injectRegister: null, // registered explicitly in client/src/main.tsx
      includeAssets: ["favicon.svg", "favicon-32.png", "apple-touch-icon.png"],
      manifest: {
        name: "Opengrooves",
        short_name: "Opengrooves",
        description: "Schlagzeug-Grooves erstellen, teilen und üben",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#0e0e10",
        theme_color: "#ff5a1f",
        icons: [
          { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
          { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
        ],
      },
      workbox: {
        // app shell: JS, CSS, fonts and icons; samples are cached when a groove is saved (see client/src/offline.ts)
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
        globIgnores: ["samples/**"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /\/samples\/.*/,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "og-samples" },
          },
        ],
      },
    }),
  ],
  build: { outDir: "../dist", emptyOutDir: true },
  server: { port: 5173, proxy: { "/api": "http://localhost:3001" } },
  test: { root: ".", include: ["{shared,server}/**/*.test.ts"] },
});
