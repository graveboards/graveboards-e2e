import type {Locator, Page} from "@playwright/test";

/** The search page: scope tabs, the topbar query, and the result list. */
export class SearchPage {
    readonly cards: Locator;
    readonly searchInput: Locator;
    readonly emptyState: Locator;

    constructor(private readonly page: Page) {
        this.cards = page.getByRole("article");
        this.searchInput = page.getByRole("searchbox", {name: "Search"});
        this.emptyState = page.getByText("No results found");
    }

    async open(params: {q?: string; scope?: string} = {}) {
        const query = new URLSearchParams();

        if (params.scope) query.set("scope", params.scope);
        if (params.q) query.set("q", params.q);

        await this.page.goto(`/search?${query}`);
    }

    scopeTab(name: string): Locator {
        return this.page
            .getByRole("navigation", {name: "Search scopes"})
            .getByRole("button", {name, exact: true});
    }

    card(name: string): Locator {
        return this.page.getByRole("article", {name});
    }

    async cardNames(): Promise<string[]> {
        return this.cards.evaluateAll(cards => cards.map(card => card.getAttribute("aria-label") ?? ""));
    }

    /** Scrolls the list toward the next page. */
    async scrollDown() {
        await this.page.mouse.wheel(0, 6000);
    }

    async openFilters(): Promise<SearchFilters> {
        await this.page.getByRole("button", {name: /^Search filters/}).click();

        return new SearchFilters(this.page.getByRole("dialog"));
    }
}

/** The filter popover, scoped to its dialog. */
export class SearchFilters {
    constructor(private readonly panel: Locator) {}

    async expandGroup(name: string) {
        await this.panel.getByRole("button", {name, exact: true}).click();
    }

    status(value: string): Locator {
        return this.panel.getByRole("checkbox", {name: `Status: ${value}`});
    }

    bpmMinimum(): Locator {
        return this.panel.getByRole("spinbutton", {name: "BPM minimum value"});
    }

    applied(): Locator {
        return this.panel.getByRole("status");
    }

    async apply() {
        await this.panel.getByRole("button", {name: "Apply"}).click();
    }

    async clear() {
        await this.panel.getByRole("button", {name: "Clear filters"}).click();
    }
}
