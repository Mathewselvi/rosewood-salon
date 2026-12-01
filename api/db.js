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
// No npm packages: Redis is called with fetch() through its REST API.
// =====================================================================

const seed = require("../server/db.json"); // starting data, used only the first time

// Vercel adds these when the Upstash Redis database is connected to the project
const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const DB_KEY = "rosewood:db"; // the whole database is stored as one JSON text

// Send one Redis command, e.g. ["GET", "rosewood:db"]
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

// Read the database (first time: copy db.json into Redis)
async function loadDb() {
  const saved = await redis(["GET", DB_KEY]);
  if (saved) return JSON.parse(saved);
  await redis(["SET", DB_KEY, JSON.stringify(seed)]);
  return JSON.parse(JSON.stringify(seed));
}

const saveDb = (db) => redis(["SET", DB_KEY, JSON.stringify(db)]);

// Never send passwords to the browser
const hidePassword = (name, item) => {
  if (name !== "users") return item;
  const { password, ...safeUser } = item;
  return safeUser;
};

// Next id = biggest id + 1 (same as JSON Server)
const nextId = (list) => list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;

const send = (res, status, data) => res.status(status).json(data);

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store"); // always fresh data

  if (!REDIS_URL || !REDIS_TOKEN) {
    return send(res, 500, { error: "Database is not connected. Add Upstash Redis to the Vercel project." });
  }

  try {
    const url = new URL(req.url, "http://localhost");
    const [name, id, extra] = (url.searchParams.get("_path") || "").split("/").filter(Boolean);
    url.searchParams.delete("_path");

    const db = await loadDb();
    const list = db[name];
    if (!Array.isArray(list) || extra) return send(res, 404, {});

    const index = id ? list.findIndex((item) => String(item.id) === String(id)) : -1;
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

    switch (req.method) {
      case "GET": {
        if (id) return index === -1 ? send(res, 404, {}) : send(res, 200, hidePassword(name, list[index]));
        // ?userId=2&date=2026-12-05 -> keep items where every field matches (compared as text, like JSON Server)
        // words starting with _ are settings, not filters (same rule as JSON Server)
        const filters = [...url.searchParams.entries()].filter(([key]) => !key.startsWith("_"));
        const result = list.filter((item) => filters.every(([key, value]) => String(item[key]) === value));
        return send(res, 200, result.map((item) => hidePassword(name, item)));
      }
      case "POST": {
        if (id) return send(res, 404, {});
        const newItem = { ...body, id: nextId(list) };
        list.push(newItem);
        await saveDb(db);
        return send(res, 201, hidePassword(name, newItem));
      }
      case "PUT":
      case "PATCH": {
        if (index === -1) return send(res, 404, {});
        // PUT replaces the whole item, PATCH changes only the fields sent
        list[index] = req.method === "PUT" ? { ...body, id: list[index].id } : { ...list[index], ...body, id: list[index].id };
        await saveDb(db);
        return send(res, 200, hidePassword(name, list[index]));
      }
      case "DELETE": {
        if (index === -1) return send(res, 404, {});
        list.splice(index, 1); // only this item: bookings and reviews of a deleted service are kept
        await saveDb(db);
        return send(res, 200, {});
      }
      default:
        return send(res, 405, { error: "Method not allowed" });
    }
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: "Server error" });
  }
};
