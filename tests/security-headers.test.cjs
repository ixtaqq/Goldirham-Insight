const assert = require("node:assert/strict");
const { test } = require("node:test");

async function policy(vercelEnv) {
  const previous = process.env.VERCEL_ENV;
  if (vercelEnv === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = vercelEnv;
  try {
    const { default: config } = await import(`../next.config.mjs?env=${vercelEnv}`);
    const [{ headers }] = await config.headers();
    return headers.find((header) => header.key === "Content-Security-Policy").value;
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = previous;
  }
}

test("production and local builds allow no external hosts", async () => {
  for (const env of ["production", undefined]) {
    const value = await policy(env);
    assert.doesNotMatch(value, /https?:|wss?:/, String(env));
    assert.match(value, /frame-src 'none'/, String(env));
  }
});

test("preview builds allow the Vercel Toolbar and keep the base restrictions", async () => {
  const value = await policy("preview");
  for (const source of [/script-src [^;]*https:\/\/vercel\.live/, /connect-src [^;]*wss:\/\/ws-us3\.pusher\.com/, /frame-src https:\/\/vercel\.live/]) assert.match(value, source);
  assert.match(value, /default-src 'self'.*object-src 'none'.*frame-ancestors 'none'/);
});
