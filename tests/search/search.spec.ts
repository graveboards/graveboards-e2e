import {expect, test} from "@playwright/test";

import {corpus} from "../../fixtures/corpus";
import {SearchPage} from "../../pages/search.page";

test.describe("search", () => {
    test("a query returns the matching beatmapset", async ({page}) => {
        const search = new SearchPage(page);

        await search.open({q: "Asterism"});

        await expect(search.card(corpus.asterism)).toBeVisible();
        await expect(search.cards).toHaveCount(1);
    });

    test("a narrower query returns fewer results", async ({page}) => {
        const search = new SearchPage(page);

        await search.open({q: corpus.broad.query});
        await expect(search.cards).toHaveCount(corpus.broad.count);

        await search.open({q: corpus.narrow.query});
        await expect(search.cards).toHaveCount(corpus.narrow.count);
    });

    test("an unmatched query shows the empty state", async ({page}) => {
        const search = new SearchPage(page);

        await search.open({q: corpus.unmatched});

        await expect(search.emptyState).toBeVisible();
        await expect(search.cards).toHaveCount(0);
    });

    test("a search with no query and no filters asks for input", async ({page}) => {
        const search = new SearchPage(page);

        await search.open();

        await expect(page.getByText("Looking for nothing?")).toBeVisible();
    });
});
