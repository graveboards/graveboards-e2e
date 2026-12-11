import {expect, test} from "@playwright/test";

import {corpus} from "../../fixtures/corpus";
import {SearchPage} from "../../pages/search.page";

test.describe("search filters", () => {
    test("the status filter narrows the list to the ranked set", async ({page}) => {
        const search = new SearchPage(page);

        await search.open();

        const filters = await search.openFilters();
        await filters.expandGroup("Metadata");
        await filters.status("Ranked").check();
        await filters.apply();

        await expect(search.cards).toHaveCount(corpus.ranked.length);
        expect((await search.cardNames()).sort()).toEqual([...corpus.ranked].sort());
    });

    test("a numeric range combines with the status filter", async ({page}) => {
        const search = new SearchPage(page);

        await search.open();

        let filters = await search.openFilters();
        await filters.expandGroup("Metadata");
        await filters.status("Ranked").check();
        await filters.apply();

        await expect(search.cards).toHaveCount(corpus.ranked.length);

        filters = await search.openFilters();
        await filters.expandGroup("Statistics");
        await filters.bpmMinimum().fill("100");
        await expect(filters.applied()).toContainText("1 unsaved");
        await filters.apply();

        await expect(search.cards).toHaveCount(corpus.rankedAbove100Bpm.length);
        expect(await search.cardNames()).toEqual(corpus.rankedAbove100Bpm);
    });

    test("clearing the filters returns to the empty prompt", async ({page}) => {
        const search = new SearchPage(page);

        await search.open();

        const filters = await search.openFilters();
        await filters.expandGroup("Metadata");
        await filters.status("Ranked").check();
        await filters.apply();
        await expect(search.cards).toHaveCount(corpus.ranked.length);

        const reopened = await search.openFilters();
        await reopened.clear();
        await reopened.apply();

        await expect(page.getByText("Looking for nothing?")).toBeVisible();
        await expect(search.cards).toHaveCount(0);
    });
});
