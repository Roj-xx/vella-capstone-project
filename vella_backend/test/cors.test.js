const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const cors = require("cors");

const allowedOrigins = require("../src/config/corsOrigins");

test("CORS preflight allows the portal and local dev only", async (t) => {
    const app = express();
    app.use(cors({ origin: allowedOrigins }));
    const server = app.listen(0);
    t.after(() => server.close());

    const allows = async (origin) => {
        const res = await fetch(`http://127.0.0.1:${server.address().port}/`, {
            method: "OPTIONS",
            headers: {
                Origin: origin,
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "authorization,content-type",
            },
        });
        return res.headers.get("access-control-allow-origin") === origin;
    };

    for (const origin of [
        "https://vella-savinglives.com",
        "https://vella-capstone-project-git-x-y.vercel.app",
        "http://localhost:5173",
        "http://localhost:53124",
        "http://127.0.0.1:53124",
    ]) assert.equal(await allows(origin), true, origin);

    for (const origin of [
        "https://evil.example",
        "http://localhost.evil.example",
        "http://localhost:53124.evil.example",
        "http://evil-localhost:53124",
    ]) assert.equal(await allows(origin), false, origin);
});
