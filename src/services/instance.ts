import axios, { type InternalAxiosRequestConfig } from "axios";
import { toast } from "sonner";
import { getWorkspaceId } from "@/lib/workspace";

const API_PREFIX = (import.meta.env.VITE_API_PREFIX || "/api").trim();
const NORMALIZED_API_PREFIX = API_PREFIX.startsWith("/") ? API_PREFIX : `/${API_PREFIX}`;
const RAW_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");
export const API_BASE_URL = import.meta.env.DEV
    ? NORMALIZED_API_PREFIX
    : RAW_API_BASE_URL
        ? `${RAW_API_BASE_URL}${NORMALIZED_API_PREFIX}`
        : NORMALIZED_API_PREFIX;

const instance = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
});

// Every request says which workspace it's about
instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const workspaceId = getWorkspaceId();
    if (workspaceId) {
        config.headers["X-Workspace-Id"] = workspaceId;
    }
    return config;
});

declare module "axios" {
    interface AxiosRequestConfig {
        // Set when the caller shows its own inline error, so the global toast doesn't duplicate it
        silent?: boolean;
    }
}

// Extract a readable message from error responses
const getErrorMessage = (err: {
    response?: { status: number; data?: { detail?: string; message?: string } };
}): string => {
    const detail = err.response?.data?.detail;
    const message = err.response?.data?.message;

    if (typeof detail === "string") return detail;
    if (typeof message === "string") return message;

    switch (err.response?.status) {
        case 400: return "Bad request. Please check your input.";
        case 403: return "You don't have permission to perform this action.";
        case 404: return "The requested resource was not found.";
        case 409: return "A conflict occurred. Please try again.";
        case 422: return "Validation failed. Please check your input.";
        case 429: return "Too many requests. Please slow down.";
        case 500: return "Server error. Please try again later.";
        case 503: return "Service unavailable. Please try again later.";
        default:  return "An unexpected error occurred.";
    }
};

// Show a toast for every error the caller doesn't show itself
instance.interceptors.response.use(
    (res) => res,
    (err: {
        response?: { status: number; data?: { detail?: string; message?: string } };
        config?: InternalAxiosRequestConfig;
    }) => {
        if (!err.config?.silent) {
            toast.error(err.response ? getErrorMessage(err) : "Inky's backend isn't answering. Check that it's running.");
        }
        return Promise.reject(err);
    }
);

export default instance;
