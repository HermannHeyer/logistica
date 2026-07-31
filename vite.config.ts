import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        reception: resolve(
          process.cwd(),
          "index.html",
        ),

        transport: resolve(
          process.cwd(),
          "transport.html",
        ),
      },
    },
  },
});