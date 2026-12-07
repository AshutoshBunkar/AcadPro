import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import ProtectedRoute from "./components/ProtectedRoute";
import { ROLES } from "./constants";

import LoginPage from "./pages/LoginPage";
import AccountLinkPage from "./pages/AccountLinkPage";
import SignupPage from "./pages/SignupPage";
const StudentProfilePage = lazy(() => import("./pages/StudentProfilePage"));
const StudentDashboard = lazy(() => import("./pages/StudentDashboard"));
const TopicsPage = lazy(() => import("./pages/TopicsPage"));
const LecturesPage = lazy(() => import("./pages/LecturesPage"));
const LecturePlayerPage = lazy(() => import("./pages/LecturePlayerPage"));
const FacultyDashboard = lazy(() => import("./pages/FacultyDashboard"));
const FacultyProfilePage = lazy(() => import("./pages/FacultyProfilePage"));
const FacultyLecturesPage = lazy(() => import("./pages/FacultyLecturesPage"));
const UploadLecturePage = lazy(() => import("./pages/UploadLecturePage"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminProfilePage = lazy(() => import("./pages/AdminProfilePage"));
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  const location = useLocation();

  return (
    <Suspense fallback={<p role="status" className="p-5">Loading workspace…</p>}>
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/account/:purpose" element={<AccountLinkPage />} />
        <Route path="/activate" element={<Navigate to="/signup" replace />} />
        <Route path="/signup" element={<SignupPage />} />

        <Route path="/student/profile" element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]}><StudentProfilePage /></ProtectedRoute>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.STUDENT]}>
              <StudentDashboard key={location.key} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subjects/:subjectId/topics"
          element={
            <ProtectedRoute allowedRoles={[ROLES.STUDENT, ROLES.FACULTY, ROLES.ADMIN]}>
              <TopicsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/topics/:topicId/lectures"
          element={
            <ProtectedRoute allowedRoles={[ROLES.STUDENT, ROLES.FACULTY, ROLES.ADMIN]}>
              <LecturesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lectures/:lectureId"
          element={
            <ProtectedRoute allowedRoles={[ROLES.STUDENT, ROLES.FACULTY, ROLES.ADMIN]}>
              <LecturePlayerPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/faculty/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.FACULTY]}>
              <FacultyDashboard key={location.key} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/faculty/lectures"
          element={
            <ProtectedRoute allowedRoles={[ROLES.FACULTY]}>
              <FacultyLecturesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/faculty/profile"
          element={
            <ProtectedRoute allowedRoles={[ROLES.FACULTY]}>
              <FacultyProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/faculty/upload"
          element={
            <ProtectedRoute allowedRoles={[ROLES.FACULTY]}>
              <UploadLecturePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <AdminDashboard key={location.key} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/profile"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <AdminProfilePage />
            </ProtectedRoute>
          }
        />

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AnimatePresence>
    </Suspense>
  );
}
