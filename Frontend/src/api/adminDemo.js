const key = "acadpro.admin-demo.v1";
export const demoEmail = "defaultadmin@local";
export const demoPassword = "admin@123";
const academicYear = "2026-2027";
const row = values => ({ _id: crypto.randomUUID(), ...values });

function seed() {
  const faculty = row({ name: "Meera Rao", email: "meera@example.test", designation: "Professor", department: "CSE" });
  const subjects = ["Programming fundamentals", "Data structures"].map((name, i) => row({
    name, code: i ? "CS301" : "CS101", year: i + 1, department: "CSE", allowedSemesters: [2 * i + 1]
  }));
  const students = ["Anika Shah", "Kabir Sen"].map((name, i) => row({
    name, email: "student" + i + "@example.test", mis: "DEMO00" + (i + 1), department: "CSE", year: 1, currentSemester: 1
  }));
  return {
    profile: row({ name: "Demo Administrator", email: demoEmail, designation: "Administrator", accessLevel: "Demo Admin" }),
    students, faculty: [faculty], subjects,
    currentSession: { academicYear, term: "ODD", termName: "Odd semester", activeSemesters: [1,3,5,7] },
    semesters: [1,3].map(n => row({ semesterNumber: n, name: "Semester " + n, academicYear })),
    assignments: subjects.map(s => row({ subjectId: s._id, facultyId: faculty._id, department: "CSE", section: "A", academicYear, semester: s.allowedSemesters[0] })),
    subjectRequests: [row({ name: "Operating systems", code: "CS305", facultyId: faculty._id, semester: 3, department: "CSE", status: "pending" })],
    enrollments: students.map(s => row({ studentId: s._id, subjectId: subjects[0]._id, semester: 1, academicYear })),
    lectures: [row({ title: "An introduction to algorithms", department: "CSE", referenceSemesters: [] })],
    logs: []
  };
}

function directories(db) {
  return { ...db, assignments: db.assignments.map(a => ({
    ...a, facultyId: db.faculty.find(f => f._id === a.facultyId), subjectId: db.subjects.find(s => s._id === a.subjectId),
    studentCount: db.enrollments.filter(e => e.subjectId === a.subjectId && e.academicYear === a.academicYear && e.semester === a.semester).length
  })), subjectRequests: db.subjectRequests.map(r => ({ ...r, facultyId: db.faculty.find(f => f._id === r.facultyId) })) };
}

function enroll(db, studentIds, subjectIds, semester, year) {
  let successful = 0, skipped = 0;
  for (const studentId of studentIds) for (const subjectId of subjectIds) {
    if (db.enrollments.some(e => e.studentId === studentId && e.subjectId === subjectId && e.semester === semester && e.academicYear === year)) skipped++;
    else {
      db.enrollments.push(row({ studentId, subjectId, semester, academicYear: year }));
      successful++;
    }
  }
  return { successful, skipped, failed: 0 };
}

function handle(db, method, url, body) {
  if (url === "/account/session") return { role: "admin", user: db.profile };
  if (url.startsWith("/notifications")) return { data: [] };
  if (url === "/admin/directories") return { data: directories(db) };
  if (url === "/admin/security-logs") return { data: db.logs };
  if (url === "/admin/profile") {
    if (method === "put") for (const field of ["name","designation","phone","avatar","allowedDomains"]) {
      if (field in body) db.profile[field] = body[field];
    }
    return { data: { admin: db.profile, stats: { currentSession: db.currentSession } } };
  }
  if (url === "/admin/reference-lectures") return { data: db.lectures };
  if (url.startsWith("/lecture/")) {
    db.lectures.find(l => l._id === url.split("/")[2]).referenceSemesters = body.semesters;
    return {};
  }
  if (url === "/admin/update") {
    const odd = body.term === "ODD";
    db.currentSession = { ...body, activeSemesters: odd ? [1,3,5,7] : [2,4,6,8], termName: odd ? "Odd semester" : "Even semester" };
    return { data: db.currentSession };
  }
  if (url === "/admin/promote") {
    const student = db.students.find(s => s._id === body.studentId);
    const courses = db.subjects.filter(s => s.department === student.department && s.allowedSemesters.includes(Number(body.newSemester)));
    const old = db.enrollments.filter(e => e.studentId === student._id);
    if (!body.preview) {
      student.year = Number(body.newYear);
      student.currentSemester = Number(body.newSemester);
      db.enrollments = db.enrollments.filter(e => e.studentId !== student._id);
      enroll(db, [student._id], courses.map(c => c._id), student.currentSemester, db.currentSession.academicYear);
    }
    const result = { transitionedOldEnrollments: old.length, enrollments: { created: courses.length, courses } };
    return { ...result, data: result };
  }
  if (url === "/admin/enroll-student" || url === "/admin/enroll-batch") {
    const ids = body.studentId ? [body.studentId] : db.students.filter(s => s.department === body.department && s.currentSemester === body.semester).map(s => s._id);
    const subjects = body.subjectIds || db.subjects.filter(s => s.department === body.department && s.allowedSemesters.includes(body.semester)).map(s => s._id);
    return enroll(db, ids, subjects, body.semester, body.academicYear);
  }
  if (url === "/admin/assign") {
    const saved = body.subjectIds.map(subjectId => {
      const existing = db.assignments.find(a => a.subjectId === subjectId && a.section === body.section && a.semester === body.semester && a.academicYear === body.academicYear);
      if (existing) return Object.assign(existing, {facultyId: body.facultyId});
      const assignment = row({...body, subjectId});
      db.assignments.push(assignment);
      return assignment;
    });
    return { data: saved };
  }
  const [, , resource, id] = url.split("/");
  if (resource === "subject-requests") {
    const request = db.subjectRequests.find(r => r._id === id);
    Object.assign(request, body);
    if (body.status === "approved" && !db.subjects.some(s => s.code === request.code)) {
      db.subjects.push(row({ name: request.name, code: request.code, department: request.department, allowedSemesters: [request.semester] }));
    }
    return { data: request };
  }
  const collection = url === "/subject/create" ? "subjects" : ({student:"students",faculty:"faculty",subject:"subjects",semesters:"semesters",assign:"assignments"})[resource];
  if (!collection) throw Error("This action is unavailable in the demo.");
  const rows = db[collection];
  const fields = {...body};
  delete fields.password;
  if (method === "post") {
    if (collection === "subjects") fields.allowedSemesters ||= [Number(fields.semester)];
    const item = row(fields);
    rows.push(item);
    return { data: item };
  }
  const item = rows.find(r => r._id === id);
  if (!item) throw Error("Sample record was not found.");
  if (method === "put") Object.assign(item, fields);
  else if (method === "delete") {
    db[collection] = rows.filter(r => r._id !== id);
    const keep = r => r.subjectId !== id && r.facultyId !== id && r.studentId !== id &&
      !(collection === "semesters" && r.semester === item.semesterNumber && r.academicYear === item.academicYear);
    db.assignments = db.assignments.filter(keep);
    db.enrollments = db.enrollments.filter(keep);
    db.subjectRequests = db.subjectRequests.filter(keep);
  } else throw Error("Unsupported demo action.");
  return { data: item };
}

export function routeDemoRequest(config) {
  const login = config.url === "/admin/login" && config.data?.email?.trim().toLowerCase() === demoEmail;
  if (!login && sessionStorage.getItem(key) === null) return config;
  config.adapter = async () => {
    const respond = data => ({ config, data, headers: {}, status: 200, statusText: "OK" });
    const body = typeof config.data === "string" ? JSON.parse(config.data) : config.data || {};
    if (login) {
      if (body.password !== demoPassword) throw { config, response: { status: 401, data: { message: "Invalid demo password." } } };
      const db = seed();
      sessionStorage.setItem(key, JSON.stringify(db));
      return respond({ data: { admin: db.profile } });
    }
    if (config.url === "/account/logout") {
      sessionStorage.removeItem(key);
      return respond({});
    }
    const db = JSON.parse(sessionStorage.getItem(key));
    const data = handle(db, config.method, config.url.split("?")[0], body);
    if (config.method !== "get" && !body.preview) {
      db.logs.unshift(row({ action: config.method.toUpperCase() + " " + config.url.split("?")[0], actor: db.profile.name, createdAt: new Date().toISOString(), status: "SUCCESS" }));
      sessionStorage.setItem(key, JSON.stringify(db));
    }
    return respond(data);
  };
  return config;
}
