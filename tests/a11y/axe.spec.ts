import AxeBuilder from "@axe-core/playwright";
import {expect, type Page, test} from "@playwright/test";

const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

/** Violations serious or critical enough to fail the build, with enough detail to act on. */
const blockingViolations = async (page: Page): Promise<string[]> => {
    // Scans under parallel load can sample a page that is still hydrating. Waiting for
    // the network to settle and for images to decode keeps the sample on the final state.
    await page.waitForLoadState("networkidle");
    await page.waitForFunction(() => Array.from(document.images).every(image => image.complete));

    // Colour transitions and skeleton animations can be mid-flight when axe samples
    // computed styles, which reports contrast failures the settled page does not have.
    await page.addStyleTag({
        content: "*,*::before,*::after{transition:none!important;animation:none!important}",
    });

    const results = await new AxeBuilder({page})
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

    return results.violations
        .filter(violation => BLOCKING_IMPACTS.has(violation.impact ?? ""))
        .map(violation => {
            const targets = violation.nodes.map(node => node.target.join(" ")).slice(0, 3).join(", ");
            return `${violation.id} (${violation.impact}): ${violation.nodes.length} node(s) — ${violation.help} — ${targets}`;
        });
};

test.describe("accessibility", () => {
    // Scanned with reduced motion so transitions cannot be sampled mid-flight.
    test.use({reducedMotion: "reduce"});

    test("home has no serious violations", async ({page}) => {
        await page.goto("/home");
        // The catalog is server-rendered but hydrates its cards; scanning a skeleton
        // reports contrast failures that do not exist on the settled page.
        await expect(page.getByRole("article").first()).toBeVisible();

        const violations = await blockingViolations(page);
        expect(violations, violations.join("\n")).toEqual([]);
    });

    test("search has no serious violations", async ({page}) => {
        await page.goto("/search?q=Asterism&scope=beatmapsets");
        await expect(page.getByRole("article").first()).toBeVisible();

        const violations = await blockingViolations(page);
        expect(violations, violations.join("\n")).toEqual([]);
    });

    test("queues have no serious violations", async ({page}) => {
        await page.goto("/queues");
        await expect(page.getByRole("article").first()).toBeVisible();

        const violations = await blockingViolations(page);
        expect(violations, violations.join("\n")).toEqual([]);
    });

    test("the request dialog has no serious violations", async ({page}) => {
        await page.goto("/home");
        await page.getByRole("button", {name: "Request a Map"}).click();
        await expect(page.getByRole("dialog", {name: "Request a Map"})).toBeVisible();

        const violations = await blockingViolations(page);
        expect(violations, violations.join("\n")).toEqual([]);
    });
});
