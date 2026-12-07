import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getStudentProfile } from "../api/auth";
import { getStudentPastSemesters } from "../api/subjects";
import AppLayout from "../components/layout/AppLayout";
import QueryPanel from "../components/common/QueryPanel";
import { ThemeSelect } from "../components/layout/WorkspaceTheme";

export default function StudentProfilePage() {
  const profile = useQuery({ queryKey: ["student-profile"], queryFn: getStudentProfile, select: r => r.data.data });
  const history = useQuery({ queryKey: ["student-past-semesters"], queryFn: getStudentPastSemesters, select: r => r.data.data });
  const student = profile.data || {};
  const rows = (history.data || []).flatMap(g => g.courses.filter(c => !c.isReferenceResource));
  return <AppLayout title="Student profile"><header className="workspace-heading"><p>Student profile</p><h1>{student.name || "Academic identity"}</h1></header>
    <div className="workspace-grid"><div className="workspace-rail"><section className="work-panel"><h2>Academic identity</h2><QueryPanel query={profile}>
      <div className="identity-avatar">{student.name?.split(/\s+/).slice(0,2).map(n => n[0]).join("") || "S"}</div>
      <dl className="identity-fields">{Object.entries({Name: student.name, MIS: student.mis, Email: student.email, Department: student.department, Semester: student.currentSemester, Section: student.section, Role: "Student"}).map(([label,value]) =>
        <div key={label}><dt>{label}</dt><dd>{value || "Unrecorded"}</dd></div>)}</dl>
      <details className="profile-id"><summary>View AcadPro profile ID</summary><h3>AcadPro profile ID</h3><strong>{student.name}</strong><p>MIS {student.mis || "unrecorded"} · {student.department || "Department unrecorded"}</p></details>
    </QueryPanel></section><section className="work-panel"><h2>Enrollment history</h2><QueryPanel query={history}>{rows.map(c => <article className="notice" key={c.enrollmentId || c.offeringId}><code>{c.code}</code><strong>{c.name}</strong><p>{c.academicYear} · Semester {c.semester}</p></article>)}
      {!rows.length && <p>No past enrollments yet. <Link className="action-link" to="/dashboard">View current courses</Link></p>}</QueryPanel></section></div>
    <aside className="work-panel"><h2>Account preferences</h2><label className="preference">Appearance <ThemeSelect/></label><Link className="action-link" to="/account/reset?role=student">Recover password</Link></aside></div></AppLayout>;
}
