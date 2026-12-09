import axios from "axios";
import { routeDemoRequest } from "./adminDemo";

export const apiBase = import.meta.env.MODE === "demo"
  ? window.location.origin
  : import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:10000" : window.location.origin);
const api = axios.create({
  // Keep the client fallback aligned with Backend/index.js. Deployments can
  // still override this with VITE_API_BASE_URL.
  withCredentials: true,
  headers: { "X-AcadPro-Client": "web" },
  baseURL: apiBase,
});

api.interceptors.request.use(routeDemoRequest);
export default api;

export function getErrorMessage(error) {
  const data = error?.response?.data;
  if (data?.message) {
    if (Array.isArray(data.errors) && data.errors.length) {
      return `${data.message}: ${data.errors.join(", ")}`;
    }
    return data.message;
  }
  if (error?.code === "ERR_NETWORK") {
    return "Cannot reach the server. Check your connection and try again.";
  }
  return "Something went wrong. Please try again.";
}
