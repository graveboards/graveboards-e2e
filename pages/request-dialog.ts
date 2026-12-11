import type {Locator, Page} from "@playwright/test";

/** The "Request a Map" dialog, opened from the topbar. */
export class RequestDialog {
    readonly dialog: Locator;
    readonly linkInput: Locator;
    readonly submit: Locator;
    readonly blockAlert: Locator;

    constructor(private readonly page: Page) {
        this.dialog = page.getByRole("dialog", {name: "Request a Map"});
        this.linkInput = this.dialog.getByLabel("Beatmapset Link");
        this.submit = this.dialog.getByRole("button", {name: /^Request/});
        this.blockAlert = this.dialog.getByRole("alert");
    }

    async open() {
        await this.page.goto("/home");
        await this.page.getByRole("button", {name: "Request a Map"}).click();
        await this.dialog.waitFor();
    }

    async enterBeatmapset(id: number | string) {
        await this.linkInput.fill(`https://osu.ppy.sh/beatmapsets/${id}`);
    }
}
