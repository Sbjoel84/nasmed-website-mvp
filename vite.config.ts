import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import sitemap from "vite-plugin-sitemap";

// Neon Auth origin derived from VITE_NEON_URL (https://<endpoint>.<region>/<db>):
// https://<endpoint>.neonauth.<region>  +  /<db>/auth
function neonAuthTarget(neonUrl: string | undefined) {
  if (!neonUrl) return null;
  const url = new URL(neonUrl);
  const [first, ...rest] = url.hostname.split(".");
  return {
    origin: `${url.protocol}//${[first, "neonauth", ...rest].join(".")}`,
    basePath: `${url.pathname.replace(/\/+$/, "")}/auth`,
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const auth = neonAuthTarget(env.VITE_NEON_URL);
  return {
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
    // Serve Neon Auth from this site's own origin (/neon-auth) so its session cookie is
    // first-party. As a third-party cookie, browsers with tracking protection drop it and
    // signed-in requests intermittently go out as anonymous. Production does the same
    // with a rewrite rule in render.yaml.
    proxy: auth
      ? {
          "/neon-auth": {
            target: auth.origin,
            changeOrigin: true,
            secure: true,
            rewrite: (p: string) => p.replace(/^\/neon-auth/, auth.basePath),
          },
        }
      : undefined,
  },
  plugins: [
    react(),
    sitemap({
      hostname: "https://nasmed.ng",
      dynamicRoutes: [
        "/",
        "/about",
        "/strategic-plan",
        "/membership",
        "/publications",
        "/store",
        "/contact",
        "/news",
      ],
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
  };
});
