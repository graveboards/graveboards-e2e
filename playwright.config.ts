import {defineConfig, devices} from "@playwright/test";
import "dotenv/config";

const isCI = Boolean(process.env.CI);

export default defineConfig({
    testDir: "./tests",
    fullyParallel: true,
    forbidOnly: isCI,
    retries: isCI ? 1 : 0,
    // A test that only passes on retry is a failure, not a pass.
    failOnFlakyTests: isCI,
    workers: isCI ? 2 : undefined,
    reporter: isCI
        ? [["list"], ["html", {open: "never"}], ["junit", {outputFile: "junit.xml"}]]
        : "list",
    use: {
        baseURL: process.env.BASE_URL ?? "http://localhost:3000",
        trace: "on-first-retry",
        video: "retain-on-failure",
        screenshot: "only-on-failure",
    },
    // Specs tagged @network talk to the live osu! API and need NETWORK=1.
    grepInvert: process.env.NETWORK === "1" ? undefined : /@network/,
    projects: [
        {name: "setup", testMatch: /.*\.setup\.ts/},
        {
            name: "chromium",
            testIgnore: /mobile\//,
            use: {...devices["Desktop Chrome"], storageState: ".auth/user.json"},
            dependencies: ["setup"],
        },
        {
            name: "mobile-chrome",
            testMatch: /mobile\//,
            use: {
                ...devices["Desktop Chrome"],
                viewport: {width: 390, height: 844},
                isMobile: true,
                hasTouch: true,
                storageState: ".auth/user.json",
            },
            dependencies: ["setup"],
        },
    ],
});
