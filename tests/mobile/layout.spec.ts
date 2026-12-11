import {expect, test} from "@playwright/test";

const horizontalOverflow = (page: import("@playwright/test").Page) => page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
);

test.describe("mobile layout", () => {
    test("search renders without horizontal scroll", async ({page}) => {
        await page.goto("/search?q=Asterism&scope=beatmapsets");
        await expect(page.getByRole("article").first()).toBeVisible();
        // Measure after covers and fonts settle, or late content can hide an overflow.
        await page.waitForLoadState("networkidle");

        expect(await horizontalOverflow(page), "horizontal overflow in px").toBeLessThanOrEqual(1);
    });

    test("navigation opens without horizontal scroll", async ({page}) => {
        await page.goto("/home");

        await page.getByRole("button", {name: "Open navigation"}).click();
        await expect(page.getByRole("link", {name: "Queues"})).toBeVisible();

        expect(await horizontalOverflow(page), "horizontal overflow in px").toBeLessThanOrEqual(1);
    });
});
