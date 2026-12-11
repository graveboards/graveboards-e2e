const required = (name: string): string => {
    const value = process.env[name];

    if (!value) {
        throw new Error(`${name} is not set. Copy .env.example to .env and run stack/up.sh.`);
    }

    return value;
};

export const env = {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    apiURL: process.env.API_URL ?? "http://localhost:8000/api/v1",
    sessionSecret: required("SESSION_SECRET"),
    jwtSecret: required("JWT_SECRET_KEY"),
    issuer: process.env.BACKEND_ISSUER ?? process.env.BASE_URL ?? "http://localhost:3000",
    userID: required("TEST_USER_ID"),
    adminID: required("TEST_ADMIN_ID"),
};
