import {expect, test, type APIRequestContext} from "@playwright/test";

import {createQueue, deleteQueue, fixtureName} from "../../fixtures/api";
import {env} from "../../utils/env";
import {mintBackendToken} from "../../utils/session";

const bearer = async (userID: string, options = {}) => ({
    Authorization: `Bearer ${await mintBackendToken(userID, options)}`,
});

// The UI reflects the frontend's own copy of the permission rules, so these call the
// API directly. Without them, dropping a backend guard would leave the suite green.
test.describe("queue authorization", () => {
    let owned: number;
    let foreign: number;

    test.beforeEach(async ({request}) => {
        const worker = test.info().workerIndex;

        owned = await createQueue(request, {name: fixtureName("Auth Owned", worker), ownerID: env.userID});
        foreign = await createQueue(request, {name: fixtureName("Auth Foreign", worker), ownerID: env.adminID});
    });

    test.afterEach(async ({request}) => {
        await deleteQueue(request, owned);
        await deleteQueue(request, foreign);
    });

    test("a non-admin cannot create a queue", async ({request}) => {
        const response = await request.post(`${env.apiURL}/queues`, {
            headers: await bearer(env.userID),
            data: {user_id: Number(env.userID), name: fixtureName("Denied", test.info().workerIndex)},
        });

        expect(response.status()).toBe(403);
    });

    test("a non-admin cannot patch another owner's queue", async ({request}) => {
        const response = await request.patch(`${env.apiURL}/queues/${foreign}`, {
            headers: await bearer(env.userID),
            data: {name: "hijacked"},
        });

        expect(response.status()).toBe(403);
    });

    test("a non-admin cannot delete another owner's queue", async ({request}) => {
        const response = await request.delete(`${env.apiURL}/queues/${foreign}`, {
            headers: await bearer(env.userID),
        });

        expect(response.status()).toBe(403);
    });

    test("an owner can patch and delete their own queue", async ({request}) => {
        const patched = await request.patch(`${env.apiURL}/queues/${owned}`, {
            headers: await bearer(env.userID),
            data: {description: "Updated by the suite"},
        });

        expect(patched.status()).toBe(200);

        const deleted = await request.delete(`${env.apiURL}/queues/${owned}`, {
            headers: await bearer(env.userID),
        });

        expect(deleted.status()).toBe(200);
    });
});

test.describe("token validation", () => {
    const status = async (request: APIRequestContext, token?: string) => {
        const response = await request.get(`${env.apiURL}/queues`, {
            headers: token ? {Authorization: `Bearer ${token}`} : {},
        });

        return response.status();
    };

    test("a minted token is accepted", async ({request}) => {
        expect(await status(request, await mintBackendToken(env.userID))).toBe(200);
    });

    test("a token signed with another secret is rejected", async ({request}) => {
        const token = await mintBackendToken(env.userID, {secret: "not-the-backend-secret"});

        expect(await status(request, token)).toBe(401);
    });

    test("a token from another issuer is rejected", async ({request}) => {
        const token = await mintBackendToken(env.userID, {issuer: "http://not-graveboards.test"});

        expect(await status(request, token)).toBe(401);
    });

    test("an expired token is rejected", async ({request}) => {
        const token = await mintBackendToken(env.userID, {tokenExpiresInSeconds: -60});

        expect(await status(request, token)).toBe(401);
    });

    test("a missing token is rejected", async ({request}) => {
        expect(await status(request)).toBe(401);
    });
});
