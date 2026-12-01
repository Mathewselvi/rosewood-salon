// =====================================================================
// Online version of JSON Server, for Vercel.
//
// On a computer we use JSON Server, which saves everything in db.json.
// Vercel cannot save files (its servers forget every change), so online
// the data is kept in an Upstash Redis database instead. This function
// answers the same URLs as JSON Server, so the React app works the same:
//   GET    /api/services            GET /api/bookings?userId=2
//   GET    /api/services/1          POST /api/bookings
//   PUT    /api/services/1          PATCH /api/bookings/1
//   DELETE /api/services/1
// vercel.json sends every /api/... request here as ?_path=services/1
// (it uses "(.*)" and "$1", because a named ":path*" makes Vercel add an
// extra ?path=... to the URL, which would be read as a filter)
//
// How the data is stored in Redis:
//   rosewood:bookings      a hash: one entry per booking (id -> booking as JSON)
//   rosewood:ids:bookings  a counter for the next new id (Redis INCR)
// Every save touches only its own item, so two people saving at the same
// moment can never overwrite each other's booking or account.
//
// No npm packages: Redis is called with fetch() through its REST API.
// =====================================================================

const seed = require("../server/db.json"); // starting data, used only the very first time
const COLLECTIONS = Object.keys(seed); // users, services, stylists, bookings, reviews
const PREFIX = "rosewood:"; // munnar-stays uses its own prefix in the same database

// Vercel adds these when the Upstash Redis database is connected to the project
const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

// Send one Redis command, e.g. ["HGET", "rosewood:services", "1"]
async function redis(command) {
  const response = await fetch(REDIS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    body: JSON.stringify(command),
  });
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

// Send many commands in one trip (used once, to copy the starting data)
async function pipeline(commands) {
  const response = await fetch(`${REDIS_URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    body: JSON.stringify(commands),
  });
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error(data.error || "Redis pipeline error");
  const failed = data.find((r) => r.error);
  if (failed) throw new Error(failed.error);
  return data.map((r) => r.result);
}

// First run only: copy the starting data into Redis.
// Uses the older online data ("rosewood:db") if it exists, so nothing saved before is lost.
let ready = false;
async function setup() {
  if (ready) return;
  if (await redis(["GET", PREFIX + "ready"])) {
    ready = true;
    return;
  }
  const old = await redis(["GET", PREFIX + "db"]);
  const start = old ? JSON.parse(old) : seed;
  const commands = [];
  for (const name of COLLECTIONS) {
    const items = start[name] || [];
    // HSETNX / SET NX only write when the item or counter is not there yet
    for (const item of items) commands.push(["HSETNX", PREFIX + name, String(item.id), JSON.stringify(item)]);
    const maxId = items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
    commands.push(["SET", PREFIX + "ids:" + name, String(maxId), "NX"]);
  }
  commands.push(["SET", PREFIX + "ready", "1"]);
  await pipeline(commands);
  ready = true;
}

const getAll = async (name) =>
  (await redis(["HVALS", PREFIX + name])).map((text) => JSON.parse(text)).sort((a, b) => Number(a.id) - Number(b.id));

const getOne = async (name, id) => {
  const text = await redis(["HGET", PREFIX + name, String(id)]);
  return text ? JSON.parse(text) : null;
};

const saveOne = (name, item) => redis(["HSET", PREFIX + name, String(item.id), JSON.stringify(item)]);

// Never send passwords to the browser
const hidePassword = (name, item) => {
  if (name !== "users") return item;
  const { password, ...safeUser } = item;
  return safeUser;
};

const send = (res, status, data) => res.status(status).json(data);

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store"); // always fresh data

  if (!REDIS_URL || !REDIS_TOKEN) {
    return send(res, 500, { error: "Database is not connected. Add Upstash Redis to the Vercel project." });
  }

  try {
    const url = new URL(req.url, "http://localhost");
    const [name, id, extra] = (url.searchParams.get("_path") || "").split("/").filter(Boolean);
    if (!COLLECTIONS.includes(name) || extra) return send(res, 404, {});

    await setup();
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

    switch (req.method) {
      case "GET": {
        if (id) {
          const item = await getOne(name, id);
          return item ? send(res, 200, hidePassword(name, item)) : send(res, 404, {});
        }
        // ?userId=2&date=2026-12-05 -> keep items where every field matches (compared as text, like JSON Server)
        // words starting with _ are settings, not filters (same rule as JSON Server)
        const filters = [...url.searchParams.entries()].filter(([key]) => !key.startsWith("_"));
        const result = (await getAll(name)).filter((item) => filters.every(([key, value]) => String(item[key]) === value));
        return send(res, 200, result.map((item) => hidePassword(name, item)));
      }
      case "POST": {
        if (id) return send(res, 404, {});
        const newId = await redis(["INCR", PREFIX + "ids:" + name]); // Redis gives every new item its own number
        const newItem = { ...body, id: newId };
        await saveOne(name, newItem);
        return send(res, 201, hidePassword(name, newItem));
      }
      case "PUT":
      case "PATCH": {
        const old = id ? await getOne(name, id) : null;
        if (!old) return send(res, 404, {});
        // PUT replaces the whole item, PATCH changes only the fields sent
        const updated = req.method === "PUT" ? { ...body, id: old.id } : { ...old, ...body, id: old.id };
        await saveOne(name, updated);
        return send(res, 200, hidePassword(name, updated));
      }
      case "DELETE": {
        // only this item: bookings and reviews of a deleted service are kept
        const removed = id ? await redis(["HDEL", PREFIX + name, String(id)]) : 0;
        return removed ? send(res, 200, {}) : send(res, 404, {});
      }
      default:
        return send(res, 405, { error: "Method not allowed" });
    }
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: "Server error" });
  }
};
