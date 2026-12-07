import WorkspaceDialog from "../components/common/WorkspaceDialog";
import QueryPanel from "../components/common/QueryPanel";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Key,
  Clock,
  MapPin,
  Phone,
  BookOpen,
  Edit3,
  CheckCircle2,
  X,
  Award,
} from "lucide-react";

import AppLayout from "../components/layout/AppLayout";
import { getFacultyProfile, updateFacultyProfile, changeFacultyPassword } from "../api/auth";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../api/axios";

const portfolioFields = {
  qualifications: "Qualifications", experience: "Experience", researchInterests: "Research interests",
  publications: "Publications", scholarUrl: "Scholar profile", professionalUrl: "Professional profile",
};

export default function FacultyProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Modals & form state
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Edit Profile form state
  const [portfolio, setPortfolio] = useState({});
  const [editName, setEditName] = useState("");
  const [editDesignation, setEditDesignation] = useState("");
  const [editSpecialization, setEditSpecialization] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editOfficeLocation, setEditOfficeLocation] = useState("");
  const [editOfficeHours, setEditOfficeHours] = useState("");
  const [editError, setEditError] = useState("");

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  // Fetch Faculty Profile
  const profileQuery = useQuery({
    queryKey: ["faculty-profile"],
    queryFn: getFacultyProfile,
    select: (res) => res.data.data,
  });

  const facultyData = profileQuery.data?.faculty || user;
  const assignments = profileQuery.data?.assignments || [];

  const openEditModal = () => {
    setPortfolio(Object.fromEntries(Object.keys(portfolioFields).map(key => [key, facultyData?.[key] || ""])));
    setEditName(facultyData?.name || "");
    setEditDesignation(facultyData?.designation || "");
    setEditSpecialization(facultyData?.specialization || "");
    setEditPhone(facultyData?.phone || "");
    setEditOfficeLocation(facultyData?.officeLocation || "");
    setEditOfficeHours(facultyData?.officeHours || "");
    setEditError("");
    setShowEditModal(true);
  };

  const openPasswordModal = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
    setPasswordSuccess("");
    setShowPasswordModal(true);
  };

  // Update Profile Mutation
  const updateProfileMutation = useMutation({
    mutationFn: (payload) => updateFacultyProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["faculty-profile"] });
      setShowEditModal(false);
      setToastMessage("Faculty profile updated successfully.");
      setTimeout(() => setToastMessage(""), 4000);
    },
    onError: (err) => {
      setEditError(getErrorMessage(err));
    },
  });

  // Change Password Mutation
  const changePasswordMutation = useMutation({
    mutationFn: (payload) => changeFacultyPassword(payload),
    onSuccess: () => {
      setPasswordSuccess("Security password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordSuccess("");
      }, 2000);
    },
    onError: (err) => {
      setPasswordError(getErrorMessage(err));
    },
  });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setEditError("");
    if (!editName.trim()) {
      setEditError("Full name is required.");
      return;
    }
    updateProfileMutation.mutate({
      name: editName.trim(),
      designation: editDesignation.trim(),
      specialization: editSpecialization.trim(),
      phone: editPhone.trim(),
      officeLocation: editOfficeLocation.trim(),
      officeHours: editOfficeHours.trim(),
      ...portfolio,
    });
  };

  const handleSavePassword = (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("All password fields are required.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters long.");
      return;
    }

    changePasswordMutation.mutate({
      currentPassword,
      newPassword,
    });
  };

  return (
    <AppLayout
      title="Faculty Profile & Credentials"
      subtitle="Institutional identity, office schedule, and security settings"
      fullWidth
    >
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Toast Notification */}
        {toastMessage && (
          <div className="p-4 rounded-2xl bg-nav-success/15 border border-nav-success/30 text-nav-success-ink text-xs flex items-center gap-2.5 animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 text-nav-success flex-shrink-0" />
            <span className="font-semibold">{toastMessage}</span>
          </div>
        )}

        <QueryPanel query={profileQuery}>
        {/* Profile Hero Header Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-nav-surface border border-nav-line shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-nav-accent/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
            <div className="flex min-w-0 items-center gap-3 sm:gap-5">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-nav-accent/25 to-nav-highlight/25 border-2 border-nav-accent/40 flex items-center justify-center text-nav-accent font-extrabold text-3xl shadow-xl flex-shrink-0">
                {facultyData?.name ? facultyData.name.charAt(0).toUpperCase() : "F"}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-nav-ink tracking-tight">
                    {facultyData?.name || "Faculty Member"}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-nav-accent/15 text-nav-accent border border-nav-accent/30 uppercase tracking-wider">
                    Faculty
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-nav-muted mt-1 font-medium">
                  {facultyData?.designation ? (
                    <span className="text-nav-ink">{facultyData.designation}</span>
                  ) : (
                    <span className="italic text-nav-muted/60">Designation not set</span>
                  )}{" "}
                  •{" "}
                  {facultyData?.department ? (
                    <span>{facultyData.department} Department</span>
                  ) : (
                    <span className="italic text-nav-muted/60">Department not set</span>
                  )}
                </p>
                <p className="text-xs text-nav-accent mt-0.5 font-mono">
                  {facultyData?.email}
                </p>
              </div>
            </div>

            <p className="text-sm text-nav-muted">Office hours<br/><strong>{facultyData?.officeHours || "Unrecorded"}</strong></p>
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <button
                onClick={openEditModal}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-nav-subtle hover:bg-nav-subtle text-nav-ink border border-nav-line text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-nav-accent" />
                <span>Edit Profile</span>
              </button>

              <button
                onClick={openPasswordModal}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-nav-accent/15 hover:bg-nav-accent/25 text-nav-accent border border-nav-accent/30 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Key className="w-3.5 h-3.5" />
                <span>Change Password</span>
              </button>
            </div>
          </div>
        </div>

        {/* Detailed Info Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Academic Details & Office Location */}
          <div className="p-6 rounded-2xl bg-nav-surface border border-nav-line shadow-xl space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-nav-line">
              <Award className="w-5 h-5 text-nav-accent" />
              <h3 className="text-sm font-bold text-nav-ink">
                Academic Specialization & Location
              </h3>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="text-nav-muted block mb-1 font-semibold uppercase tracking-wider text-[10px]">
                  Specialization Field
                </span>
                {facultyData?.specialization ? (
                  <p className="text-nav-ink font-medium text-sm">
                    {facultyData.specialization}
                  </p>
                ) : (
                  <p className="text-nav-muted/60 italic text-xs">
                    Not specified (Click &quot;Edit Profile&quot; to add)
                  </p>
                )}
              </div>

              <div>
                <span className="text-nav-muted block mb-1 font-semibold uppercase tracking-wider text-[10px]">
                  Campus Office Location
                </span>
                {facultyData?.officeLocation ? (
                  <p className="text-nav-ink font-medium flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-nav-accent flex-shrink-0" />
                    <span>{facultyData.officeLocation}</span>
                  </p>
                ) : (
                  <p className="text-nav-muted/60 italic text-xs flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-nav-muted/40 flex-shrink-0" />
                    <span>Not specified</span>
                  </p>
                )}
              </div>

              <div>
                <span className="text-nav-muted block mb-1 font-semibold uppercase tracking-wider text-[10px]">
                  Direct Phone / Intercom
                </span>
                {facultyData?.phone ? (
                  <p className="text-nav-ink font-mono flex items-center gap-2">
                    <Phone className="w-4 h-4 text-nav-accent flex-shrink-0" />
                    <span>{facultyData.phone}</span>
                  </p>
                ) : (
                  <p className="text-nav-muted/60 italic text-xs flex items-center gap-2">
                    <Phone className="w-4 h-4 text-nav-muted/40 flex-shrink-0" />
                    <span>Not provided</span>
                  </p>
                )}
              </div>

              <div>
                <span className="text-nav-muted block mb-1 font-semibold uppercase tracking-wider text-[10px]">
                  Student Office Hours & Availability
                </span>
                {facultyData?.officeHours ? (
                  <p className="text-nav-ink font-medium flex items-center gap-2">
                    <Clock className="w-4 h-4 text-nav-highlight flex-shrink-0" />
                    <span>{facultyData.officeHours}</span>
                  </p>
                ) : (
                  <p className="text-nav-muted/60 italic text-xs flex items-center gap-2">
                    <Clock className="w-4 h-4 text-nav-muted/40 flex-shrink-0" />
                    <span>Not specified</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Assigned Subjects Summary */}
          <div className="p-6 rounded-2xl bg-nav-surface border border-nav-line shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-nav-line">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-nav-accent" />
                <h3 className="text-sm font-bold text-nav-ink">
                  Active Teaching Assignments
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-nav-subtle text-nav-accent border border-nav-line">
                {assignments.length} offerings
              </span>
            </div>

            <div className="space-y-3">
              {assignments.length === 0 ? (
                <p className="text-xs text-nav-muted py-6 text-center">
                  No courses assigned to this profile yet.
                </p>
              ) : (
                assignments.map((a, idx) => (
                  <div
                    key={a._id || idx}
                    className="p-3 rounded-xl bg-nav-subtle/50 border border-nav-line flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-nav-accent mr-2">
                        {a.subjectId?.code || "SUB"}
                      </span>
                      <span className="font-semibold text-nav-ink">
                        {a.subjectId?.name || "Course Offering"}
                      </span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-nav-success/15 text-nav-success border border-nav-success/30">
                      Sem {a.semester} · Sec {a.section}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* EDIT PROFILE MODAL */}
        {/* ============================================================== */}
        {Object.keys(portfolioFields).some(key => facultyData?.[key]) && <section className="work-panel"><h2>Academic portfolio</h2>
          <dl className="identity-fields">{Object.entries(portfolioFields).filter(([key]) => facultyData[key]).map(([key,label]) =>
            <div key={key}><dt>{label}</dt><dd>{key.endsWith("Url") ? <a className="action-link" href={facultyData[key]}>{facultyData[key]}</a> : facultyData[key]}</dd></div>)}</dl>
        </section>}
        </QueryPanel>
        <AnimatePresence>
          {showEditModal && (
            <WorkspaceDialog label="Edit faculty profile" onClose={() => setShowEditModal(false)}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="relative w-full max-w-lg bg-nav-surface border border-nav-line rounded-2xl shadow-2xl p-6 sm:p-7 z-10 text-nav-ink space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-nav-line">
                  <h4 className="text-base font-bold text-nav-ink">
                    Edit Faculty Profile Information
                  </h4>
                  <button aria-label="Close" onClick={() => setShowEditModal(false)} className="p-1 text-nav-muted hover:text-nav-ink">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {editError && (
                  <div className="p-3 rounded-xl bg-nav-danger/15 border border-nav-danger/30 text-nav-danger-ink text-xs">
                    {editError}
                  </div>
                )}

                <form onSubmit={handleSaveProfile} className="space-y-3.5">
                  <div>
                    <label htmlFor="field-full-name" className="block text-xs font-semibold text-nav-muted mb-1">
                      Full Name
                    </label>
                    <input id="field-full-name"
                      type="text"
                      required
                      placeholder="Enter your full name"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="field-designation" className="block text-xs font-semibold text-nav-muted mb-1">
                        Designation
                      </label>
                      <input id="field-designation"
                        type="text"
                        placeholder="e.g. Associate Professor, Assistant Professor"
                        value={editDesignation}
                        onChange={(e) => setEditDesignation(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                      />
                    </div>
                    <div>
                      <label htmlFor="field-phone-number" className="block text-xs font-semibold text-nav-muted mb-1">
                        Phone Number
                      </label>
                      <input id="field-phone-number"
                        type="text"
                        placeholder="e.g. +91 98765 43210"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="field-specialization" className="block text-xs font-semibold text-nav-muted mb-1">
                      Specialization
                    </label>
                    <input id="field-specialization"
                      type="text"
                      placeholder="e.g. Distributed Systems & Algorithms"
                      value={editSpecialization}
                      onChange={(e) => setEditSpecialization(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                    />
                  </div>

                  <div>
                    <label htmlFor="field-office-location" className="block text-xs font-semibold text-nav-muted mb-1">
                      Office Location
                    </label>
                    <input id="field-office-location"
                      type="text"
                      placeholder="e.g. Academic Block A, Room 304"
                      value={editOfficeLocation}
                      onChange={(e) => setEditOfficeLocation(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                    />
                  </div>

                  <div>
                    <label htmlFor="field-office-hours-student-consultation-schedule" className="block text-xs font-semibold text-nav-muted mb-1">
                      Office Hours / Student Consultation Schedule
                    </label>
                    <input id="field-office-hours-student-consultation-schedule"
                      type="text"
                      placeholder="e.g. Mon, Wed: 3:00 PM - 5:00 PM"
                      value={editOfficeHours}
                      onChange={(e) => setEditOfficeHours(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                    />
                  </div>

                  <details className="profile-id"><summary>Academic portfolio</summary>
                    {Object.entries(portfolioFields).map(([key,label]) => <label className="block my-3 text-sm" key={key}>{label}
                      <input className="block w-full rounded-lg p-2 bg-nav-surface border border-nav-line" type={key.endsWith("Url") ? "url" : "text"}
                        maxLength={key.endsWith("Url") ? 2048 : 1200} value={portfolio[key] || ""} onChange={e => setPortfolio({ ...portfolio, [key]: e.target.value })}/>
                    </label>)}
                  </details>
                  <div className="flex justify-end gap-3 pt-3 border-t border-nav-line">
                    <button
                      type="button"
                      onClick={() => setShowEditModal(false)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-nav-muted hover:text-nav-ink"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={updateProfileMutation.isPending}
                      className="px-5 py-2 rounded-xl text-xs font-bold bg-nav-accent hover:bg-nav-accent-hover text-nav-canvas shadow-md shadow-nav-accent/20"
                    >
                      {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              </motion.div>
            </WorkspaceDialog>
          )}
        </AnimatePresence>

        {/* ============================================================== */}
        {/* CHANGE PASSWORD MODAL */}
        {/* ============================================================== */}
        <AnimatePresence>
          {showPasswordModal && (
            <WorkspaceDialog label="Change password" onClose={() => setShowPasswordModal(false)}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="relative w-full max-w-md bg-nav-surface border border-nav-line rounded-2xl shadow-2xl p-6 z-10 text-nav-ink space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-nav-line">
                  <h4 className="text-base font-bold text-nav-ink">
                    Change Account Password
                  </h4>
                  <button aria-label="Close" onClick={() => setShowPasswordModal(false)} className="p-1 text-nav-muted hover:text-nav-ink">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {passwordError && (
                  <div className="p-3 rounded-xl bg-nav-danger/15 border border-nav-danger/30 text-nav-danger-ink text-xs">
                    {passwordError}
                  </div>
                )}
                {passwordSuccess && (
                  <div className="p-3 rounded-xl bg-nav-success/15 border border-nav-success/30 text-nav-success-ink text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    <span>{passwordSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleSavePassword} className="space-y-3.5">
                  <div>
                    <label htmlFor="field-current-password" className="block text-xs font-semibold text-nav-muted mb-1">
                      Current Password
                    </label>
                    <input id="field-current-password"
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                    />
                  </div>

                  <div>
                    <label htmlFor="field-new-password" className="block text-xs font-semibold text-nav-muted mb-1">
                      New Password
                    </label>
                    <input id="field-new-password"
                      type="password"
                      required
                      placeholder="Min 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                    />
                  </div>

                  <div>
                    <label htmlFor="field-confirm-new-password" className="block text-xs font-semibold text-nav-muted mb-1">
                      Confirm New Password
                    </label>
                    <input id="field-confirm-new-password"
                      type="password"
                      required
                      placeholder="Repeat new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-3 border-t border-nav-line">
                    <button
                      type="button"
                      onClick={() => setShowPasswordModal(false)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-nav-muted hover:text-nav-ink"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={changePasswordMutation.isPending}
                      className="px-5 py-2 rounded-xl text-xs font-bold bg-nav-highlight hover:bg-[#FF66AE] text-nav-ink shadow-md shadow-nav-highlight/20"
                    >
                      {changePasswordMutation.isPending ? "Updating..." : "Update Password"}
                    </button>
                  </div>
                </form>
              </motion.div>
            </WorkspaceDialog>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
