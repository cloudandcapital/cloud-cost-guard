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
    build: {
      outDir: "build",
      rolldownOptions: {
        onLog(level, log, forward) {
          // This app runs entirely in the browser. Only Radix's React Server
          // Component boundary markers have no meaning in this client build.
          if (
            level === "warn" &&
            log.code === "MODULE_LEVEL_DIRECTIVE" &&
            /[\\/]node_modules[\\/]@radix-ui[\\/]/.test(log.id ?? "") &&
            log.message.includes('directive "use client"')
          ) return;
          forward(level, log);
        },
        output: {
          codeSplitting: {
            groups: [
              { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 10 },
              { name: "charts", test: /node_modules[\\/]recharts[\\/]/ },
            ],
          },
        },
      },
    },
  };
});
