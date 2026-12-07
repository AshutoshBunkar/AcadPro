import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { ApiError } from "./ApiError.js";

export const hostedMedia = () => process.env.MEDIA_STORAGE === "supabase";
const limit = 40_000_000;
const types = ["video/mp4", "video/webm"];
const base = () => new URL("/storage/v1/", process.env.SUPABASE_URL);
const objectPath = id => encodeURIComponent(process.env.SUPABASE_LECTURE_BUCKET) + "/" + id;

async function storage(path, options = {}) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const response = await fetch(new URL(path, base()), {
    ...options, redirect: "error", signal: AbortSignal.timeout(15000),
    headers: { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}),
      "Content-Type": "application/json", ...options.headers },
  });
  if (!response.ok) throw new ApiError(502, "Private lecture storage is unavailable.");
  return response;
}

function signedUrl(path) {
  const url = new URL(path.startsWith("/storage/v1/") ? path : path.replace(/^\//, ""), base());
  if (url.origin !== base().origin) throw new ApiError(502, "Invalid storage response.");
  return url.href;
}

export async function reserveUpload(req, res) {
  const { size, mediaType, topicId } = req.body;
  if (!hostedMedia()) throw new ApiError(404, "Direct upload is disabled.");
  if (!Number.isSafeInteger(size) || size < 1 || size > limit || !types.includes(mediaType))
    throw new ApiError(400, "Choose an MP4 or WebM under 40 MB.");
  const id = new mongoose.Types.ObjectId().toString();
  const claims = { id, owner: String(req.user._id), offering: String(req.offering._id), topicId, size, mediaType };
  const ticket = jwt.sign(claims, process.env.JWT_SECRET, { audience: "lecture-upload", expiresIn: "2h" });
  const result = await storage("object/upload/sign/" + objectPath(id), { method: "POST", body: "{}" });
  res.set("Cache-Control", "no-store").json({ ticket, url: signedUrl((await result.json()).url) });
}

export async function verifyUpload(req) {
  let claims;
  try { claims = jwt.verify(req.body.ticket, process.env.JWT_SECRET, { audience: "lecture-upload", algorithms: ["HS256"] }); }
  catch { throw new ApiError(400, "The upload session expired. Choose the file again."); }
  if (claims.owner !== String(req.user._id) || claims.offering !== String(req.offering._id) || claims.topicId !== req.body.topicId)
    throw new ApiError(403, "This upload belongs to another course or account.");
  const resp = await storage("object/authenticated/" + objectPath(claims.id), { headers: { Range: "bytes=0-0" } });
  const size = resp.status === 206 ? resp.headers.get("content-range")?.split("/")[1] : resp.headers.get("content-length");
  await resp.body?.cancel();
  if (Number(size) !== claims.size || resp.headers.get("content-type")?.split(";")[0] !== claims.mediaType)
    throw new ApiError(400, "Stored video does not match the selected file.");
  return claims;
}

export async function playbackUrl(id) {
  const resp = await storage("object/sign/" + objectPath(id), { method: "POST", body: JSON.stringify({ expiresIn: 600 }) });
  return signedUrl((await resp.json()).signedURL);
}

export async function deleteRecording(id) {
  await storage("object/" + encodeURIComponent(process.env.SUPABASE_LECTURE_BUCKET), {
    method: "DELETE", body: JSON.stringify({ prefixes: [String(id)] }),
  });
}
