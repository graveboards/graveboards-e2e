import {expect, test} from "@playwright/test";

import {corpus} from "../../fixtures/corpus";
import {SearchPage} from "../../pages/search.page";

test.describe("search pagination", () => {
    test("the first page is one page of results", async ({page}) => {
        const search = new SearchPage(page);

        await search.open({q: "a"});

        await expect(search.cards).toHaveCount(corpus.pageSize);
    });

    test("scrolling appends pages without duplicates", async ({page}) => {
        const search = new SearchPage(page);

        await search.open({q: "a"});
        await expect(search.cards).toHaveCount(corpus.pageSize);

        await expect.poll(async () => {
            await search.scrollDown();
            return search.cards.count();
        }, {timeout: 20_000}).toBe(corpus.total);

        const names = await search.cardNames();
        expect(new Set(names).size).toBe(names.length);
    });
});
