import {expect, type APIRequestContext} from "@playwright/test";

import {corpus} from "./corpus";
import {env} from "../utils/env";
import {mintBackendToken} from "../utils/session";

const asUser = async (userID: string) => ({Authorization: `Bearer ${await mintBackendToken(userID)}`});

/** Creates a queue through the API as an admin and returns its id. */
export const createQueue = async (
    request: APIRequestContext,
    {name, ownerID, visibility = 0}: {name: string; ownerID: string; visibility?: number},
): Promise<number> => {
    const created = await request.post(`${env.apiURL}/queues`, {
        headers: await asUser(env.adminID),
        data: {name, user_id: Number(ownerID), description: `${name} fixture`, visibility},
    });

    expect(created.status(), `create queue ${name}`).toBe(201);

    return findQueueId(request, name);
};

/** Looks a queue up by name, for setups that create it through the UI. */
export const findQueueId = async (request: APIRequestContext, name: string): Promise<number> => {
    const found = await request.get(`${env.apiURL}/queues`, {
        headers: await asUser(env.adminID),
        params: {"filters[name][eq]": name},
    });

    expect(found.ok(), `look up queue ${name}`).toBe(true);

    const [queue] = await found.json() as Array<{id: number}>;

    expect(queue?.id, `queue ${name} exists`).toBeDefined();

    return queue.id;
};

/** The id of a request for a beatmapset, optionally scoped to one queue. */
export const findRequestId = async (
    request: APIRequestContext,
    {beatmapsetID, queueID}: {beatmapsetID: number; queueID?: number},
): Promise<number | null> => {
    const params: Record<string, string> = {"filters[beatmapset_id][eq]": String(beatmapsetID)};

    if (queueID !== undefined) params["filters[queue_id][eq]"] = String(queueID);

    const found = await request.get(`${env.apiURL}/requests`, {
        headers: await asUser(env.adminID),
        params,
    });

    // A missing request is a null result; anything else is a broken teardown path.
    expect(found.ok(), `list requests for beatmapset ${beatmapsetID}`).toBe(true);

    const [row] = await found.json() as Array<{id: number}>;

    return row?.id ?? null;
};

export const deleteRequest = async (request: APIRequestContext, id: number): Promise<void> => {
    const response = await request.delete(`${env.apiURL}/requests/${id}`, {
        headers: await asUser(env.adminID),
    });

    expect([200, 204, 404], `delete request ${id}`).toContain(response.status());
};

/** Removes a queue and, by cascade, its rules and requests. */
export const deleteQueue = async (request: APIRequestContext, id: number): Promise<void> => {
    const response = await request.delete(`${env.apiURL}/queues/${id}`, {
        headers: await asUser(env.adminID),
    });

    expect([200, 204, 404], `delete queue ${id}`).toContain(response.status());
};

/** A name unique to this worker and test, so parallel runs cannot collide. */
export const fixtureName = (label: string, workerIndex: number): string =>
    `E2E ${label} w${workerIndex} ${Math.random().toString(16).slice(2, 8)}`;

/**
 * A graveyard beatmapset the master queue has not seen yet.
 *
 * The seeder generates requests for random beatmapsets on every run, so a pinned id can
 * already be requested in the queue the dialog preselects. Choosing at runtime keeps the
 * submission specs independent of that.
 */
export const pickRequestableBeatmapset = async (
    request: APIRequestContext,
): Promise<{id: number; title: string}> => {
    const headers = await asUser(env.adminID);

    const listed = await request.get(`${env.apiURL}/beatmapsets/listings`, {
        headers,
        params: {limit: 100, "filters[status][eq]": "graveyard"},
    });

    expect(listed.ok(), "list graveyard beatmapsets").toBe(true);

    const beatmapsets = await listed.json() as Array<{beatmapset_id: number; title: string}>;

    const taken = await request.get(`${env.apiURL}/requests`, {
        headers,
        params: {limit: 100, "filters[queue_id][eq]": corpus.masterQueueId},
    });

    expect(taken.ok(), "list requests in the master queue").toBe(true);

    const occupied = new Set(
        (await taken.json() as Array<{beatmapset_id: number}>).map(row => row.beatmapset_id),
    );
    const candidate = beatmapsets.find(beatmapset => !occupied.has(beatmapset.beatmapset_id));

    expect(candidate, "a graveyard beatmapset the master queue has not seen").toBeDefined();

    return {id: candidate!.beatmapset_id, title: candidate!.title};
};
