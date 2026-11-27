import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// GitHub Pages'e deploy ederken base'i repo adına ayarla, örn. "/dgs-sihirbazi/".
// Vercel / Netlify / kök domain için "/" yeterli.
export default defineConfig({
  base: process.env.VITE_BASE ?? "/",
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    // .claude/ içindeki skill dosyaları (demo HTML'leri dahil) dev server'ı
    // ilgilendirmez; izlemeye/sunmaya dahil etme.
    watch: { ignored: ["**/.claude/**"] },
    fs: { deny: [".claude"] },
  },
});
