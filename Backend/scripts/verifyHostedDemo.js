import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Lecture } from "../models/Lecture.js";
import { Subject } from "../models/Subject.js";
import { Topic } from "../models/Topic.js";
import { TeachingAssignment } from "../models/TeachingAssignment.js";

// Exercise the deployed API before reporting the staging demo as verified.
export async function verifyHostedDemo(port) {
  const base = "http://127.0.0.1:" + port;
  async function request(path, body, token, expected = 200, extra = {}) {
    const response = await fetch(base + path, {
      method: body ? "POST" : "GET", body: body ? JSON.stringify(body) : undefined,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...extra },
      redirect: "manual", signal: AbortSignal.timeout(20000),
    });
    assert.equal(response.status, expected, path + " returned " + response.status);
    return response;
  }
  async function login(role, email, password) {
    const res = await request("/" + role + "/login", { email, password });
    return (await res.json()).data.token;
  }
  const ready = await request("/health");
  assert.equal((await ready.json()).status, "ready");
  const page = await request("/login", null, null, 200, { Accept: "text/html" });
  assert.match(await page.text(), /id="root"/);
  await request("/account/reset/request", {}, null, 401);
  await login("admin", process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
  const student = await login("student", "student@example.test", process.env.DEMO_STUDENT_PASSWORD);
  const faculty = await login("faculty", "faculty@example.test", process.env.DEMO_FACULTY_PASSWORD);
  const course = await Subject.findOne({ code: "CS101" }).orFail();
  const topic = await Topic.findOne({ subjectId: course._id }).orFail();
  const offering = await TeachingAssignment.findOne({ subjectId: course._id }).orFail();
  const fields = { topicId: String(topic._id), offeringId: String(offering._id), title: "Your first program" };
  let lecture = await Lecture.findOne({ topicId: topic._id, title: fields.title });
  if (!lecture) {
    const video = await readFile(new URL("./cs101-intro.webm", import.meta.url));
    const reserved = await request("/lecture/upload-session", { ...fields, size: video.length, mediaType: "video/webm" }, faculty);
    const { url, ticket } = await reserved.json();
    const put = await fetch(url, { method: "PUT", headers: { "Content-Type": "video/webm" }, body: video, signal: AbortSignal.timeout(30000) });
    assert.ok(put.ok, "Signed upload returned " + put.status);
    const saved = await request("/lecture/upload", { ...fields, ticket }, faculty, 201);
    lecture = (await saved.json()).data;
  }
  const path = "/lecture/" + lecture._id + "/media";
  await request(path, null, null, 401);
  const signed = await request(path, null, student, 307);
  const range = await fetch(signed.headers.get("location"), { headers: { Range: "bytes=0-3" }, signal: AbortSignal.timeout(15000) });
  assert.equal(range.status, 206);
  assert.equal(Buffer.from(await range.arrayBuffer()).toString("hex"), "1a45dfa3");
  console.info("acadpro_demo_verified", { roles: 3, privatePlayback: true, byteRanges: true });
}
