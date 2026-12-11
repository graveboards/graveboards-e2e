import {expect, test} from "@playwright/test";

test.describe("not found", () => {
    test("an unknown route shows the not-found page", async ({page}) => {
        await page.goto("/no-such-route");

        await expect(page.getByRole("heading", {name: "Page not found"})).toBeVisible();
    });

    test("an unknown queue shows the queue not-found state", async ({page}) => {
        await page.goto("/queues/999999");

        await expect(page.getByRole("heading", {name: "Queue not found"})).toBeVisible();
        await expect(page.getByText("This queue does not exist or is not available to your account.")).toBeVisible();
    });
});
