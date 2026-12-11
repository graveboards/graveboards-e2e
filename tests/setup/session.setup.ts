import {mkdir, writeFile} from "node:fs/promises";
import {dirname} from "node:path";

import {expect, test as setup} from "@playwright/test";

import {env} from "../../utils/env";
import {mintBackendToken, storageState} from "../../utils/session";

// A wrong SESSION_SECRET or JWT_SECRET_KEY would otherwise surface as forty unrelated
// redirects to /home, so the credentials are checked before the state files are written.
setup("the minted credentials authenticate", async ({request}) => {
    const response = await request.get(`${env.apiURL}/users/${env.userID}`, {
        headers: {Authorization: `Bearer ${await mintBackendToken(env.userID)}`},
    });

    expect(response.status(), "minted bearer token rejected").toBe(200);
});

const write = async (userID: string, path: string) => {
    await mkdir(dirname(path), {recursive: true});
    await writeFile(path, JSON.stringify(await storageState(userID), null, 2));
};

setup("write non-admin storage state", async () => {
    await write(env.userID, ".auth/user.json");
});

setup("write admin storage state", async () => {
    await write(env.adminID, ".auth/admin.json");
});
