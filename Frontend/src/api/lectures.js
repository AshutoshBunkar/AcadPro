import api from "./axios";
import axios from "axios";

export const getLecturesByTopic = (topicId, offeringId) => api.get(`/lecture/topic/${topicId}`, { params: { offeringId } });
export const getLecture = (lectureId) => api.get(`/lecture/${lectureId}`);
export const getMyLectures = (params) => api.get("/lecture/my-lectures", { params });
export const deleteLecture = (lectureId) => api.delete(`/lecture/${lectureId}`);
export const directUpload = import.meta.env.VITE_MEDIA_STORAGE === "supabase";
export const uploadLecture = async (formData, onUploadProgress) => {
  if (directUpload) {
    const { video, ...fields } = Object.fromEntries(formData);
    const { data } = await api.post("/lecture/upload-session", { ...fields, size: video.size, mediaType: video.type });
    await axios.put(data.url, video, { headers: { "Content-Type": video.type }, onUploadProgress });
    return api.post("/lecture/upload", { ...fields, ticket: data.ticket });
  }
  return api.post("/lecture/upload", formData, {
    onUploadProgress,
    headers: { "Content-Type": "multipart/form-data" },
  });
};
