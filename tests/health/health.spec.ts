import {expect, test} from "@playwright/test";

test.describe("health", () => {
    test("the frontend health endpoint reports ok", async ({request}) => {
        const response = await request.get("/api/health");

        expect(response.status()).toBe(200);
        expect(await response.json()).toEqual({status: "ok"});
    });

    test("the api proxy reaches a healthy backend", async ({request}) => {
        const response = await request.get("/api/v1/health");

        expect(response.status()).toBe(200);

        const body = await response.json() as {status: string; checks: Record<string, {status: string}>};

        expect(body.status).toBe("healthy");
        expect(body.checks.database.status).toBe("ok");
        expect(body.checks.redis.status).toBe("ok");
    });
});
