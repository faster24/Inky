import type { AdminOverview, AdminUserRow } from "@/types/type.ts";
import instance from "./instance";

const AdminService = {
    overview: async (): Promise<AdminOverview> => {
        const { data } = await instance.get<AdminOverview>("/admin/overview", { silent: true });
        return data;
    },

    setPaused: async (paused: boolean): Promise<void> => {
        await instance.post("/admin/pause", { paused }, { silent: true });
    },

    users: async (): Promise<AdminUserRow[]> => {
        const { data } = await instance.get<{ users: AdminUserRow[] }>("/admin/users", { silent: true });
        return data.users;
    },

    setBlocked: async (uid: string, blocked: boolean): Promise<void> => {
        await instance.post(`/admin/users/${encodeURIComponent(uid)}/${blocked ? "block" : "unblock"}`, null, { silent: true });
    },
};

export default AdminService;
