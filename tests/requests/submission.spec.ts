import {expect, test} from "@playwright/test";

import {deleteRequest, findRequestId, pickRequestableBeatmapset} from "../../fixtures/api";
import {corpus} from "../../fixtures/corpus";
import {RequestDialog} from "../../pages/request-dialog";

// Talks to the live osu! API: the submission is queued and the backend downloads and
// archives the beatmapset before the request row exists. Run with NETWORK=1.
test.describe("request submission @network", () => {
    test.setTimeout(300_000);

    test("a submitted request is processed and appears in my requests", async ({page, request}) => {
        const target = await pickRequestableBeatmapset(request);
        const dialog = new RequestDialog(page);

        try {
            await dialog.open();
            await expect(
                dialog.dialog.getByRole("list", {name: "Selected queues"}).getByText(corpus.masterQueue),
            ).toBeVisible();
            await dialog.enterBeatmapset(target.id);

            await expect(dialog.dialog.getByText(target.title).first()).toBeVisible();
            await expect(dialog.blockAlert).toHaveCount(0);

            await dialog.dialog
                .getByRole("switch", {name: /I have read and agree to the rules/})
                .check();
            await dialog.submit.click();

            await expect(page.getByText("Your request is ready!")).toBeVisible({timeout: 240_000});

            const id = await findRequestId(request, {
                beatmapsetID: target.id,
                queueID: corpus.masterQueueId,
            });
            expect(id, "the processed request exists").not.toBeNull();

            await page.goto("/requests");
            await expect(page.getByRole("article").filter({hasText: target.title}).first()).toBeVisible();
        } finally {
            // Runs on timeout too, so a slow daemon cannot leave a row that breaks the
            // next run's preflight.
            const leftover = await findRequestId(request, {
                beatmapsetID: target.id,
                queueID: corpus.masterQueueId,
            });

            if (leftover !== null) await deleteRequest(request, leftover);
        }
    });
});
