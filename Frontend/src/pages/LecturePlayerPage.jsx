import { apiBase } from "../api/axios";
import { lastLectureKey } from "../utils/lastLecture";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  Lock,
  MessageSquare,
  Send,
  Sparkles,
  Settings,
} from "lucide-react";

import AppLayout from "../components/layout/AppLayout";
import ErrorState from "../components/common/ErrorState";
import { getLecture } from "../api/lectures";
import { getComments, postComment, postReply } from "../api/comments";
import { useAuth } from "../context/useAuth";
import { formatDate } from "../utils/format";
import { QUALITY_OPTIONS, buildQualityUrl } from "../utils/cloudinaryQuality";
import { ROLES } from "../constants";

function VideoPlayer({ lecture }) {
  const videoRef = useRef(null);
  const [quality, setQuality] = useState("720p");
  const pendingSeek = useRef(null);

  const handleQualityChange = (e) => {
    const video = videoRef.current;
    if (video) {
      pendingSeek.current = { time: video.currentTime, wasPlaying: !video.paused };
    }
    setQuality(e.target.value);
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (video && pendingSeek.current) {
      video.currentTime = pendingSeek.current.time;
      if (pendingSeek.current.wasPlaying) {
        video.play().catch(() => {});
      }
      pendingSeek.current = null;
    }
  };

  return (
    <div className="rounded-2xl bg-nav-surface border border-nav-line p-3 sm:p-4 shadow-2xl">
      <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-nav-line">
        <video
          ref={videoRef}
          crossOrigin={lecture.cloudinaryPublicId?.startsWith("supabase/") ? "anonymous" : lecture.mediaType ? "use-credentials" : undefined}
            src={lecture.mediaType ? apiBase + lecture.videoUrl : buildQualityUrl(lecture.videoUrl, quality)}
          poster={lecture.thumbnailUrl}
          controls
          onLoadedMetadata={handleLoadedMetadata}
          className="w-full h-full object-contain"
        />
      </div>

      {/* Video Controls Bar */}
      <div className="flex items-center justify-between mt-3 px-1 text-xs">
        <div className="flex items-center gap-2 text-nav-muted">
          <Sparkles className="w-4 h-4 text-nav-accent" />
          <span>High-definition institutional stream</span>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="quality-select" className="text-xs text-nav-muted font-medium flex items-center gap-1">
            <Settings className="w-3.5 h-3.5 text-nav-accent" />
            <span>Resolution:</span>
          </label>
          <select
            id="quality-select"
            value={quality}
            onChange={handleQualityChange}
            className="px-2.5 py-1 rounded-lg bg-nav-subtle border border-nav-line text-xs font-semibold text-nav-ink focus:outline-none focus:border-nav-accent"
          >
            {QUALITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

function CommentItem({ comment, canReply, onReply, isReplying }) {
  const [replyText, setReplyText] = useState("");
  const [open, setOpen] = useState(false);
  const replies = comment.replies || [];
  const hasReply = replies.length > 0;

  const submitReply = () => {
    if (!replyText.trim()) return;
    onReply(comment._id, replyText.trim(), () => {
      setReplyText("");
      setOpen(false);
    });
  };

  return (
    <div className="p-4 rounded-xl bg-nav-subtle/60 border border-nav-line space-y-3">
      {/* Student Question Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-nav-surface border border-nav-line flex items-center justify-center text-nav-accent text-xs font-bold flex-shrink-0">
            {comment.studentId?.name ? comment.studentId.name.charAt(0).toUpperCase() : "S"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-nav-ink">
                {comment.studentId?.name || "Student"}
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-nav-accent/10 text-nav-accent font-medium">
                Student
              </span>
            </div>
            <span className="text-[10px] text-nav-muted">
              {formatDate(comment.createdAt)}
            </span>
          </div>
        </div>

        {canReply && (
          <button
            onClick={() => setOpen(!open)}
            className="text-xs font-semibold text-nav-accent hover:text-nav-accent-hover transition-colors cursor-pointer"
          >
            {open ? "Cancel" : hasReply ? "Add Follow-up Reply" : "Reply as Faculty"}
          </button>
        )}
      </div>

      {/* Question Text */}
      <p className="text-xs sm:text-sm text-nav-ink leading-relaxed pl-10">
        {comment.text || comment.comment}
      </p>

      {/* Reply Thread */}
      {hasReply && (
        <div className="space-y-2 ml-8 mt-2">
          {replies.map((reply, idx) => (
            <div
              key={reply._id || idx}
              className="p-3 rounded-xl bg-nav-surface border-l-2 border-nav-highlight border-t border-r border-b border-nav-line space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-nav-highlight/20 flex items-center justify-center text-nav-highlight text-[10px] font-bold">
                    F
                  </span>
                  <span className="font-semibold text-nav-highlight text-xs">
                    {reply.facultyId?.name || "Faculty Instructor"}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-nav-highlight/15 text-nav-highlight font-bold uppercase">
                    Official Response
                  </span>
                </div>
                <span className="text-[10px] text-nav-muted">
                  {formatDate(reply.createdAt)}
                </span>
              </div>
              <p className="text-xs text-nav-ink leading-relaxed pl-7">
                {reply.text || reply.reply}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Faculty Reply Input Box */}
      {open && canReply && (
        <div className="ml-8 mt-3 space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Write official response to student question..."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submitReply();
                }
              }}
              className="flex-1 px-3 py-2 rounded-xl bg-nav-surface border border-nav-line text-xs text-nav-ink placeholder-nav-muted/50 focus:outline-none focus:border-nav-accent"
            />
            <button
              onClick={submitReply}
              disabled={isReplying || !replyText.trim()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-nav-highlight hover:bg-[#FF66AE] text-nav-ink shadow-md disabled:opacity-50 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isReplying ? "Posting..." : "Post Reply"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LecturePlayerPage() {
  const { lectureId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, role } = useAuth();

  const isArchived = searchParams.get("archived") === "true";
  const isReference = searchParams.get("reference") === "true";
  const semester = searchParams.get("semester");

  const [questionText, setQuestionText] = useState("");

  const lectureQuery = useQuery({
    queryKey: ["lecture", lectureId],
    queryFn: () => getLecture(lectureId),
    select: (res) => res.data.data,
  });

  const commentsQuery = useQuery({
    queryKey: ["comments", lectureId],
    queryFn: () => getComments(lectureId),
    select: (res) => res.data.data,
  });

  const postCommentMutation = useMutation({
    mutationFn: (text) => postComment({ lectureId, text, comment: text }),
    onSuccess: () => {
      setQuestionText("");
      queryClient.invalidateQueries({ queryKey: ["comments", lectureId] });
    },
  });

  const postReplyMutation = useMutation({
    mutationFn: ({ commentId, reply }) =>
      postReply({ commentId, text: reply, reply }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", lectureId] });
    },
  });

  const lecture = lectureQuery.data;
  const storageKey = lastLectureKey(user);
  const search = searchParams.toString();
  useEffect(() => {
    if (role !== ROLES.STUDENT || !storageKey || !lecture?._id) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ id: lecture._id, search: search ? "?" + search : "" }));
    } catch { /* Private browsing can disable storage. */ }
  }, [role, storageKey, lecture?._id, search]);
  const comments = commentsQuery.data || [];
  const uploaderId = lecture?.uploadedBy?._id || lecture?.uploadedBy;
  const currentUserId = user?._id || user?.id;
  const isUploader =
    role === ROLES.FACULTY &&
    Boolean(uploaderId && currentUserId && String(uploaderId) === String(currentUserId));

  const handleAskQuestion = (e) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    postCommentMutation.mutate(questionText.trim());
  };

  const handleReply = (commentId, reply, callback) => {
    postReplyMutation.mutate({ commentId, reply }, { onSuccess: callback });
  };

  return (
    <AppLayout
      title={lecture?.title || "Lecture Theater"}
      subtitle={
        lecture?.topicId?.name
          ? `Module: ${lecture.topicId.name}`
          : "Video Lecture Stream & Academic Q&A"
      }
    >
      <div className="space-y-6">
        {/* Navigation Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-nav-line">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-xl bg-nav-surface hover:bg-nav-subtle border border-nav-line text-nav-muted hover:text-nav-ink transition-colors focus-visible:ring-2 focus-visible:ring-nav-accent"
              aria-label="Back to lectures"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-nav-muted">Topic</span>
                <span className="text-xs text-nav-line">/</span>
                <span className="text-xs font-semibold text-nav-accent">Lecture Playback</span>
              </div>
              <h2 className="text-lg font-bold text-nav-ink tracking-tight">
                {lecture?.title || "Loading Lecture..."}
              </h2>
            </div>
          </div>

          {isArchived && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-nav-warning/10 border border-nav-warning/30 text-nav-warning text-xs font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>Archived  Semester {semester || "Past"}</span>
            </div>
          )}
        </div>

        {/* Loading State */}
        {lectureQuery.isLoading && (
          <div className="p-12 text-center rounded-2xl bg-nav-surface border border-nav-line animate-pulse">
            <div className="h-64 rounded-xl bg-nav-subtle mb-4" />
            <div className="h-4 w-1/3 bg-nav-subtle rounded mx-auto" />
          </div>
        )}

        {/* Error State */}
        {lectureQuery.isError && (
          <ErrorState error={lectureQuery.error} onRetry={lectureQuery.refetch} />
        )}

        {/* Main Video & Details */}
        {lecture && (
          <div className="space-y-6">
            <VideoPlayer lecture={lecture} />

            {/* Lecture Meta & Description */}
            <div className="p-5 rounded-2xl bg-nav-surface border border-nav-line shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-nav-line">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-nav-subtle border border-nav-line flex items-center justify-center text-nav-accent font-bold">
                    {lecture.uploadedBy?.name ? lecture.uploadedBy.name.charAt(0).toUpperCase() : "P"}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-nav-ink">
                      {lecture.uploadedBy?.name || "Professor"}
                    </p>
                    <p className="text-[11px] text-nav-muted">
                      Instructor  Academic Faculty
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-nav-muted">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-nav-accent" />
                    <span>Uploaded {formatDate(lecture.createdAt)}</span>
                  </div>
                  {isUploader && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-nav-highlight/15 text-nav-highlight border border-nav-highlight/30">
                      Your Upload
                    </span>
                  )}
                </div>
              </div>

              {lecture.description && (
                <div>
                  <h4 className="text-xs font-semibold text-nav-muted uppercase tracking-wider mb-1.5">
                    Lecture Description & Topics Covered
                  </h4>
                  <p className="text-xs sm:text-sm text-nav-ink leading-relaxed whitespace-pre-wrap">
                    {lecture.description}
                  </p>
                </div>
              )}
            </div>

            {/* Q&A Discussions Section */}
            <div className="p-5 sm:p-6 rounded-2xl bg-nav-surface border border-nav-line shadow-xl space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-nav-line">
                <div className="flex items-center gap-2.5">
                  <MessageSquare className="w-5 h-5 text-nav-accent" />
                  <h3 className="text-base font-bold text-nav-ink">
                    Discussion & Academic Q&A
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-nav-subtle text-nav-muted border border-nav-line">
                    {comments.length}
                  </span>
                </div>
              </div>

              {/* Ask Question Box for Students (or notice if archived / faculty view) */}
              {isArchived || isReference ? (
                <div className="p-3.5 rounded-xl bg-nav-warning/10 border border-nav-warning/30 text-xs text-nav-warning flex items-center gap-2">
                  <Lock className="w-4 h-4 flex-shrink-0" />
                  <span>{isReference ? "Reference lecture discussions are available to read." : "This discussion is archived. You can read earlier questions and replies."}</span>
                </div>
              ) : role === ROLES.STUDENT ? (
                <form onSubmit={handleAskQuestion} className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ask a question about this lecture or timestamp..."
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-nav-subtle border border-nav-line text-sm text-nav-ink placeholder-nav-muted/50 focus:outline-none focus:border-nav-accent focus:ring-1 focus:ring-nav-accent transition-all"
                    />
                    <button
                      type="submit"
                      disabled={postCommentMutation.isPending || !questionText.trim()}
                      className="px-5 py-2.5 rounded-xl font-bold text-xs bg-nav-accent hover:bg-nav-accent-hover text-nav-canvas shadow-md shadow-nav-accent/20 flex items-center gap-1.5 disabled:opacity-50 transition-all cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{postCommentMutation.isPending ? "Posting..." : "Ask Question"}</span>
                    </button>
                  </div>
                </form>
              ) : role === ROLES.FACULTY && isUploader ? (
                <div className="p-3 rounded-xl bg-nav-accent/10 border border-nav-accent/30 text-xs text-nav-accent flex items-center justify-between">
                  <span>
                    You are the instructor for this lecture. You can reply directly to student questions below.
                  </span>
                </div>
              ) : role === ROLES.FACULTY ? (
                <div className="p-3 rounded-xl bg-nav-subtle border border-nav-line text-xs text-nav-muted flex items-center gap-2">
                  <span>
                    Viewing as faculty. Official responses to doubts can only be provided by the uploading instructor ({lecture.uploadedBy?.name || "assigned instructor"}).
                  </span>
                </div>
              ) : null}

              {/* Error messages */}
              {postCommentMutation.isError && (
                <ErrorState error={postCommentMutation.error} />
              )}
              {postReplyMutation.isError && (
                <ErrorState error={postReplyMutation.error} />
              )}

              {/* Comments List */}
              {commentsQuery.isError && (
                <ErrorState error={commentsQuery.error} onRetry={commentsQuery.refetch} />
              )}
              {commentsQuery.isLoading && (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-20 rounded-xl bg-nav-subtle animate-pulse" />
                  ))}
                </div>
              )}

              {commentsQuery.isSuccess && comments.length === 0 && (
                <div className="text-center py-8 text-xs text-nav-muted">
                  No questions asked yet for this lecture. Have a doubt? Be the first to start the discussion!
                </div>
              )}

              {commentsQuery.isSuccess && comments.length > 0 && (
                <div className="space-y-3">
                  {comments.map((comment) => (
                    <CommentItem
                      key={comment._id}
                      comment={comment}
                      canReply={isUploader}
                      onReply={handleReply}
                      isReplying={postReplyMutation.isPending}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
