import {expect, test} from "@playwright/test";

import {env} from "../../utils/env";
import {storageState} from "../../utils/session";

test.describe("session", () => {
    test("a protected route redirects to the home page without a session", async ({browser}) => {
        // An explicit empty state: the project's storageState would otherwise apply.
        const context = await browser.newContext({storageState: {cookies: [], origins: []}});
        const page = await context.newPage();

        await page.goto("/queues");

        await expect(page).toHaveURL(/\/home$/);

        await context.close();
    });

    test("logging out clears the session", async ({page}) => {
        await page.goto("/queues");
        await expect(page).toHaveURL(/\/queues$/);

        await page.getByRole("button", {name: /^Open profile menu/}).click();
        await page.getByRole("button", {name: "Log Out"}).click();

        await expect(page).toHaveURL(/\/home$/);

        await page.goto("/queues");
        await expect(page).toHaveURL(/\/home$/);
    });

    test("an expired session is treated as signed out", async ({browser}) => {
        // The browser drops a cookie whose expiry has passed, so the app sees no session.
        // The bearer claim has its own expiry test in tests/api/authorization.spec.ts.
        const context = await browser.newContext({
            storageState: await storageState(env.userID, {cookieExpiresInSeconds: -60}),
        });
        const page = await context.newPage();

        await page.goto("/queues");

        await expect(page).toHaveURL(/\/home$/);

        await context.close();
    });
});
