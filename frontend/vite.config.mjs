import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ["REACT_APP_LUMEN_ENABLED", "DISABLE_HOT_RELOAD", "PORT"]);
  const disableReload = env.DISABLE_HOT_RELOAD === "true";

  return {
    // Expose only the public Lumen switch. Never forward an environment object.
    envPrefix: [],
    define: {
      "process.env.REACT_APP_LUMEN_ENABLED": JSON.stringify(
        env.REACT_APP_LUMEN_ENABLED === "true" ? "true" : "false"
      ),
    },
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    server: {
      host: "127.0.0.1",
      port: Number(env.PORT || 3000),
      strictPort: true,
      hmr: !disableReload,
      watch: disableReload ? null : { ignored: ["**/coverage/**", "**/build/**", "**/public/**"] },
    },
    build: { outDir: "build" },
  };
});
