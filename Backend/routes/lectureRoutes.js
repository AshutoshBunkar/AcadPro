import { receiveLecture, cleanupUpload } from "../middlewares/lectureUpload.js";
import express from "express";
import { hostedMedia, reserveUpload } from "../utils/privateStorage.js";
import {
  streamLecture, shareReference, getLectures,
  getSingleLecture,
  uploadLecture,
  getFacultyUploadedLectures,
  deleteLecture,
} from "../controllers/lecturecontroller.js";
import { verifyJWT } from "../middlewares/authmiddleware.js";
import { authorize } from "../middlewares/rolemiddleware.js";
import { checkTeachingAssignment } from "../middlewares/teachingassignmentmiddleware.js";

const Router = express.Router();

Router.get("/my-lectures", verifyJWT, authorize("faculty"), getFacultyUploadedLectures);

Router.get("/topic/:topicId", verifyJWT, getLectures);

Router.get("/:lectureId/media", verifyJWT, streamLecture);
Router.put("/:lectureId/reference", verifyJWT, authorize("admin"), shareReference);
Router.get("/:lectureId", verifyJWT, getSingleLecture);

Router.post("/upload-session", verifyJWT, authorize("faculty"), checkTeachingAssignment, reserveUpload);
Router.post("/upload", verifyJWT, authorize("faculty"), (req, res, next) => {
  if (!hostedMedia()) return receiveLecture(req, res, next);
  if (!req.is("application/json")) return res.status(415).json({ message: "Use a direct video upload session." });
  next();
}, cleanupUpload, checkTeachingAssignment, uploadLecture);

Router.delete("/:lectureId", verifyJWT, authorize("faculty", "admin"), deleteLecture);

export default Router;
