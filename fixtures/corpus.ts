/**
 * Facts about the pinned fixture bundle in stack/instance/fixtures.
 *
 * Regenerating the bundle invalidates these; update them together.
 */
export const corpus = {
    /** Every beatmapset in the bundle matches the query "a". */
    total: 30,
    pageSize: 10,

    asterism: "ChouCho — Asterism",
    asterismId: 532550,

    /** Ranked beatmapsets, which the status filter must return in full. */
    ranked: ["ChouCho — Asterism", "Vega — the Arc-light of the Sky"],

    /** "the" matches nine sets; adding " arc" narrows it to one. */
    broad: {query: "the", count: 9},
    narrow: {query: "the arc", count: 1},

    /** Ranked sets at 100 BPM or above: Asterism (160) only; the Arc-light is 95. */
    rankedAbove100Bpm: ["ChouCho — Asterism"],

    unmatched: "zzzz-no-such-beatmapset",

    missingBeatmapsetId: 999999999,

    /** Display names of the seeded identities. */
    users: {admin: "Sotarks", user: "Stikz01"},

    /** The master queue from stack/bootstrap.e2e.yaml, first seeded so its id is stable. */
    masterQueue: "Graveboards Queue",
    masterQueueId: 1,
};
