import {expect, test} from "@playwright/test";

import {corpus} from "../../fixtures/corpus";
import {env} from "../../utils/env";
import {mintBackendToken} from "../../utils/session";

const ADMIN_ONLY = {name: "Create a queue"};

test.describe("minted session", () => {
    test("the non-admin cookie authenticates and hides admin actions", async ({page}) => {
        await page.goto("/queues");

        await expect(page).toHaveURL(/\/queues$/);
        // The profile menu only names the user once the bearer token resolved against
        // the backend, so this fails if authentication silently degraded.
        await expect(page.getByRole("button", {name: `Open profile menu for ${corpus.users.user}`})).toBeVisible();
        await expect(page.getByRole("button", ADMIN_ONLY)).toHaveCount(0);
    });

    test("the admin cookie sees admin actions", async ({browser}) => {
        const context = await browser.newContext({storageState: ".auth/admin.json"});
        const page = await context.newPage();

        await page.goto("/queues");
        await expect(page.getByRole("button", ADMIN_ONLY)).toBeVisible();

        await context.close();
    });

    test("a tampered cookie is treated as signed out", async ({browser}) => {
        const context = await browser.newContext({storageState: ".auth/user.json"});
        const [cookie] = await context.cookies();

        await context.addCookies([{...cookie, value: `${cookie.value.slice(0, -4)}aaaa`}]);

        const page = await context.newPage();
        await page.goto("/queues");
        await expect(page).toHaveURL(/\/home$/);

        await context.close();
    });

    test("the API resolves the bearer subject to a real user", async ({request}) => {
        const asUser = await request.get(`${env.apiURL}/users/${env.userID}?include[roles][name]=true`, {
            headers: {Authorization: `Bearer ${await mintBackendToken(env.userID)}`},
        });
        const asAdmin = await request.get(`${env.apiURL}/users/${env.adminID}?include[roles][name]=true`, {
            headers: {Authorization: `Bearer ${await mintBackendToken(env.adminID)}`},
        });

        expect(asUser.ok()).toBe(true);
        expect(asAdmin.ok()).toBe(true);
        expect((await asUser.json()).id).toBe(Number(env.userID));
        expect((await asUser.json()).roles).toEqual([]);
        expect((await asAdmin.json()).roles.map((role: {name: string}) => role.name)).toContain("admin");
    });
});
