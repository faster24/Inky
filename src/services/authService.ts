import type { Accounts, UpdateProfileRequest, User } from "../types/type.ts";
import instance from "./instance";

const AuthService = {
    getCurrentUser: async (): Promise<User> => {
        const {data} = await instance.get<User>("/auth/me");
        return data;
    },

    updateProfile: async (payload: UpdateProfileRequest): Promise<User> => {
        const {data} = await instance.patch<User>("/auth/me", payload, {silent: true});
        return data;
    },

    accounts: async (): Promise<Accounts> => {
        const {data} = await instance.get<Accounts>("/auth/accounts", {silent: true});
        return data;
    },

    pickAccount: async (uid: string): Promise<void> => {
        await instance.put("/auth/account", {uid}, {silent: true});
    },

    // Changes nothing in the account. The next page load asks which one to open
    unpickAccount: async (): Promise<void> => {
        await instance.delete("/auth/account", {silent: true});
    },
};

export default AuthService;
