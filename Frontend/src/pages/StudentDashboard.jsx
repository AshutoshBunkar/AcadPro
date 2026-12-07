import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, BookOpen, Bell } from "lucide-react";
import AppLayout from "../components/layout/AppLayout";
import QueryPanel from "../components/common/QueryPanel";
import { getStudentCurrentCourses, getStudentPastSemesters } from "../api/subjects";
import { getNotifications } from "../api/notifications";
import { getLecture } from "../api/lectures";
import { useAuth } from "../context/useAuth";
import { lastLectureKey, readLastLecture } from "../utils/lastLecture";

function Course({ course, archived }) {
  const params = new URLSearchParams();
  if (course.offeringId) params.set("offeringId", course.offeringId);
  if (course.semester) params.set("semester", course.semester);
  if (course.isReferenceResource) params.set("reference", "true");
  else if (archived) params.set("archived", "true");
  return <article className="course-card">
    <div className="panel-heading"><code>{course.code}</code><BookOpen size={20}/></div>
    <h3>{course.name}</h3><p>{[course.facultyName, course.section && "Section " + course.section].filter(Boolean).join(" · ")}</p>
    <Link to={`/subjects/${course.subjectId || course._id}/topics?${params}`} aria-label={"Open course: " + course.name}>Open course <ArrowUpRight size={16}/></Link>
  </article>;
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get("view") === "archived" ? "Archived" : "Current");
  const [search, setSearch] = useState("");
  const [semester, setSemester] = useState("all");
  const current = useQuery({ queryKey: ["student-current-courses"], queryFn: getStudentCurrentCourses, select: r => r.data.data });
  const past = useQuery({ queryKey: ["student-past-semesters"], queryFn: getStudentPastSemesters, select: r => r.data.data });
  const notices = useQuery({ queryKey: ["user-notifications"], queryFn: getNotifications, select: r => r.data.data.notifications });
  const saved = readLastLecture(lastLectureKey(user));
  const recent = useQuery({ queryKey: ["last-opened", lastLectureKey(user), saved?.id], enabled: Boolean(saved?.id),
    queryFn: () => getLecture(saved.id), select: r => r.data.data, retry: false });
  const archived = tab === "Archived";
  const courses = current.data?.courses || [];
  const groups = archived ? (past.data || []).filter(g => semester === "all" || g.key === semester) : [{ key: "current", courses }];
  const matches = groups.map(g => ({ ...g, courses: g.courses.filter(c => [c.name, c.code].join(" ").toLowerCase().includes(search.trim().toLowerCase())) })).filter(g => g.courses.length);
  const term = current.data?.session?.semester || user?.currentSemester;
  return <AppLayout title="Course library" fullWidth><header className="workspace-heading">
    <p>{[user?.department, term && "Semester " + term, current.data?.session?.academicYear].filter(Boolean).join(" · ")}</p>
    <h1>{user?.name ? user.name + "’s course library" : "Your course library"}</h1>
  </header><div className="workspace-grid"><section className="work-panel">
    <div className="panel-heading"><h2>Courses</h2><div className="course-tabs" role="tablist" aria-label="Course period" onKeyDown={e => {
      const choices = ["Current", "Archived"];
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === "Home" ? 0 : e.key === "End" ? 1 : 1 - choices.indexOf(tab);
      setTab(choices[next]);
      e.currentTarget.children[next].focus();
    }}>{["Current", "Archived"].map(t =>
      <button key={t} id={"tab-" + t} role="tab" aria-controls="course-results" aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} onClick={() => setTab(t)}>{t}</button>)}</div></div>
    <div className="course-tools"><input type="search" aria-label="Search courses" placeholder="Search by course name or code" value={search} onChange={e => setSearch(e.target.value)}/>
    {archived && <select aria-label="Archived semester" value={semester} onChange={e => setSemester(e.target.value)}><option value="all">All semesters</option>{past.data?.map(g =>
      <option key={g.key} value={g.key}>{g.academicYear} · Sem {g.semesterNumber} · {g.name}</option>)}</select>}</div>
    <div role="tabpanel" id="course-results" aria-labelledby={"tab-" + tab}><QueryPanel query={archived ? past : current}>{matches.map(g => <section key={g.key}>
      {archived && <h3 className="group-heading">{g.name} · Semester {g.semesterNumber} · {g.academicYear}</h3>}
      <div className="course-grid">{g.courses.map(c => <Course key={c.enrollmentId || c.offeringId || c._id} course={c} archived={archived}/>)}</div>
    </section>)}
    {!matches.length && <p className="empty-message">{search ? "No courses match your search." : !archived && current.data?.isPendingEnrollment ? current.data.validationMessage : "No courses in this view."} {(search || semester !== "all") && <button onClick={() => {setSearch(""); setSemester("all");}}>Clear filters</button>}</p>}
    </QueryPanel></div></section><aside className="workspace-rail">
      <section className="work-panel"><h2>This semester</h2><p className="count">{current.isSuccess ? courses.length : "—"}</p><p>Current courses</p></section>
      {saved?.id && recent.isError && ![403, 404].includes(recent.error.response?.status) && <section className="work-panel"><h2>Last opened</h2><QueryPanel query={recent}/></section>}
      {saved?.id && recent.isSuccess && !recent.isFetching && <section className="work-panel"><h2>Last opened</h2><Link className="action-link" to={"/lectures/" + saved.id + (saved.search || "")}>{recent.data.title} <ArrowUpRight size={16}/></Link></section>}
      <section className="work-panel"><div className="panel-heading"><h2>Recent notices</h2><Bell size={17}/></div><QueryPanel query={notices}>
      {(notices.data || []).slice(0, 4).map(n => <article className="notice" key={n._id}><strong>{n.title}</strong><p>{n.message}</p><small>{[n.type, n.createdAt && new Date(n.createdAt).toLocaleDateString()].filter(Boolean).join(" · ")}</small></article>)}
      {!notices.data?.length && <p>Your account notices will appear here.</p>}</QueryPanel></section>
    </aside></div></AppLayout>;
}
