import { createHash, randomBytes } from "node:crypto";
import { copyFile, link, mkdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { ActivationLimit } from "../middlewares/activationLimit.js";
import { AcademicSession } from "../models/AcademicSession.js";
import { AccountChallenge } from "../models/AccountChallenge.js";
import { Admin } from "../models/Admin.js";
import { AuditLog } from "../models/AuditLog.js";
import { Comment } from "../models/Comments.js";
import { Faculty } from "../models/Faculty.js";
import { Lecture } from "../models/Lecture.js";
import { Notification } from "../models/Notification.js";
import { Semester } from "../models/Semester.js";
import { Student } from "../models/Student.js";
import { StudentEnrollment } from "../models/StudentEnrollment.js";
import { Subject } from "../models/Subject.js";
import { SubjectRequest } from "../models/SubjectRequest.js";
import { TeachingAssignment } from "../models/TeachingAssignment.js";
import { Topic } from "../models/Topic.js";
import { ACTIVE_ACADEMIC_YEAR, TERM_CONFIG } from "../utils/academicConfig.js";
import { mediaRoot } from "../utils/config.js";

export const collegeDemoPassword = "123456";
const domain = "example.test";
const academicYear = ACTIVE_ACADEMIC_YEAR;
const archiveYear = "2025-2026";
const term = TERM_CONFIG.ODD;

const facultyProfiles = [
  ["Kavya Deshmukh", "CSE", "Assistant Professor", "Programming Languages", "A-204", "Mon and Wed, 14:00–15:00"],
  ["Arjun Kulkarni", "CSE", "Associate Professor", "Algorithms and Distributed Systems", "A-312", "Tue and Thu, 11:00–12:00"],
  ["Meera Iyer", "CSE", "Assistant Professor", "Databases and Machine Learning", "A-218", "Mon and Thu, 15:00–16:00"],
  ["Siddharth Rao", "CSE", "Professor", "Computer Networks and Systems Engineering", "A-305", "Wed and Fri, 10:00–11:00"],
  ["Nisha Bhat", "ECE", "Assistant Professor", "Circuit Design and Electronics", "B-106", "Tue and Fri, 14:00–15:00"],
  ["Vivek Menon", "ECE", "Associate Professor", "Digital Systems and Embedded Computing", "B-207", "Mon and Wed, 11:00–12:00"],
  ["Anjali Nair", "ECE", "Assistant Professor", "Signal Processing and Communications", "B-215", "Tue and Thu, 15:00–16:00"],
  ["Rohan Patil", "ECE", "Professor", "VLSI Design and Wireless Systems", "B-306", "Wed and Fri, 12:00–13:00"],
];

// Each group is a semester in which the department has an enrolled cohort.
const courses = [
  [1, 0, "CS101", "Introduction to Programming", ["Variables and Control Flow", "Functions and Arrays"]],
  [1, 0, "CS103", "Discrete Mathematics", ["Propositional Logic", "Sets and Relations"]],
  [3, 1, "CS201", "Data Structures and Algorithms", ["Graph Traversal", "Stacks and Queues"]],
  [3, 2, "CS203", "Database Management Systems", ["Relational Algebra", "Normalization and Functional Dependencies"]],
  [5, 2, "CS301", "Machine Learning", ["Linear Regression", "Decision Trees"]],
  [5, 3, "CS303", "Computer Networks", ["IP Addressing and Subnetting", "TCP Flow Control"]],
  [7, 1, "CS401", "Distributed Systems", ["Logical Clocks", "Replication and Consistency"]],
  [7, 3, "CS403", "Software Engineering", ["Requirements and User Stories", "Continuous Integration"]],
  [1, 4, "EC101", "Basic Electrical Engineering", ["Kirchhoff’s Circuit Laws", "Thevenin’s Theorem"]],
  [1, 4, "EC103", "Engineering Physics", ["Wave Optics", "Semiconductor Fundamentals"]],
  [3, 5, "EC201", "Digital Logic Design", ["Boolean Simplification", "Finite State Machines"]],
  [3, 4, "EC203", "Analog Electronics", ["Diode Circuits", "BJT Amplifiers"]],
  [5, 6, "EC301", "Digital Signal Processing", ["Sampling and Aliasing", "Discrete Fourier Transform"]],
  [5, 5, "EC303", "Embedded Systems", ["GPIO and Interrupts", "Timer and PWM Configuration"]],
  [7, 7, "EC401", "VLSI Design", ["CMOS Inverter", "Timing and Power Analysis"]],
  [7, 6, "EC403", "Wireless Communications", ["Multipath Fading", "OFDM Fundamentals"]],
  [2, 0, "CS102", "Object-Oriented Programming", ["Classes and Objects", "Inheritance and Polymorphism"]],
  [4, 3, "CS202", "Operating Systems", ["Process Scheduling", "Virtual Memory"]],
  [6, 0, "CS302", "Compiler Design", ["Lexical Analysis", "Parsing and Syntax Trees"]],
  [2, 4, "EC102", "Electronic Devices", ["PN Junctions", "MOSFET Characteristics"]],
  [4, 6, "EC202", "Signals and Systems", ["Convolution", "Fourier Series"]],
  [6, 5, "EC302", "Microprocessors and Interfacing", ["Memory-Mapped I/O", "Interrupt Handling"]],
];

const cohorts = {
  CSE: [
    ["Aarav Sharma", "Ananya Iyer", "Vihaan Gupta"],
    ["Rhea Patel", "Dhruv Joshi", "Sanya Verma"],
    ["Aditya Mehta", "Ishita Kapoor", "Kabir Malhotra"],
    ["Devansh Singh", "Avni Shah", "Ritvik Mishra"],
  ],
  ECE: [
    ["Diya Sengupta", "Ishaan Nair", "Myra Das"],
    ["Tanvi Kulkarni", "Yash Sinha", "Neel Bose"],
    ["Aditi Reddy", "Arnav Pillai", "Suhani Jain"],
    ["Prisha Bansal", "Vedant Naik", "Tara Chawla"],
  ],
};

const emailFor = name => name.toLowerCase().replaceAll(" ", ".") + "@" + domain;
const at = (year, month, day) => new Date(Date.UTC(year, month - 1, day, 8, 30));

async function shareRecording(source, target) {
  try {
    await link(source, target);
  } catch (error) {
    if (!["EXDEV", "EPERM", "EACCES", "ENOTSUP", "ENOSYS"].includes(error.code)) throw error;
    await copyFile(source, target);
  }
}

export async function seedCollegeDemo(replica, videoPath) {
  const database = new URL(replica.uri);
  if (process.env.NODE_ENV !== "test" || mongoose.connection.name !== "acadpro_fixture" ||
      mongoose.connection.host !== database.hostname || mongoose.connection.port !== Number(database.port) ||
      mediaRoot() !== path.join(replica.root, "media")) {
    throw new Error("College demo data requires the isolated AcadPro demo database and media directory.");
  }

  const session = await AcademicSession.create({
    academicYear, term: term.term, termName: term.name, activeSemesters: term.semesters,
  });
  const admin = await Admin.create({
    name: "Neelam Joshi", email: "admin@" + domain, password: collegeDemoPassword,
    emailVerifiedAt: at(2026, 7, 15), designation: "Academic Systems Administrator",
    adminCode: "REG-001", avatar: "", allowedDomains: [domain],
  });
  const faculty = await Promise.all(facultyProfiles.map(([name, department, designation, specialization, officeLocation, officeHours]) =>
    Faculty.create({ name, email: emailFor(name), department, designation, specialization, officeLocation,
      officeHours, qualifications: "Ph.D. in " + (department === "CSE" ? "Computer Science" : "Electronics Engineering"),
      researchInterests: specialization, password: collegeDemoPassword, emailVerifiedAt: at(2026, 7, 16) })));
  const semesters = new Map();
  for (const semesterNumber of [1, 2, 3, 4, 5, 6, 7]) {
    const current = term.semesters.includes(semesterNumber);
    const row = await Semester.create({
      academicYear: current ? academicYear : archiveYear, semesterNumber,
      name: (current ? "Autumn 2026" : "Spring 2026") + " · Semester " + semesterNumber,
      status: current ? "active" : "archived", isCurrent: current,
      startDate: current ? at(2026, 8, 3) : at(2026, 1, 5),
      endDate: current ? at(2026, 12, 11) : at(2026, 5, 8),
    });
    semesters.set(semesterNumber, row);
  }

  const students = await Promise.all(Object.entries(cohorts).flatMap(([department, groups]) =>
    groups.flatMap((names, group) => names.map(async (name, index) => {
      const currentSemester = term.semesters[group];
      const mis = String(2026 - group) + (department === "CSE" ? "01" : "02") + String(index + 1).padStart(3, "0");
      return Student.create({ name, email: emailFor(name), mis, department,
        currentSemester, year: group + 1, section: "A", emailVerifiedAt: at(2026, 8, 3),
        password: await bcrypt.hash(collegeDemoPassword, 10) });
    }))));
  await mkdir(mediaRoot(), { recursive: true });
  const demoRecording = path.join(replica.root, "lecture-source.mp4");
  await copyFile(videoPath, demoRecording);
  let approvedRequest;
  const offers = new Map();
  for (const [semester, teacherIndex, code, name, topics] of courses) {
    const instructor = faculty[teacherIndex];
    const { department } = instructor;
    const sem = semesters.get(semester);
    const current = sem.isCurrent;
    const year = Math.ceil(semester / 2);
    const subject = await Subject.create({ code, name, department, year, allowedSemesters: [semester] });
    const offering = await TeachingAssignment.create({
      facultyId: instructor._id, subjectId: subject._id, academicYear: sem.academicYear, semester,
      semesterId: sem._id, status: current ? "active" : "archived", section: "A", department,
    });
    const roster = students.filter(student => student.department === department &&
      student.currentSemester === (current ? semester : semester + 1));
    await StudentEnrollment.insertMany(roster.map(student => ({
      studentId: student._id, subjectId: subject._id, teachingAssignmentId: offering._id, facultyId: instructor._id,
      academicYear: sem.academicYear, semester, semesterId: sem._id,
      status: current ? "enrolled" : "completed", section: "A", department, enrolledAt: sem.startDate,
      createdAt: sem.startDate,
    })));
    if (code === "CS301") approvedRequest = { offering, subject };
    for (const [index, title] of topics.entries()) {
      const date = current ? at(2026, 11, 24 + index * 3) : at(2026, 4, 14 + index * 3);
      const topic = await Topic.create({ subjectId: subject._id, order: index + 1, name: title, createdAt: date });
      const id = new mongoose.Types.ObjectId();
      await shareRecording(demoRecording, path.join(mediaRoot(), String(id)));
      const lecture = await Lecture.create({
        _id: id, offeringId: offering._id, topicId: topic._id, uploadedBy: instructor._id, title,
        description: `Recorded ${name} class covering ${title.toLowerCase()}. This demo uses a sample video for playback testing.`,
        mediaType: "video/mp4", videoUrl: "/lecture/" + id + "/media", cloudinaryPublicId: "local/" + id,
        department, referenceSemesters: current && semester > 1 && index === 0 ? [semester - 2] : [],
        createdAt: date, updatedAt: date,
      });
      if (index === 0) offers.set(code, { lecture, roster, instructor, current });
    }
  }

  const discussions = [
    ["CS101", "How do I decide between a for loop and a while loop?", "Use a for loop for a counted iteration and a while loop when the stopping condition is the main concern."],
    ["CS201", "Why does breadth-first search use a queue?", "A queue processes vertices in the order they were discovered, so nearer levels are visited first."],
    ["CS301", "Should we scale the input features before fitting the regression model?"],
    ["EC201", "Can I use a Karnaugh map when the problem includes don't-care inputs?", "Yes. Use a don't-care cell in a group when it simplifies the resulting expression."],
    ["EC301", "How can I tell from a spectrum whether aliasing has occurred?"],
  ];
  await Comment.insertMany(discussions.map(([code, text, reply]) => {
    const { lecture, roster, instructor } = offers.get(code);
    return { text, lectureId: lecture._id, studentId: roster[0]._id, createdAt: at(2026, 11, 28),
      replies: reply ? [{ facultyId: instructor._id, text: reply, createdAt: at(2026, 11, 29) }] : [] };
  }));

  const requestCode = "EC405";
  await SubjectRequest.insertMany([
    { facultyId: faculty[7]._id, code: requestCode, name: "RF Circuit Design", department: "ECE", semester: 7, academicYear },
    { facultyId: faculty[2]._id, code: approvedRequest.subject.code, name: approvedRequest.subject.name,
      department: "CSE", semester: 5, academicYear, status: "approved", reviewedBy: admin._id,
      reviewedAt: at(2026, 8, 3), adminRemarks: "Approved for the autumn elective timetable.",
      createdSubjectId: approvedRequest.subject._id, createdTeachingAssignmentId: approvedRequest.offering._id },
    { facultyId: faculty[3]._id, code: "CS405", name: "High Performance Computing", department: "CSE", semester: 7,
      academicYear, status: "rejected", reviewedBy: admin._id, reviewedAt: at(2026, 11, 21),
      adminRemarks: "Lab availability needs to be confirmed before this course can be offered." },
  ]);
  await Notification.insertMany([
    ...[...offers.values()].filter(({ current }) => current)
      .flatMap(({ lecture, roster }) => roster.map(student => ({
        recipient: student._id, recipientRole: "student", type: "lecture", title: "New lecture recording",
        message: lecture.title + " is ready to watch.", link: "/lectures/" + lecture._id,
        createdAt: at(2026, 11, 24),
      }))),
    ...faculty.map(member => ({ recipient: member._id, recipientRole: "faculty", type: "assignment",
      title: "Autumn teaching assignments", message: "Your current offerings and student rosters are available.",
      isRead: true, readAt: at(2026, 8, 4), createdAt: at(2026, 8, 3) })),
    { recipient: admin._id, recipientRole: "admin", type: "system", title: "Course request awaiting review",
      message: "RF Circuit Design (" + requestCode + ") was submitted for semester 7." },
  ]);
  await AuditLog.insertMany([
    { action: "Academic session activated", category: "SESSION", details: session.termName + " is open for " + academicYear,
      actor: admin.name, actorEmail: admin.email, createdAt: at(2026, 8, 3) },
    { action: "Subject request approved", category: "CURRICULUM", details: "Machine Learning (CS301) added to semester 5.",
      actor: admin.name, actorEmail: admin.email, createdAt: at(2026, 8, 3) },
    { action: "Subject request rejected", category: "CURRICULUM", details: "CS405 returned for lab availability review.",
      actor: admin.name, actorEmail: admin.email, createdAt: at(2026, 11, 21) },
  ]);
  const challengeTime = new Date();
  await AccountChallenge.create({
    owner: students[0]._id, role: "student", purpose: "reset", email: students[0].email,
    originalEmail: students[0].email, digest: createHash("sha256").update(randomBytes(32)).digest("hex"),
    requestId: "demo-consumed-reset", provider: "demo", providerStatus: 202, delivery: "sent",
    sentAt: challengeTime, consumedAt: challengeTime, expiresAt: new Date(+challengeTime + 15 * 60_000),
  });
  const minute = Math.floor(+challengeTime / 60_000);
  await ActivationLimit.create({
    _id: createHash("sha256").update("email:" + students[0].email + ":" + minute).digest("hex"),
    count: 1, purgeAt: new Date((minute + 2) * 60_000),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  import("./demo.js").catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
