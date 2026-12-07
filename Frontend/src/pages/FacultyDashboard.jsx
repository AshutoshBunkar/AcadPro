import WorkspaceDialog from "../components/common/WorkspaceDialog";
import QueryPanel from "../components/common/QueryPanel";
import { useState, useMemo } from "react";
import { getMyLectures } from "../api/lectures";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Upload,
  Plus,
  Layers,
  Search,
  CheckCircle2,
  X,
  Users,
  Download,
  Calendar,
  Filter,
  AlertCircle,
  Loader2,
  Video,
  Play,
  Clock,
  Inbox,
} from "lucide-react";

import AppLayout from "../components/layout/AppLayout";
import { getFacultyProfile } from "../api/auth";
import {
  getFacultyCourseRoster,
  exportFacultyCourseRoster,
  requestSubject,
  getFacultySubjectRequests,
} from "../api/faculty";
import { getTopics, createTopic } from "../api/topics";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/axios";


export default function FacultyDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedYearFilter, setSelectedYearFilter] = useState("all");
  const [selectedSemesterFilter, setSelectedSemesterFilter] = useState("all");

  // Modals state
  const [selectedSubjectForTopics, setSelectedSubjectForTopics] = useState(null);
  const [selectedOfferingForRoster, setSelectedOfferingForRoster] = useState(null);
  const [params] = useSearchParams();
  const [showRequestSubjectModal, setShowRequestSubjectModal] = useState(params.get("action") === "request");

  // New Topic Form state
  const [newTopicName, setNewTopicName] = useState("");
  const [newTopicOrder, setNewTopicOrder] = useState("");
  const [topicError, setTopicError] = useState("");
  const [topicSuccess, setTopicSuccess] = useState("");

  // Request Subject form state
  const [requestedSubjectName, setRequestedSubjectName] = useState("");
  const [requestedSubjectCode, setRequestedSubjectCode] = useState("");
  const [requestedSubjectDepartment, setRequestedSubjectDepartment] = useState("CSE");
  const [requestedSubjectSemester, setRequestedSubjectSemester] = useState(3);
  const [requestedSubjectSection, setRequestedSubjectSection] = useState("A");
  const [requestedSubjectCredits, setRequestedSubjectCredits] = useState(3);
  const [requestSubmitted, setRequestSubmitted] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [activeCourseTab, setActiveCourseTab] = useState("offerings"); // "offerings" | "requests"

  // Fetch Faculty Profile & Teaching Assignments across all semesters
  const profileQuery = useQuery({
    queryKey: ["faculty-profile"],
    queryFn: getFacultyProfile,
    select: (res) => res.data.data,
  });

  // Fetch Faculty's Submitted Course Requests
  const requestsQuery = useQuery({
    queryKey: ["faculty-subject-requests"],
    queryFn: getFacultySubjectRequests,
    select: (res) => res.data.data,
  });

  const facultyRequestsList = useMemo(() => requestsQuery.data || [], [requestsQuery.data]);

  const facultyData = profileQuery.data?.faculty || user;
  const assignments = useMemo(() => profileQuery.data?.assignments || [], [profileQuery.data]);

  const uploads = useQuery({
    queryKey: ["faculty-lectures", "all", ""],
    queryFn: () => getMyLectures({}),
    select: response => response.data.data.filter(item => item.createdAt).slice(0, 3),
  });

  // Derived filter options from assignments
  const availableYears = useMemo(() => {
    return Array.from(new Set(assignments.map((a) => a.academicYear).filter(Boolean)));
  }, [assignments]);

  const availableSemesters = useMemo(() => {
    return Array.from(
      new Set(assignments.map((a) => a.semester).filter((s) => s !== undefined && s !== null))
    ).sort((a, b) => a - b);
  }, [assignments]);

  // Filtered Assignments
  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      const sub = a.subjectId || {};
      const name = sub.name || "";
      const code = sub.code || "";
      const q = searchQuery.toLowerCase().trim();

      const matchesSearch = !q || name.toLowerCase().includes(q) || code.toLowerCase().includes(q);
      const matchesYear = selectedYearFilter === "all" || a.academicYear === selectedYearFilter;
      const matchesSem =
        selectedSemesterFilter === "all" || String(a.semester) === selectedSemesterFilter;

      return matchesSearch && matchesYear && matchesSem;
    });
  }, [assignments, searchQuery, selectedYearFilter, selectedSemesterFilter]);

  // Topics Query for selected subject modal
  const topicsQuery = useQuery({
    queryKey: ["topics", selectedSubjectForTopics?._id],
    queryFn: () => getTopics(selectedSubjectForTopics._id),
    select: (res) => res.data.data,
    enabled: Boolean(selectedSubjectForTopics?._id),
  });

  const topicsList = topicsQuery.data || [];

  // Create Topic Mutation
  const createTopicMutation = useMutation({
    mutationFn: (payload) => createTopic(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["topics", selectedSubjectForTopics?._id],
      });
      setNewTopicName("");
      setNewTopicOrder("");
      setTopicSuccess("Topic created successfully!");
      setTopicError("");
      setTimeout(() => setTopicSuccess(""), 3000);
    },
    onError: (err) => {
      setTopicError(
        err?.response?.data?.message ||
          "Failed to create topic. Make sure you are assigned to this subject."
      );
    },
  });

  const handleCreateTopic = (e) => {
    e.preventDefault();
    if (!newTopicName.trim() || !newTopicOrder) {
      setTopicError("Topic name and order number are required.");
      return;
    }
    createTopicMutation.mutate({
      subjectId: selectedSubjectForTopics._id,
      name: newTopicName.trim(),
      order: Number(newTopicOrder),
    });
  };

  const requestSubjectMutation = useMutation({
    mutationFn: (data) => requestSubject(data),
    onSuccess: () => {
      setRequestSubmitted(true);
      setRequestError("");
      queryClient.invalidateQueries({ queryKey: ["faculty-subject-requests"] });
      queryClient.invalidateQueries({ queryKey: ["faculty-profile"] });
      setTimeout(() => {
        setRequestSubmitted(false);
        setShowRequestSubjectModal(false);
        setRequestedSubjectName("");
        setRequestedSubjectCode("");
        setRequestedSubjectSemester(3);
        setRequestedSubjectSection("A");
        setRequestedSubjectCredits(3);
      }, 2500);
    },
    onError: (err) => {
      setRequestError(getErrorMessage(err));
    },
  });

  const handleRequestSubject = (e) => {
    e.preventDefault();
    setRequestError("");
    if (!requestedSubjectCode.trim() || !requestedSubjectName.trim()) {
      setRequestError("Course code and subject title are required.");
      return;
    }
    requestSubjectMutation.mutate({
      code: requestedSubjectCode.trim(),
      name: requestedSubjectName.trim(),
      department: requestedSubjectDepartment,
      semester: Number(requestedSubjectSemester),
      section: requestedSubjectSection,
      credits: Number(requestedSubjectCredits),
    });
  };


  return (
    <AppLayout
      title="Faculty Instructor Portal"
      subtitle={`${facultyData?.designation || "Faculty Member"} • ${facultyData?.department || "Computer Science"}`}
      fullWidth
    >
      <div className="space-y-8">
        <header className="workspace-heading"><p>{[facultyData?.designation, facultyData?.department].filter(Boolean).join(" · ")}</p>
          <h1>Teaching workspace</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button className="primary-action rounded-xl px-4 py-2" onClick={() => navigate("/faculty/upload")}>Upload lecture</button>
            <button className="action-link" onClick={() => setShowRequestSubjectModal(true)}>Request subject</button>
            <button className="action-link" onClick={() => navigate("/faculty/lectures")}>My lectures</button>
          </div>
        </header>

        {/* Search, Semester Filtering & Actions Toolbar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-3 rounded-2xl bg-nav-surface border border-nav-line shadow-xl">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            {/* Search Box */}
            <div className="relative grow basis-48 flex items-center">
              <Search className="w-4 h-4 text-nav-muted absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                aria-label="Search assigned offerings" placeholder="Search assigned courses by name or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-nav-subtle border border-nav-line text-xs sm:text-sm text-nav-ink placeholder-nav-muted/50 focus:outline-none focus:border-nav-accent focus:ring-1 focus:ring-nav-accent transition-all"
              />
              {searchQuery && (
                <button
                  aria-label="Clear course search" onClick={() => setSearchQuery("")}
                  className="absolute right-3 p-1 text-nav-muted hover:text-nav-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Academic Year Filter Dropdown */}
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-nav-accent hidden sm:block flex-shrink-0" />
              <select
                aria-label="Academic year" value={selectedYearFilter}
                onChange={(e) => setSelectedYearFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-nav-subtle border border-nav-line text-xs font-semibold text-nav-ink focus:outline-none focus:border-nav-accent"
              >
                <option value="all">All Academic Years</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    AY {yr}
                  </option>
                ))}
              </select>
            </div>

            {/* Semester Filter Dropdown */}
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-nav-accent hidden sm:block flex-shrink-0" />
              <select
                aria-label="Semester" value={selectedSemesterFilter}
                onChange={(e) => setSelectedSemesterFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-nav-subtle border border-nav-line text-xs font-semibold text-nav-ink focus:outline-none focus:border-nav-accent"
              >
                <option value="all">All Semesters</option>
                {availableSemesters.map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>


        </div>

        <div className="workspace-grid"><div className="space-y-4">
        {/* Tab Switcher: Assigned Course Offerings vs My Course Requests */}
        <div className="flex items-center gap-2 border-b border-nav-line pb-2">
          <button
            onClick={() => setActiveCourseTab("offerings")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeCourseTab === "offerings"
                ? "bg-nav-accent text-nav-canvas shadow-md shadow-nav-accent/20"
                : "text-nav-muted hover:text-nav-ink hover:bg-nav-subtle"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Assigned offerings ({profileQuery.isSuccess ? filteredAssignments.length : "—"})</span>
          </button>
          <button
            onClick={() => setActiveCourseTab("requests")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeCourseTab === "requests"
                ? "bg-nav-accent text-nav-canvas shadow-md shadow-nav-accent/20"
                : "text-nav-muted hover:text-nav-ink hover:bg-nav-subtle"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>My requests ({requestsQuery.isSuccess ? facultyRequestsList.filter(r => r.status === "pending").length + " pending" : "—"})</span>
          </button>
        </div>

        {activeCourseTab === "requests" ? (
          /* ============================================================== */
          /* MY COURSE REQUESTS VIEW */
          /* ============================================================== */
          <div className="p-5 sm:p-6 rounded-2xl bg-nav-surface border border-nav-line shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-nav-line">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-nav-ink tracking-tight">
                  My Course Addition Requests
                </h3>
                <p className="text-xs text-nav-muted mt-0.5">
                  Track the review and approval status of your requested courses with institutional administration
                </p>
              </div>
              <button
                onClick={() => setShowRequestSubjectModal(true)}
                className="px-3.5 py-1.5 rounded-xl bg-nav-accent hover:bg-nav-accent-hover text-nav-canvas font-bold text-xs flex items-center gap-1.5 shadow-md shadow-nav-accent/20 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Request</span>
              </button>
            </div>

            {!requestsQuery.isSuccess ? <QueryPanel query={requestsQuery}/> : facultyRequestsList.length === 0 ? (
              <div className="py-12 text-center text-nav-muted space-y-3">
                <Inbox className="w-10 h-10 mx-auto text-nav-muted/50" />
                <p className="text-sm font-semibold text-nav-ink">No Course Requests Submitted Yet</p>
                <p className="text-xs max-w-sm mx-auto">
                  Need to introduce a new curriculum subject or teach an offering this term? Click "New Request" above.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-nav-subtle/60 text-nav-muted uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4 rounded-l-xl font-bold">Course</th>
                      <th className="py-3 px-4 font-bold">Term & Section</th>
                      <th className="py-3 px-4 font-bold">Department</th>
                      <th className="py-3 px-4 font-bold">Requested Date</th>
                      <th className="py-3 px-4 font-bold">Status</th>
                      <th className="py-3 px-4 rounded-r-xl font-bold">Admin Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-nav-line/50">
                    {facultyRequestsList.map((r) => {
                      const isPending = r.status === "pending";
                      const isApproved = r.status === "approved";
                      const isRejected = r.status === "rejected";

                      return (
                        <tr key={r._id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-mono text-xs font-bold text-nav-accent">
                              {r.code}
                            </span>
                            <div className="text-xs font-semibold text-nav-ink mt-0.5">
                              {r.name}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-medium text-nav-ink">
                            Semester {r.semester || 1} • Sec {r.section || "A"}
                          </td>
                          <td className="py-3 px-4 text-nav-muted">
                            {r.department}
                          </td>
                          <td className="py-3 px-4 text-nav-muted">
                            {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}
                          </td>
                          <td className="py-3 px-4">
                            {isPending && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-nav-warning/15 text-nav-warning border border-nav-warning/30">
                                <Clock className="w-3 h-3" />
                                <span>Pending Review</span>
                              </span>
                            )}
                            {isApproved && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-nav-success/15 text-nav-success-ink border border-nav-success/30">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Approved</span>
                              </span>
                            )}
                            {isRejected && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-nav-danger/15 text-nav-danger-ink border border-nav-danger/30">
                                <X className="w-3 h-3" />
                                <span>Declined</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-nav-muted italic">
                            {r.adminRemarks || (isApproved ? "Approved into active curriculum offering" : "—")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* ============================================================== */
          /* ASSIGNED SUBJECTS GRID VIEW */
          /* ============================================================== */
          <div className="space-y-4">
          {!profileQuery.isSuccess ? <QueryPanel query={profileQuery}/> : filteredAssignments.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-nav-surface border border-nav-line space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-nav-subtle border border-nav-line flex items-center justify-center text-nav-muted">
                <BookOpen className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-nav-ink">No Assigned Courses Found</h4>
              <p className="text-xs text-nav-muted max-w-sm mx-auto">
                {searchQuery || selectedSemesterFilter !== "all" || selectedYearFilter !== "all"
                  ? "No courses match your selected filter criteria. Try clearing search or resetting semester filters."
                  : "You have not been assigned to any course subjects yet. Contact the academic administrator to map your courses."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {filteredAssignments.map((assignment, idx) => {
                const sub = assignment.subjectId || {};

                const enrolledCount = assignment.enrolledCount ?? 0;

                return (
                  <motion.div
                    key={assignment._id || idx}
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="group rounded-2xl bg-nav-surface border border-nav-line hover:border-nav-accent/40 overflow-hidden shadow-xl flex flex-col justify-between transition-all duration-200"
                  >
                    <div className="bg-nav-subtle p-4 space-y-2">
                      <code className="text-nav-accent">{sub.code}</code>
                      <h3 className="text-lg font-semibold">{sub.name}</h3>
                      <p className="text-sm text-nav-muted">{assignment.academicYear} · Semester {assignment.semester} · Section {assignment.section || "Unrecorded"}</p>
                    </div>
                    {/* Card Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                      <div className="flex items-center justify-between text-xs text-nav-muted">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Users className="w-3.5 h-3.5 text-nav-success" />
                          <span>
                            <strong className="text-nav-ink font-bold">{enrolledCount}</strong>{" "}
                            {enrolledCount === 1 ? "Scholar Enrolled" : "Scholars Enrolled"}
                          </span>
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-nav-success/15 text-nav-success border border-nav-success/30">
                          {assignment.status === "archived" ? "Archived" : "Assigned"}
                        </span>
                      </div>

                      {/* Action buttons */}
                      <div className="pt-3 border-t border-nav-line/60 grid grid-cols-2 gap-1.5">
                        <button
                          onClick={() => setSelectedSubjectForTopics({ ...sub, offeringId: assignment._id, semester: assignment.semester, section: assignment.section })}
                          className="py-2 px-1.5 rounded-xl bg-nav-subtle hover:bg-nav-subtle text-nav-ink border border-nav-line text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          title="Manage Topics & Units"
                        >
                          <Layers className="w-3 h-3 text-nav-accent" />
                          <span>Topics</span>
                        </button>

                        <button
                          onClick={() =>
                            setSelectedOfferingForRoster({
                              subjectId: sub._id,
                              code: sub.code,
                              name: sub.name,
                              academicYear: assignment.academicYear,
                              semester: assignment.semester,
                              section: assignment.section || "A",
                              enrolledCount,
                            })
                          }
                          className="py-2 px-1.5 rounded-xl bg-nav-subtle hover:bg-nav-subtle text-nav-accent border border-nav-line hover:border-nav-accent/40 text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          title="View Enrolled Students Roster"
                        >
                          <Users className="w-3 h-3" />
                          <span>Roster</span>
                        </button>

                        <button
                          onClick={() =>
                            navigate(`/faculty/lectures?offeringId=${assignment._id}`)
                          }
                          className="py-2 px-1.5 rounded-xl bg-nav-subtle hover:bg-nav-subtle text-nav-ink border border-nav-line hover:border-nav-accent/40 text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          title="View Uploaded Lectures for this course"
                        >
                          <Video className="w-3 h-3 text-nav-accent" />
                          <span>Lectures</span>
                        </button>

                        <button
                          onClick={() =>
                            navigate("/faculty/upload", { state: { subjectId: sub._id, offeringId: assignment._id } })
                          }
                          className="py-2 px-1.5 rounded-xl bg-nav-accent/15 hover:bg-nav-accent/25 text-nav-accent border border-nav-accent/30 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          title="Upload Lecture Video"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Upload</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

        {/* ============================================================== */}
        </div><aside className="work-panel"><h2>Recent uploads</h2><QueryPanel query={uploads}>
          {uploads.data?.map(item => <article className="notice" key={item._id}>
            <Link className="action-link" to={"/lectures/" + item._id}>{item.title}</Link>
            <p>{new Date(item.createdAt).toLocaleDateString()}</p>
          </article>)}
          {!uploads.data?.length && <p>Your dated lecture uploads will appear here. <Link className="action-link" to="/faculty/upload">Upload a lecture</Link></p>}
        </QueryPanel></aside></div>
        {/* ENROLLED STUDENTS ROSTER MODAL */}
        {/* ============================================================== */}
        <AnimatePresence>
          {selectedOfferingForRoster && (
            <EnrolledStudentsModal
              offering={selectedOfferingForRoster}
              open={Boolean(selectedOfferingForRoster)}
              onClose={() => setSelectedOfferingForRoster(null)}
            />
          )}
        </AnimatePresence>

        {/* ============================================================== */}
        {/* TOPICS MANAGEMENT MODAL FOR SELECTED SUBJECT */}
        {/* ============================================================== */}
        <AnimatePresence>
          {selectedSubjectForTopics && (
            <WorkspaceDialog label="Course topics" onClose={() => setSelectedSubjectForTopics(null)}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="relative w-full max-w-2xl rounded-2xl bg-nav-surface border border-nav-line shadow-2xl p-6 z-10 space-y-6"
              >
                <div className="flex items-center justify-between pb-4 border-b border-nav-line">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-nav-accent px-2 py-0.5 rounded bg-nav-accent/10 border border-nav-accent/20">
                        {selectedSubjectForTopics.code}
                      </span>
                      <span className="text-xs text-nav-muted">Curriculum Management</span>
                    </div>
                    <h3 className="text-lg font-bold text-nav-ink mt-1">
                      {selectedSubjectForTopics.name} · {selectedSubjectForTopics.code} · Sem {selectedSubjectForTopics.semester} · Sec {selectedSubjectForTopics.section}
                    </h3>
                  </div>
                  <button
                    aria-label="Close" onClick={() => setSelectedSubjectForTopics(null)}
                    className="p-1 rounded-lg text-nav-muted hover:text-nav-ink hover:bg-nav-subtle transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Create Topic Form */}
                <form
                  onSubmit={handleCreateTopic}
                  className="p-4 rounded-xl bg-nav-subtle border border-nav-line space-y-3"
                >
                  <h4 className="text-xs font-bold uppercase tracking-wider text-nav-accent flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Curriculum Topic / Unit</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="e.g. Unit 3: Graph Traversal & BFS/DFS"
                        value={newTopicName}
                        onChange={(e) => setNewTopicName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-nav-surface border border-nav-line text-xs text-nav-ink placeholder-nav-muted/50 focus:outline-none focus:border-nav-accent"
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        placeholder="Unit Number"
                        value={newTopicOrder}
                        onChange={(e) => setNewTopicOrder(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-nav-surface border border-nav-line text-xs text-nav-ink placeholder-nav-muted/50 focus:outline-none focus:border-nav-accent"
                      />
                    </div>
                  </div>

                  {topicError && (
                    <p className="text-xs text-nav-danger flex items-center gap-1">
                      <X className="w-3 h-3" />
                      <span>{topicError}</span>
                    </p>
                  )}
                  {topicSuccess && (
                    <p className="text-xs text-nav-success flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{topicSuccess}</span>
                    </p>
                  )}

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={createTopicMutation.isPending}
                      className="px-4 py-1.5 rounded-xl bg-nav-accent hover:bg-nav-accent-hover text-nav-canvas font-bold text-xs flex items-center gap-1.5 shadow-md shadow-nav-accent/20 disabled:opacity-50 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {createTopicMutation.isPending ? "Adding Topic..." : "Add Topic"}
                      </span>
                    </button>
                  </div>
                </form>

                {/* Published Topics List */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-nav-muted">
                    Published Units ({topicsList.length})
                  </h4>

                  {topicsQuery.isLoading ? (
                    <div className="py-8 text-center text-xs text-nav-muted">
                      Loading curriculum topics...
                    </div>
                  ) : topicsQuery.isError ? <QueryPanel query={topicsQuery}/> : topicsList.length === 0 ? (
                    <div className="py-8 text-center rounded-xl bg-nav-subtle/50 border border-nav-line text-xs text-nav-muted">
                      No topics added yet. Add a new unit using the form above.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {topicsList.map((topic) => (
                        <div
                          key={topic._id}
                          className="p-3 rounded-xl bg-nav-subtle border border-nav-line flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-lg bg-nav-accent/15 text-nav-accent flex items-center justify-center font-mono font-bold text-[11px]">
                              {topic.order}
                            </span>
                            <span className="text-xs font-semibold text-nav-ink">
                              {topic.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() =>
                                navigate(`/topics/${topic._id}/lectures?offeringId=${selectedSubjectForTopics.offeringId}&semester=${selectedSubjectForTopics.semester}`)
                              }
                              className="px-2.5 py-1 rounded-lg bg-nav-surface hover:bg-nav-subtle text-nav-ink border border-nav-line text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                              title="View all video lectures for this unit"
                            >
                              <Play className="w-3 h-3 text-nav-accent" />
                              <span>View Lectures</span>
                            </button>
                            <button
                              onClick={() =>
                                navigate("/faculty/upload", {
                                  state: {
                                    subjectId: selectedSubjectForTopics._id,
                                    offeringId: selectedSubjectForTopics.offeringId,
                                    topicId: topic._id,
                                  },
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-nav-accent/15 hover:bg-nav-accent/25 text-nav-accent text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Upload className="w-3 h-3" />
                              <span>Upload</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            </WorkspaceDialog>
          )}
        </AnimatePresence>

        {/* ============================================================== */}
        {/* REQUEST SUBJECT MODAL */}
        {/* ============================================================== */}
        <AnimatePresence>
          {showRequestSubjectModal && (
            <WorkspaceDialog label="Request subject" onClose={() => setShowRequestSubjectModal(false)}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="relative w-full max-w-md rounded-2xl bg-nav-surface border border-nav-line shadow-2xl p-6 z-10 space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-nav-line">
                  <h4 className="text-base font-bold text-nav-ink">
                    Request Course Addition
                  </h4>
                  <button
                    aria-label="Close" onClick={() => setShowRequestSubjectModal(false)}
                    className="p-1 text-nav-muted hover:text-nav-ink"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {requestError && (
                  <div className="p-3 rounded-xl bg-nav-danger/15 border border-nav-danger/30 text-nav-danger-ink text-xs">
                    {requestError}
                  </div>
                )}

                {requestSubmitted ? (
                  <div className="p-4 rounded-xl bg-nav-success/15 border border-nav-success/30 text-nav-success-ink text-xs flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                    <span>Subject request submitted to Admin for semester catalogue review.</span>
                  </div>
                ) : (
                  <form onSubmit={handleRequestSubject} className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-nav-muted mb-1">
                          Course Code <span className="text-nav-highlight">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. CS402"
                          value={requestedSubjectCode}
                          onChange={(e) => setRequestedSubjectCode(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-nav-muted mb-1">
                          Department <span className="text-nav-highlight">*</span>
                        </label>
                        <select
                          value={requestedSubjectDepartment}
                          onChange={(e) => setRequestedSubjectDepartment(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                        >
                          <option value="CSE">Computer Science and Engineering</option>
                          <option value="ECE">Electronics and Communication</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-nav-muted mb-1">
                        Subject Title <span className="text-nav-highlight">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Cloud Computing & Distributed Systems"
                        value={requestedSubjectName}
                        onChange={(e) => setRequestedSubjectName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label htmlFor="field-target-term" className="block text-xs font-semibold text-nav-muted mb-1">
                          Target Term
                        </label>
                        <select id="field-target-term"
                          value={requestedSubjectSemester}
                          onChange={(e) => setRequestedSubjectSemester(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                            <option key={sem} value={sem}>
                              Sem {sem} (Yr {Math.ceil(sem / 2)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="field-section" className="block text-xs font-semibold text-nav-muted mb-1">
                          Section
                        </label>
                        <select id="field-section"
                          value={requestedSubjectSection}
                          onChange={(e) => setRequestedSubjectSection(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                        >
                          <option value="A">Section A</option>
                          <option value="B">Section B</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="field-credits" className="block text-xs font-semibold text-nav-muted mb-1">
                          Credits
                        </label>
                        <select id="field-credits"
                          value={requestedSubjectCredits}
                          onChange={(e) => setRequestedSubjectCredits(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                        >
                          <option value={2}>2 Credits</option>
                          <option value={3}>3 Credits</option>
                          <option value={4}>4 Credits</option>
                          <option value={5}>5 Credits</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-nav-line">
                      <button
                        type="button"
                        onClick={() => setShowRequestSubjectModal(false)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-nav-muted hover:text-nav-ink"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={requestSubjectMutation.isPending}
                        className="px-5 py-2 rounded-xl text-xs font-bold bg-nav-accent hover:bg-nav-accent-hover text-nav-canvas shadow-md shadow-nav-accent/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {requestSubjectMutation.isPending && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        <span>{requestSubjectMutation.isPending ? "Submitting..." : "Submit Request"}</span>
                      </button>
                    </div>
                  </form>
                )}

              </motion.div>
            </WorkspaceDialog>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}

// =====================================================================
// ENROLLED STUDENTS ROSTER MODAL COMPONENT (FEATURE 3)
// =====================================================================
function EnrolledStudentsModal({ offering, open, onClose }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [exporting, setExporting] = useState(false);

  const subjectId = offering?.subjectId;
  const academicYear = offering?.academicYear;
  const semester = offering?.semester;
  const section = offering?.section;

  // Fetch verified roster from backend
  const rosterQuery = useQuery({
    queryKey: [
      "faculty-course-roster",
      subjectId,
      academicYear,
      semester,
      section,
      search,
      statusFilter,
      sortBy,
      sortOrder,
    ],
    queryFn: () =>
      getFacultyCourseRoster(subjectId, {
        academicYear,
        semester,
        section,
        search,
        status: statusFilter,
        sortBy,
        sortOrder,
      }),
    enabled: Boolean(open && subjectId),
    select: (res) => res.data.data,
  });

  const rosterData = rosterQuery.data;
  const students = rosterData?.students || [];
  const stats = rosterData?.stats || {
    totalEnrolled: 0,
    activeCount: 0,
    completedCount: 0,
    droppedCount: 0,
  };

  const handleExportCSV = async () => {
    try {
      setExporting(true);
      const res = await exportFacultyCourseRoster(subjectId, {
        academicYear,
        semester,
        section,
        status: statusFilter,
      });

      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Roster-${offering.code || "Course"}-Sem${semester}-${academicYear}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("CSV Export failed:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <WorkspaceDialog label="Student roster" onClose={onClose}>
              <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        className="relative w-full max-w-4xl rounded-2xl bg-nav-surface border border-nav-line shadow-2xl p-5 sm:p-6 z-10 space-y-6 max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-nav-line flex-shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-nav-accent px-2.5 py-0.5 rounded-lg bg-nav-accent/10 border border-nav-accent/30">
                {offering.code}
              </span>
              <span className="text-xs font-semibold text-nav-muted">
                AY {academicYear} • Semester {semester} • Sec {section || "A"}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-nav-ink mt-1">
              {offering.name} — Enrolled Student Roster
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              disabled={exporting || students.length === 0}
              className="px-3.5 py-2 rounded-xl bg-nav-subtle hover:bg-nav-subtle text-nav-ink border border-nav-line text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-nav-accent" />
              <span>{exporting ? "Generating CSV..." : "Export CSV"}</span>
            </button>
            <button
              aria-label="Close" onClick={onClose}
              className="p-1.5 rounded-xl text-nav-muted hover:text-nav-ink hover:bg-nav-subtle transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stats Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-shrink-0">
          <div className="p-3.5 rounded-xl bg-nav-subtle border border-nav-line">
            <p className="text-[11px] font-semibold text-nav-muted uppercase tracking-wider">
              Total Enrolled
            </p>
            <p className="text-xl sm:text-2xl font-mono font-extrabold text-nav-ink mt-0.5">
              {stats.totalEnrolled}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-nav-subtle border border-nav-line">
            <p className="text-[11px] font-semibold text-nav-success uppercase tracking-wider">
              Active Standing
            </p>
            <p className="text-xl sm:text-2xl font-mono font-extrabold text-nav-success mt-0.5">
              {stats.activeCount}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-nav-subtle border border-nav-line">
            <p className="text-[11px] font-semibold text-nav-accent uppercase tracking-wider">
              Offering Term
            </p>
            <p className="text-sm sm:text-base font-bold text-nav-ink mt-1.5">
              Sem {semester} ({academicYear})
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-nav-subtle border border-nav-line">
            <p className="text-[11px] font-semibold text-nav-muted uppercase tracking-wider">
              Course Section
            </p>
            <p className="text-sm sm:text-base font-bold text-nav-ink mt-1.5">
              Section {section || "A"}
            </p>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-2 rounded-xl bg-nav-subtle border border-nav-line flex-shrink-0">
          <div className="relative flex-1 flex items-center">
            <Search className="w-3.5 h-3.5 text-nav-muted absolute left-3 pointer-events-none" />
            <input
              type="text"
              aria-label="Search roster" placeholder="Search enrolled students by name or roll number (MIS)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 rounded-lg bg-nav-surface border border-nav-line text-xs text-nav-ink placeholder-nav-muted/50 focus:outline-none focus:border-nav-accent"
            />
            {search && (
              <button
                aria-label="Close" onClick={() => setSearch("")}
                className="absolute right-2.5 p-0.5 text-nav-muted hover:text-nav-ink"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-nav-surface border border-nav-line text-xs font-semibold text-nav-ink focus:outline-none focus:border-nav-accent"
            >
              <option value="active">Active Standing</option>
              <option value="all">All Records</option>
              <option value="completed">Completed / Historical</option>
              <option value="dropped">Dropped / Archived</option>
            </select>

            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [by, ord] = e.target.value.split("-");
                setSortBy(by);
                setSortOrder(ord);
              }}
              className="px-3 py-1.5 rounded-lg bg-nav-surface border border-nav-line text-xs font-semibold text-nav-ink focus:outline-none focus:border-nav-accent"
            >
              <option value="name-asc">Sort: Name (A-Z)</option>
              <option value="name-desc">Sort: Name (Z-A)</option>
              <option value="mis-asc">Sort: MIS (Asc)</option>
              <option value="mis-desc">Sort: MIS (Desc)</option>
              <option value="enrolledAt-desc">Sort: Enrolled (Newest)</option>
            </select>
          </div>
        </div>

        {/* Roster Table Content */}
        <div className="flex-1 overflow-y-auto border border-nav-line rounded-xl bg-nav-subtle/40">
          {rosterQuery.isLoading ? (
            <div className="p-12 text-center text-xs text-nav-muted flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-nav-accent" />
              <span>Loading enrolled students from institutional database...</span>
            </div>
          ) : rosterQuery.isError ? (
            <div className="p-8 text-center text-xs text-nav-danger space-y-2">
              <AlertCircle className="w-6 h-6 mx-auto text-nav-danger" />
              <p className="font-bold">Failed to load student roster</p>
              <p className="text-nav-muted">
                {rosterQuery.error?.response?.data?.message ||
                  "Ensure you have teaching permissions for this course offering."}
              </p>
            </div>
          ) : students.length === 0 ? (
            <div className="p-12 text-center text-xs text-nav-muted space-y-2">
              <Users className="w-8 h-8 mx-auto text-nav-muted/60" />
              <p className="font-bold text-nav-ink">No Students Enrolled</p>
              <p className="max-w-xs mx-auto">
                {search || statusFilter !== "all"
                  ? "No students match your search or filter criteria."
                  : "No students are currently enrolled in this semester course offering."}
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-nav-surface border-b border-nav-line text-nav-muted uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4 font-bold">Scholar</th>
                  <th className="py-3 px-4 font-bold">Roll Number / MIS</th>
                  <th className="py-3 px-4 font-bold">Program & Dept</th>
                  <th className="py-3 px-4 font-bold">Standing</th>
                  <th className="py-3 px-4 font-bold">Section</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold">Enrolled Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nav-line/50">
                {students.map((student) => {
                  const dateStr = student.enrolledAt
                    ? new Date(student.enrolledAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : "—";

                  return (
                    <tr key={student._id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-nav-subtle border border-nav-line text-nav-accent font-bold text-[11px] flex items-center justify-center">
                            {student.name?.charAt(0) || "S"}
                          </div>
                          <div>
                            <p className="font-semibold text-nav-ink">{student.name}</p>
                            <p className="text-[10px] text-nav-muted">{student.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-nav-accent">
                        {student.mis}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium text-nav-ink">
                          {student.program || "B.Tech"}
                        </span>{" "}
                        <span className="text-nav-muted">({student.department})</span>
                      </td>
                      <td className="py-3 px-4 text-nav-muted">
                        Year {student.year} • Sem {student.semester}
                      </td>
                      <td className="py-3 px-4 font-mono text-nav-ink">
                        {student.section || "A"}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${
                            student.status === "completed"
                              ? "bg-nav-accent/15 text-nav-accent border-nav-accent/30"
                              : student.status === "dropped" || student.status === "archived"
                              ? "bg-nav-danger/15 text-nav-danger-ink border-nav-danger/30"
                              : "bg-nav-success/15 text-nav-success border-nav-success/30"
                          }`}
                        >
                          {student.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[11px] text-nav-muted">{dateStr}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="pt-2 flex items-center justify-between text-xs text-nav-muted flex-shrink-0">
          <span>
            Showing <strong className="text-nav-ink">{students.length}</strong> scholars in this
            offering
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-nav-subtle hover:bg-nav-subtle text-nav-ink border border-nav-line font-semibold transition-colors cursor-pointer"
          >
            Close Roster
          </button>
        </div>
      </motion.div>
            </WorkspaceDialog>
  );
}
