import {expect, test} from "@playwright/test";

import {createQueue, deleteQueue, fixtureName} from "../../fixtures/api";
import {QueuePage, QueuesPage} from "../../pages/queues.page";
import {env} from "../../utils/env";

test.describe("queue permissions", () => {
    let owned: {id: number; name: string};
    let foreign: {id: number; name: string};

    test.beforeEach(async ({request}) => {
        const worker = test.info().workerIndex;

        owned = {id: 0, name: fixtureName("Owned", worker)};
        foreign = {id: 0, name: fixtureName("Foreign", worker)};

        owned.id = await createQueue(request, {name: owned.name, ownerID: env.userID});
        foreign.id = await createQueue(request, {name: foreign.name, ownerID: env.adminID});
    });

    test.afterEach(async ({request}) => {
        await deleteQueue(request, owned.id);
        await deleteQueue(request, foreign.id);
    });

    test("a non-admin can manage their own queue but not another owner's", async ({page}) => {
        const queues = new QueuesPage(page);
        const queue = new QueuePage(page);

        await queue.open(owned.id);
        await expect(queue.manageButton()).toBeVisible();

        await queue.open(foreign.id);
        await expect(page.getByRole("heading", {name: foreign.name, level: 1})).toBeVisible();
        await expect(queue.manageButton()).toHaveCount(0);

        await queues.open();
        await queues.search(foreign.name);
        await expect(queues.card(foreign.name)).toBeVisible();
        await expect(queues.manageLink(foreign.name)).toHaveCount(0);
    });

    test("a non-admin cannot open the manage page of another owner's queue", async ({page}) => {
        await page.goto(`/queues/${foreign.id}/manage`);

        await expect(page.getByRole("heading", {name: "Forbidden"})).toBeVisible();
        await expect(page.getByText("You do not have permission to manage this queue.")).toBeVisible();
    });

    test("an admin can manage any queue", async ({browser}) => {
        const context = await browser.newContext({storageState: ".auth/admin.json"});
        const page = await context.newPage();
        const queue = new QueuePage(page);

        await queue.open(foreign.id);
        await expect(queue.manageButton()).toBeVisible();

        await context.close();
    });
});
