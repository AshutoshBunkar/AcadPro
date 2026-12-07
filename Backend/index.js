import { publicOrigin } from "./utils/config.js";
import { mailProvider } from "./utils/challenges.js";
import http from "http";
import app from "./app.js";

import mongoose from "mongoose";
import { validateConfig } from "./utils/config.js";
import { configureAdmin } from "./utils/fixedAdmin.js";
import { seedHostedDemo } from "./scripts/seedHostedDemo.js";
validateConfig();
await mongoose.connect(process.env.MONGO_DB_URL);
await seedHostedDemo();
await configureAdmin();
const port = process.env.PORT || 10000;

const server = http.createServer(app);

server.listen(port, process.env.RENDER === "true" ? "0.0.0.0" : undefined, () => {
  console.info("acadpro_ready", { port: server.address().port, database: mongoose.connection.name, browserOrigin: publicOrigin(), mailProvider: mailProvider() });
  if (process.env.APP_ENV === "staging" && process.env.VERIFY_HOSTED_DEMO === "true") {
    import("./scripts/verifyHostedDemo.js")
      .then(({ verifyHostedDemo }) => verifyHostedDemo(server.address().port))
      .catch(error => console.error("acadpro_demo_verification_failed", error.message));
  }
});
