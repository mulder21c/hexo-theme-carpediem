import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { release, tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const dirname =
  typeof __dirname !== "undefined"
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

const needsFirefoxHome =
  process.platform === "darwin" &&
  Number.parseInt(release().split(".")[0] ?? "0", 10) >= 26 &&
  !process.env.CFFIXED_USER_HOME;
const firefoxHome = needsFirefoxHome
  ? mkdtempSync(path.join(tmpdir(), "carpediem-vitest-firefox-"))
  : undefined;
if (firefoxHome) {
  mkdirSync(path.join(firefoxHome, "Library", "Application Support"), {
    recursive: true,
  });
  mkdirSync(path.join(firefoxHome, "Downloads"));
  mkdirSync(path.join(firefoxHome, "Documents"));
  mkdirSync(path.join(firefoxHome, "Desktop"));
  process.once("exit", () =>
    rmSync(firefoxHome, {
      recursive: true,
      force: true,
      maxRetries: 20,
      retryDelay: 100,
    }),
  );
}

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
  resolve: {
    alias: {
      "@source": path.join(dirname, "source"),
      "@components": path.join(dirname, "components"),
      "@context": path.join(dirname, "components/context"),
      "@layout": path.join(dirname, "layout"),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          globals: true,
          environment: "jsdom",
          setupFiles: ["./vitest.setup.ts"],
          include: [
            "components/**/__tests__/**/*.test.{ts,tsx}",
            "components/**/*.{test,spec}.{ts,tsx}",
          ],
          exclude: ["components/**/*.stories.{ts,tsx}"],
          css: {
            modules: {
              classNameStrategy: "non-scoped",
            },
          },
        },
      },
      {
        extends: true,
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
          storybookTest({ configDir: path.join(dirname, ".storybook") }),
        ],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [
              { browser: "chromium" },
              {
                browser: "firefox",
                ...(firefoxHome
                  ? {
                      provider: playwright({
                        launchOptions: {
                          env: { ...process.env, CFFIXED_USER_HOME: firefoxHome },
                        },
                      }),
                    }
                  : {}),
              },
              { browser: "webkit" },
            ],
          },
          setupFiles: [".storybook/vitest.setup.ts"],
        },
      },
    ],
  },
});
