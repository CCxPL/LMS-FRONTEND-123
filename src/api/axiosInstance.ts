import axios, { type InternalAxiosRequestConfig } from "axios";
import { createSingleFlight } from "../services/singleFlight";

export const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ||
    (import.meta.env.DEV ? "http://localhost:5000/api" : "/api")).replace(/\/$/, "");

type SessionRequest = InternalAxiosRequestConfig & { _retry?: boolean; _sessionRefresh?: string | null; _sentAccess?: string | null };
const refreshOnce = createSingleFlight<string>();
const axiosInstance = axios.create({baseURL: API_BASE_URL,headers:{"Content-Type":"application/json"}});

axiosInstance.interceptors.request.use(config => {
    const req = config as SessionRequest;
    // A replay must never execute under a different logged-in account.
    if (req._retry && req._sessionRefresh !== localStorage.getItem("refreshToken")) {
        return Promise.reject(new Error("Session changed; request cancelled."));
    }
    req._sessionRefresh = localStorage.getItem("refreshToken");
    req._sentAccess = localStorage.getItem("accessToken");
    if (req._sentAccess) req.headers.set("Authorization", `Bearer ${req._sentAccess}`);
    else req.headers.delete("Authorization");
    return req;
});
function clearSession(expected: string | null | undefined, event?: string) {
    if (expected !== localStorage.getItem("refreshToken")) return;
    localStorage.removeItem("accessToken");localStorage.removeItem("refreshToken");localStorage.removeItem("lms_auth_user");
    if (event) window.dispatchEvent(new CustomEvent(event));
    else window.location.href = "/login";
}
axiosInstance.interceptors.response.use(response => response, async error => {
    const request = error.config as SessionRequest | undefined;
    const status = error.response?.status;
    const code = error.response?.data?.code;
    if (status === 409 && code === "DEVICE_CONFLICT") {
        window.dispatchEvent(new CustomEvent("device-conflict",{detail:{message:error.response.data.message}}));
        throw error;
    }
    if (status === 401 && (code === "SESSION_REPLACED" || code === "WEEKLY_EXPIRED")) {
        if(request) clearSession(request._sessionRefresh,code === "SESSION_REPLACED" ? "session-replaced" : undefined);
        throw error;
    }
    if (status !== 401 || code !== "TOKEN_EXPIRED" || !request || request._retry) throw error;
    const refresh = request._sessionRefresh;
    if (refresh !== localStorage.getItem("refreshToken")) throw error;
    if (!refresh) { clearSession(refresh);throw error; }
    request._retry = true;
    try {
        const current = localStorage.getItem("accessToken");
        if (!current || current === request._sentAccess) {
            await refreshOnce(refresh, async () => {
                const result = await axios.post(`${API_BASE_URL}/auth/refresh-token`,{refreshToken:refresh});
                const token = result.data?.data?.accessToken;
                if (typeof token !== "string" || !token) throw new Error("Invalid refresh response");
                if (localStorage.getItem("refreshToken") !== refresh) throw new Error("Session changed");
                localStorage.setItem("accessToken",token);
                window.dispatchEvent(new Event("access-token-refreshed"));
                return token;
            });
        }
        if (localStorage.getItem("refreshToken") !== refresh) throw error;
        return axiosInstance(request);
    } catch (refreshError) {
        // Temporary network/server failures should not destroy a valid login.
        if (axios.isAxiosError(refreshError) && [400,401,403].includes(refreshError.response?.status ?? 0)) clearSession(refresh);
        throw refreshError;
    }
});
export default axiosInstance;
