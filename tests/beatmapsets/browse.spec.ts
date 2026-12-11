import {expect, test} from "@playwright/test";

import {corpus} from "../../fixtures/corpus";
import {SearchPage} from "../../pages/search.page";

// There is no beatmapset detail page in the app on master: cards link straight to osu!,
// so the browse surface is the list and its cards.
test.describe("beatmapsets", () => {
    test("a card shows the fixture's metadata and links to osu!", async ({page}) => {
        const search = new SearchPage(page);

        await search.open({q: "Asterism"});

        const card = search.card(corpus.asterism);
        await expect(card).toBeVisible();

        await expect(card.getByRole("link", {name: corpus.asterism}))
            .toHaveAttribute("href", `https://osu.ppy.sh/beatmapsets/${corpus.asterismId}`);
        await expect(card.getByRole("link", {name: `View ${corpus.users.admin}'s profile`})).toBeVisible();
    });
});
