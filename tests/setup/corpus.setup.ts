import {expect, test as setup} from "@playwright/test";

import {corpus} from "../../fixtures/corpus";
import {env} from "../../utils/env";
import {mintBackendToken} from "../../utils/session";

// A regenerated fixture bundle changes the counts every search assertion depends on.
// Failing here names the cause instead of leaving a search spec to look broken.
setup("the pinned corpus matches the stack", async ({request}) => {
    const response = await request.get(`${env.apiURL}/beatmapsets/listings`, {
        headers: {Authorization: `Bearer ${await mintBackendToken(env.adminID)}`},
        params: {limit: 100, search: "a", search_mode: "engine"},
    });

    expect(response.ok(), "list beatmapsets").toBe(true);

    const rows = await response.json() as unknown[];

    expect(rows.length, "corpus.total is stale; update fixtures/corpus.ts").toBe(corpus.total);
});
