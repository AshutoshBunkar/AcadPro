import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { Faculty } from "../models/Faculty.js";
import { Student } from "../models/Student.js";
import { Subject } from "../models/Subject.js";
import { Topic } from "../models/Topic.js";
import { AcademicSession } from "../models/AcademicSession.js";
import { TeachingAssignment } from "../models/TeachingAssignment.js";
import { enrollInOfferings } from "../utils/enrollInOfferings.js";

// An opt-in, atomic first-run seed for the hosted synthetic database.
export async function seedHostedDemo() {
  const { DEMO_STUDENT_PASSWORD, DEMO_FACULTY_PASSWORD } = process.env;
  if (!DEMO_STUDENT_PASSWORD && !DEMO_FACULTY_PASSWORD) return;
  if (process.env.APP_ENV !== "staging" || mongoose.connection.name !== "acadpro_demo" ||
      ![DEMO_STUDENT_PASSWORD, DEMO_FACULTY_PASSWORD].every(p => p && p.length >= 16)) {
    throw Error("Hosted demo seed requires the isolated staging database and two strong passwords.");
  }

  const markers = mongoose.connection.collection("demo_setup");
  if (await markers.findOne({ _id: "college-v1" })) return;
  await mongoose.connection.transaction(async session => {
    if (await markers.findOne({ _id: "college-v1" }, { session })) return;
    if (await AcademicSession.exists({}).session(session) || await Faculty.exists({}).session(session) ||
        await Student.exists({}).session(session)) throw Error("Demo seed requires an empty academic dataset.");
    await markers.insertOne({ _id: "college-v1", createdAt: new Date() }, { session });
    const [faculty] = await Faculty.create([{ email: "faculty@example.test", name: "Ramesh Demo", department: "CSE",
      password: DEMO_FACULTY_PASSWORD, emailVerifiedAt: new Date() }], { session });
    await AcademicSession.create([{ academicYear: "2026-2027", term: "ODD" }], { session });
    for (const [code, name, semester] of [["CS101", "Programming basics", 1], ["CS301", "Data structures", 3]]) {
      const [subject] = await Subject.create([{ code, name, department: "CSE", year: (semester + 1) / 2, allowedSemesters: [semester] }], { session });
      await TeachingAssignment.create([{ subjectId: subject._id, facultyId: faculty._id, semester, academicYear: "2026-2027", department: "CSE" }], { session });
      await Topic.create([{ subjectId: subject._id, order: 1, name: "Getting started" }], { session });
    }
    const [student] = await Student.create([{ email: "student@example.test", mis: "DEMO0001", name: "Demo Student",
      department: "CSE", year: 1, currentSemester: 1, emailVerifiedAt: new Date(), password: await bcrypt.hash(DEMO_STUDENT_PASSWORD, 12) }], { session });
    await enrollInOfferings(student, session);
  });
}
