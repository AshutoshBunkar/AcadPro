import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Upload,
  Plus,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  FileVideo,
  X,
  ArrowRight,
} from "lucide-react";

import AppLayout from "../components/layout/AppLayout";
import { getFacultyProfile } from "../api/auth";
import { getTopics, createTopic } from "../api/topics";
import { directUpload, uploadLecture } from "../api/lectures";
import { getErrorMessage } from "../api/axios";

export default function UploadLecturePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [selectedOffering, setSelectedOffering] = useState(location.state?.offeringId || "");
  const [progress, setProgress] = useState(0);
  const [topicId, setTopicId] = useState(location.state?.topicId || "");
  const [creatingTopic, setCreatingTopic] = useState(location.state?.mode === "topic");
  const [newTopicName, setNewTopicName] = useState("");
  const [newTopicOrder, setNewTopicOrder] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const profileQuery = useQuery({
    queryKey: ["faculty-profile"],
    queryFn: getFacultyProfile,
    select: (res) => res.data.data,
  });

  const offerings = profileQuery.data?.activeAssignments || [];
  const offering = offerings.find(a => a._id === selectedOffering);
  const subjectId = offering?.subjectId?._id || "";

  const topicsQuery = useQuery({
    queryKey: ["topics", subjectId],
    queryFn: () => getTopics(subjectId),
    select: (res) => res.data.data,
    enabled: Boolean(subjectId),
  });

  const topics = topicsQuery.data || [];

  const createTopicMutation = useMutation({
    mutationFn: () =>
      createTopic({ subjectId, name: newTopicName.trim(), order: Number(newTopicOrder) }),
    onSuccess: (res) => {
      const created = res.data.data;
      queryClient.invalidateQueries({ queryKey: ["topics", subjectId] });
      setTopicId(created._id);
      setCreatingTopic(false);
      setNewTopicName("");
      setNewTopicOrder("");
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (formData) => uploadLecture(formData, e => setProgress(Math.round((e.progress || 0) * 100))),
    onSuccess: () => {
      setSuccessMessage("Lecture video published and added to curriculum successfully.");
      setTitle("");
      setDescription("");
      setVideoFile(null);
      queryClient.invalidateQueries({ queryKey: ["lectures", "topic", topicId] });
      queryClient.invalidateQueries({ queryKey: ["faculty-lectures"] });
      queryClient.invalidateQueries({ queryKey: ["faculty-profile"] });
    },
  });

  const handleCreateTopic = (e) => {
    e.preventDefault();
    setFormError("");
    if (!newTopicName.trim() || !newTopicOrder) {
      setFormError("Topic name and sequential order are required.");
      return;
    }
    createTopicMutation.mutate();
  };

  const handleUpload = (e) => {
    e.preventDefault();
    setFormError("");
    setSuccessMessage("");

    if (!subjectId) {
      setFormError("Please select a subject.");
      return;
    }
    if (!topics.some(topic => topic._id === topicId)) {
      setFormError("Please select an existing topic or create a new topic first.");
      return;
    }
    if (!title.trim()) {
      setFormError("Lecture title is required.");
      return;
    }
    if (!videoFile) {
      setFormError("A video file is required (.mp4, .webm, or .mkv).");
      return;
    }

    const formData = new FormData();
    if (directUpload && (videoFile.size > 40_000_000 || !["video/mp4", "video/webm"].includes(videoFile.type))) {
      setFormError("Choose an MP4 or WebM file up to 40 MB.");
      return;
    }
    setProgress(0);
    formData.append("offeringId", offering._id);
    formData.append("topicId", topicId);
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("video", videoFile);

    uploadMutation.mutate(formData);
  };

  return (
    <AppLayout
      title="Upload Lecture Recording"
      subtitle="Publish course lecture recordings for your assigned students"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Navigation Breadcrumbs */}
        <div className="flex items-center justify-between pb-4 border-b border-nav-line">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/faculty/dashboard")}
              className="p-2 rounded-xl bg-nav-surface hover:bg-nav-subtle border border-nav-line text-nav-muted hover:text-nav-ink transition-colors focus-visible:ring-2 focus-visible:ring-nav-accent"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-nav-muted">Faculty Hub</span>
                <span className="text-xs text-nav-line">/</span>
                <span className="text-xs font-semibold text-nav-accent">Upload</span>
              </div>
              <h2 className="text-lg font-bold text-nav-ink tracking-tight">
                Publish New Video Lecture
              </h2>
            </div>
          </div>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="p-4 rounded-2xl bg-nav-success/15 border border-nav-success/30 text-nav-success-ink text-xs flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-nav-success flex-shrink-0" />
              <span className="font-semibold">{successMessage}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate("/faculty/lectures")}
                className="px-3 py-1.5 rounded-lg bg-nav-success text-nav-canvas font-bold text-xs flex items-center gap-1 hover:bg-[#34D399] transition-all cursor-pointer"
              >
                <span>View in My Lectures</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setSuccessMessage("")}
                className="p-1 hover:text-nav-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {(formError || uploadMutation.isError || createTopicMutation.isError) && (
          <div className="p-4 rounded-2xl bg-nav-danger/15 border border-nav-danger/30 text-nav-danger-ink text-xs flex items-center gap-2.5 animate-in fade-in">
            <AlertCircle className="w-5 h-5 text-nav-danger flex-shrink-0" />
            <span>
              {formError ||
                getErrorMessage(uploadMutation.error || createTopicMutation.error)}
            </span>
          </div>
        )}

        {/* Main Upload Card */}
        <div className="bg-nav-surface border border-nav-line rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <form onSubmit={handleUpload} className="space-y-5">
            {/* Subject Selector */}
            <div>
              <label className="block text-xs font-semibold text-nav-muted mb-1.5">
                Target Subject / Course
              </label>
              <select
                aria-label="Course offering" value={offering?._id || ""}
                onChange={e => { setSelectedOffering(e.target.value); setTopicId(""); }}
                required
                className="w-full px-4 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-sm text-nav-ink focus:outline-none focus:border-nav-accent transition-all"
              >
                <option value="">-- Choose Assigned Subject --</option>
                {offerings.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.subjectId.code} / {a.subjectId.name} / {a.academicYear} / Sem {a.semester} / {a.section}
                  </option>
                ))}
              </select>
            </div>

            {/* Topic Selection or Inline Creation */}
            {subjectId && (
              <div className="p-4 rounded-xl bg-nav-subtle/60 border border-nav-line space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-nav-muted">
                    Curriculum Topic / Module
                  </label>
                  <button
                    type="button"
                    onClick={() => setCreatingTopic(!creatingTopic)}
                    className="text-xs font-semibold text-nav-accent hover:text-nav-accent-hover flex items-center gap-1 transition-colors"
                  >
                    {creatingTopic ? "Choose existing topic" : "+ Create new topic"}
                  </button>
                </div>

                {creatingTopic ? (
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          placeholder="Topic Name (e.g. Dynamic Programming)"
                          aria-label="Topic name" value={newTopicName}
                          onChange={(e) => setNewTopicName(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl bg-nav-surface border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                        />
                      </div>
                      <div>
                        <input
                          type="number"
                          placeholder="Order / Unit (e.g. 1)"
                          aria-label="Topic order" value={newTopicOrder}
                          onChange={(e) => setNewTopicOrder(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl bg-nav-surface border border-nav-line text-xs text-nav-ink focus:outline-none focus:border-nav-accent"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCreateTopic}
                      disabled={createTopicMutation.isPending}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-nav-highlight hover:bg-[#FF66AE] text-nav-ink shadow-md disabled:opacity-50 transition-all flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{createTopicMutation.isPending ? "Creating Topic..." : "Save Topic"}</span>
                    </button>
                  </div>
                ) : (
                  <select
                    aria-label="Topic" value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl bg-nav-surface border border-nav-line text-xs sm:text-sm text-nav-ink focus:outline-none focus:border-nav-accent transition-all"
                  >
                    <option value="">-- Choose Existing Topic --</option>
                    {topics.map((t) => (
                      <option key={t._id} value={t._id}>
                        Unit {t.order}: {t.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Lecture Title */}
            <div>
              <label className="block text-xs font-semibold text-nav-muted mb-1.5">
                Lecture Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Lecture 04: Bellman-Ford & Shortest Paths"
                aria-label="Lecture title" value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-sm text-nav-ink placeholder-nav-muted/50 focus:outline-none focus:border-nav-accent focus:ring-1 focus:ring-nav-accent transition-all"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-nav-muted mb-1.5">
                Lecture Notes & Summary (Optional)
              </label>
              <textarea
                rows={4}
                placeholder="Key concepts discussed, reading assignments, and textbook chapter references..."
                aria-label="Lecture notes" value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-sm text-nav-ink placeholder-nav-muted/50 focus:outline-none focus:border-nav-accent focus:ring-1 focus:ring-nav-accent transition-all resize-y"
              />
            </div>

            {/* Video File Upload Dropzone */}
            <div>
              <label className="block text-xs font-semibold text-nav-muted mb-1.5">
                Video Media File
              </label>
              <div className="relative border-2 border-dashed border-nav-line hover:border-nav-accent/50 rounded-2xl p-6 text-center bg-nav-subtle/40 hover:bg-nav-subtle/70 transition-all cursor-pointer">
                <input
                  aria-label="Lecture video" type="file"
                  accept={directUpload ? "video/mp4,video/webm" : "video/*"}
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="space-y-2 pointer-events-none">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-nav-surface border border-nav-line flex items-center justify-center text-nav-accent">
                    {videoFile ? (
                      <FileVideo className="w-6 h-6 text-nav-success" />
                    ) : (
                      <Upload className="w-6 h-6 text-nav-accent" />
                    )}
                  </div>
                  {videoFile ? (
                    <div>
                      <p className="text-sm font-bold text-nav-ink">{videoFile.name}</p>
                      <p className="text-xs text-nav-success mt-0.5 font-medium">
                        {(videoFile.size / (1024 * 1024)).toFixed(2)} MB  Ready to upload
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-semibold text-nav-ink">
                        Click or drag & drop video recording here
                      </p>
                      <p className="text-xs text-nav-muted mt-0.5">
                        {directUpload ? "MP4 or WebM Â· Max 40 MB" : "MP4, WebM, or MKV Â· Max 500 MB"}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={uploadMutation.isPending}
              className="w-full py-3.5 px-6 rounded-xl font-bold text-sm bg-gradient-to-r from-nav-accent to-nav-accent hover:from-nav-accent-hover hover:to-nav-accent text-nav-canvas shadow-lg shadow-nav-accent/20 flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-nav-accent"
            >
              {uploadMutation.isPending ? (
                <>
                  <span className="w-4 h-4 border-2 border-nav-canvas border-t-transparent rounded-full animate-spin"></span>
                  <span>{progress < 100 ? "Uploading " + progress + "%" : "Publishing recording."}</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Publish Video Lecture to Students</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
