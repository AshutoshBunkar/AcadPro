export function lastLectureKey(user) {
  const id = user?._id || user?.id;
  return id ? "acadpro.lastLecture." + id : null;
}
export function readLastLecture(key) {
  try { return key && JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
