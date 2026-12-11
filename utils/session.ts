import type {Cookie} from "@playwright/test";
import {SignJWT} from "jose";

import {env} from "./env";

const DAY = 24 * 60 * 60;

const key = (secret: string) => new TextEncoder().encode(secret);

export type SessionOptions = {
    /** Lifetime of the bearer token claim. */
    tokenExpiresInSeconds?: number;
    /** Lifetime of the session cookie claim and of the cookie itself. */
    cookieExpiresInSeconds?: number;
    /** Override the issuer, to prove the backend rejects a foreign one. */
    issuer?: string;
    /** Override the signing key, to prove the backend rejects a foreign signature. */
    secret?: string;
};

/**
 * The backend accepts a bearer JWT signed with JWT_SECRET_KEY whose issuer is its
 * own BASE_URL. Minting one here means tests exercise the real authorization path
 * instead of the dev-identity fallback.
 */
export const mintBackendToken = async (userID: string, options: SessionOptions = {}): Promise<string> => {
    const now = Math.floor(Date.now() / 1000);
    const exp = now + (options.tokenExpiresInSeconds ?? DAY);

    return new SignJWT({iss: options.issuer ?? env.issuer, iat: now, exp})
        .setProtectedHeader({alg: "HS256"})
        .setSubject(userID)
        .sign(key(options.secret ?? env.jwtSecret));
};

/**
 * The frontend's `session` cookie is an HS256 JWT carrying `userId` and the backend
 * token. `userId` drives server-side rendering; `token` is forwarded to the API.
 */
export const mintSessionCookie = async (userID: string, options: SessionOptions = {}): Promise<Cookie> => {
    const now = Math.floor(Date.now() / 1000);
    const exp = now + (options.cookieExpiresInSeconds ?? DAY);

    const value = await new SignJWT({
        userId: userID,
        token: await mintBackendToken(userID, options),
    })
        .setProtectedHeader({alg: "HS256"})
        .setSubject(userID)
        .setIssuedAt(now)
        .setExpirationTime(exp)
        .sign(key(env.sessionSecret));

    return {
        name: "session",
        value,
        domain: new URL(env.baseURL).hostname,
        path: "/",
        expires: exp,
        httpOnly: true,
        // The app sets `secure`, but the suite talks to http://localhost; injecting
        // the cookie ourselves keeps us independent of that.
        secure: false,
        sameSite: "Lax",
    };
};

export const storageState = async (userID: string, options: SessionOptions = {}) => ({
    cookies: [await mintSessionCookie(userID, options)],
    origins: [],
});
