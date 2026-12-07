import cookieParser from "cookie-parser";
import { publicOrigin } from "./utils/config.js";
import { protectBrowserWrites } from "./utils/browserSession.js";
import dotenv from "dotenv";
dotenv.config({ path: "./Backend/.env" });
dotenv.config();
import express from "express";
import { randomUUID } from "node:crypto";
import { accessSync } from "node:fs";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { verifyJWT } from "./middlewares/authmiddleware.js";
import { authorize } from "./middlewares/rolemiddleware.js";


import accountRoutes from "./routes/accountRoutes.js";
import studentRoute from "./routes/studentRoutes.js";
import facultyRoute from "./routes/facultyRoutes.js";
import adminRoute from "./routes/adminRoutes.js"; 
import subjectRoute from "./routes/subjectRoutes.js";
import topicRoute from "./routes/topicRoutes.js";
import lectureRoute from "./routes/lectureRoutes.js";
import commentRoute from "./routes/commentRoutes.js";
import notificationRoute from "./routes/notificationRoutes.js";


import { errorHandler } from './middlewares/errorHandler.js';
import cors from "cors";



const app = express();

app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS || 0));
app.use((req, res, next) => {
  req.requestId = randomUUID();
  res.set("X-Request-ID", req.requestId);
  next();
});
app.use(cors({ origin: publicOrigin(), credentials: true, exposedHeaders: ["X-Request-ID"] }));
app.use(cookieParser());
app.use(protectBrowserWrites);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", async (_req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    if (mongoose.connection.readyState !== 1) return res.sendStatus(503);
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 1500 });
    return res.json({ status: "ready" });
  } catch {
    return res.sendStatus(503);
  }
});

if (process.env.RENDER === "true") {
  const dist = fileURLToPath(new URL("../Frontend/dist/", import.meta.url));
  const index = fileURLToPath(new URL("../Frontend/dist/index.html", import.meta.url));
  accessSync(index);
  app.use(express.static(dist, { index: false, redirect: false }));
  const pages = [
    "/", "/login", "/signup", "/activate", "/dashboard", "/student/profile",
    "/faculty/dashboard", "/faculty/lectures", "/faculty/profile", "/faculty/upload",
    "/admin/dashboard", "/admin/profile", "/subjects/:id/topics", "/topics/:id/lectures",
    "/lectures/:id", ...["signup", "reset", "confirm", "invite", "email"].map(p => "/account/" + p),
  ];
  app.get(pages, (req, res, next) => {
    res.vary("Accept").vary("X-AcadPro-Client");
    if (req.get("X-AcadPro-Client") || !req.get("Accept")?.includes("text/html")) return next();
    res.set("Cache-Control", "no-cache").sendFile(index);
  });
}


if (process.env.APP_ENV === "staging") {
  app.post(["/student/signup", "/faculty/signup", "/account/:purpose/request"], verifyJWT, authorize("admin"));
}
app.use("/account", accountRoutes);
app.use('/student',studentRoute);

app.use('/faculty' , facultyRoute);

app.use("/admin" , adminRoute);

app.use("/subject" , subjectRoute);

app.use("/topic" , topicRoute);

app.use("/lecture" , lectureRoute);

app.use("/comment" , commentRoute);

app.use("/notifications", notificationRoute);
app.use("/api/notifications", notificationRoute);

app.use(errorHandler);



export default app;
