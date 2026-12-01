// Deploy-ready JSON Server (same steps taught in class)

// 1. import json-server package
const jsonServer = require("json-server");

// 2. create server for running json file
const server = jsonServer.create();

// 3. set up the router for the json file
// foreignKeySuffix: by default JSON Server treats every field ending in "Id" (serviceId,
// userId...) as a link, and DELETE /services/1 would also delete every booking and review
// of that service. "_id" matches none of our fields, so deleting a service keeps its bookings.
const router = jsonServer.router("db.json", { foreignKeySuffix: "_id" });

// 4. default middlewares (logger, CORS, static, no-cache)
const middlewares = jsonServer.defaults();

// 5. port number (Render/Railway give PORT through env)
const PORT = process.env.PORT || 3000;

// 6. use middlewares + body parser (parse JSON before router)
server.use(middlewares);
server.use(jsonServer.bodyParser);

// 7. use router in the server app
server.use(router);

// 8. run the server app
const app = server.listen(PORT, () => {
  console.log(`Rosewood Salon JSON Server running on port ${PORT}`);
});

// 9. clear message instead of a long error when the port is already taken
app.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.log(`Port ${PORT} is already in use. The server is probably already running in another terminal.`);
    process.exit(1);
  }
  throw err;
});
