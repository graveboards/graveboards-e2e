import type {Locator, Page} from "@playwright/test";

/** The queues list and its create dialog. */
export class QueuesPage {
    readonly cards: Locator;
    readonly createButton: Locator;

    constructor(private readonly page: Page) {
        this.cards = page.getByRole("article");
        this.createButton = page.getByRole("button", {name: "Create a queue"});
    }

    async open() {
        await this.page.goto("/queues");
    }

    card(name: string): Locator {
        return this.page.getByRole("article", {name, exact: true});
    }

    openLink(name: string): Locator {
        return this.page.getByRole("link", {name: `Open queue ${name}`});
    }

    manageLink(name: string): Locator {
        return this.page.getByRole("link", {name: `Manage queue ${name}`});
    }

    /** Narrows the list to the queues whose name matches. */
    async search(name: string) {
        await this.page.getByRole("button", {name: "Open resource search"}).click();
        await this.page.getByRole("textbox", {name: "Search resources"}).fill(name);
    }

    /** Fills and submits the create dialog; the dialog is already open. */
    async fillCreateForm({ownerID, name, description}: {ownerID: string; name: string; description: string}) {
        const dialog = this.page.getByRole("dialog");

        await dialog.getByLabel("User ID").fill(ownerID);
        await dialog.getByLabel("Queue Name").fill(name);
        await dialog.getByLabel("Description").fill(description);
        await dialog.getByRole("button", {name: "Create"}).click();
    }
}

/** A single queue's page. */
export class QueuePage {
    constructor(private readonly page: Page) {}

    async open(id: number) {
        await this.page.goto(`/queues/${id}`);
    }

    manageButton(): Locator {
        return this.page.getByRole("link", {name: "Manage Queue"});
    }

    async openManage() {
        await this.page.goto(this.page.url().replace(/\/$/, "") + "/manage");
    }
}
