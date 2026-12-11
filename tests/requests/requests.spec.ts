import {expect, test} from "@playwright/test";

import {pickRequestableBeatmapset} from "../../fixtures/api";
import {corpus} from "../../fixtures/corpus";
import {RequestDialog} from "../../pages/request-dialog";

test.describe("request preflight", () => {
    test("a ranked beatmapset is rejected with a readable reason", async ({page}) => {
        const dialog = new RequestDialog(page);

        await dialog.open();
        await expect(
            dialog.dialog.getByRole("list", {name: "Selected queues"}).getByText(corpus.masterQueue),
        ).toBeVisible();
        await dialog.enterBeatmapset(corpus.asterismId);

        await expect(dialog.blockAlert).toContainText("already ranked");
        await expect(dialog.submit).toBeDisabled();
    });

    test("an unknown beatmapset reports that it was not found", async ({page}) => {
        const dialog = new RequestDialog(page);

        await dialog.open();
        await dialog.enterBeatmapset(corpus.missingBeatmapsetId);

        await expect(dialog.dialog.getByText(/wasn't found on osu!/)).toBeVisible();
        await expect(dialog.submit).toBeDisabled();
    });

    test("an unparseable link leaves submission disabled", async ({page}) => {
        const dialog = new RequestDialog(page);

        await dialog.open();
        await dialog.linkInput.fill("not a beatmap link");

        await expect(dialog.dialog.getByText("Not a valid osu! beatmapset URL")).toBeVisible();
        await expect(dialog.submit).toBeDisabled();
        await expect(dialog.blockAlert).toHaveCount(0);
    });

    test("a requestable beatmapset is previewed by name", async ({page, request}) => {
        const target = await pickRequestableBeatmapset(request);
        const dialog = new RequestDialog(page);

        await dialog.open();
        await dialog.enterBeatmapset(target.id);

        await expect(dialog.dialog.getByText(target.title).first()).toBeVisible();
        await expect(dialog.blockAlert).toHaveCount(0);
    });
});
