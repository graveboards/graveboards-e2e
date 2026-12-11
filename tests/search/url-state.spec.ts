import {expect, test} from "@playwright/test";

import {corpus} from "../../fixtures/corpus";
import {SearchPage} from "../../pages/search.page";

test.describe("search url state", () => {
    test("the query survives a reload", async ({page}) => {
        const search = new SearchPage(page);

        await search.open({q: "Asterism"});
        await expect(search.cards).toHaveCount(1);

        await page.reload();

        await expect(search.searchInput).toHaveValue("Asterism");
        await expect(search.cards).toHaveCount(1);
        await expect(search.card(corpus.asterism)).toBeVisible();
    });

    test("the scope tab reflects the url", async ({page}) => {
        const search = new SearchPage(page);

        await search.open({scope: "beatmaps"});

        await expect(search.scopeTab("Beatmaps")).toHaveAttribute("aria-pressed", "true");
        await expect(search.scopeTab("Beatmapsets")).toHaveAttribute("aria-pressed", "false");
    });

    test("switching scope keeps the query", async ({page}) => {
        const search = new SearchPage(page);

        await search.open({q: "Asterism", scope: "beatmapsets"});
        await expect(search.cards).toHaveCount(1);

        await search.scopeTab("Beatmaps").click();

        await expect(page).toHaveURL(/scope=beatmaps\b/);
        await expect(page).toHaveURL(/q=Asterism/);
        await expect(search.searchInput).toHaveValue("Asterism");
        await expect(search.scopeTab("Beatmaps")).toHaveAttribute("aria-pressed", "true");
    });
});
