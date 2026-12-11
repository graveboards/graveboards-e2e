import {expect, test} from "@playwright/test";

import {deleteQueue, findQueueId, fixtureName} from "../../fixtures/api";
import {QueuesPage} from "../../pages/queues.page";
import {env} from "../../utils/env";

// Names are unique per worker so parallel runs never share a queue; the list is narrowed
// by search rather than scanned page by page.
test.describe("queues", () => {
    test("an admin creates a queue and can open it", async ({browser, request}) => {
        const name = fixtureName("Create", test.info().workerIndex);
        const context = await browser.newContext({storageState: ".auth/admin.json"});
        const page = await context.newPage();
        const queues = new QueuesPage(page);

        await queues.open();
        await queues.createButton.click();
        await queues.fillCreateForm({ownerID: env.userID, name, description: "Created by the e2e suite"});

        await expect(page.getByText("Queue created successfully")).toBeVisible();

        const id = await findQueueId(request, name);

        try {
            await queues.search(name);
            await expect(queues.card(name)).toBeVisible();

            await queues.openLink(name).click();
            await expect(page).toHaveURL(new RegExp(`/queues/${id}$`));
            await expect(page.getByRole("heading", {name, level: 1})).toBeVisible();
            await expect(page.getByText("Created by the e2e suite")).toBeVisible();
        } finally {
            await deleteQueue(request, id);
            await context.close();
        }
    });
});
