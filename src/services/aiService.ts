import type { Ai, AiChoice, AiKey, AiProvider } from "@/types/type.ts";
import instance from "./instance";

const AiService = {
    get: async (): Promise<Ai> => {
        const { data } = await instance.get<Ai>("/ai", { silent: true });
        return data;
    },

    pick: async (choice: AiChoice): Promise<Ai> => {
        const { data } = await instance.put<Ai>("/ai", { choice }, { silent: true });
        return data;
    },

    // Asks it a real question, so this can take up to a minute. Doesn't pick it
    test: async (choice: AiChoice): Promise<{ ok: boolean; message: string | null }> => {
        const { data } = await instance.post<{ ok: boolean; message: string | null }>("/ai/test", { choice }, { silent: true });
        return data;
    },

    getKey: async (): Promise<AiKey> => {
        const { data } = await instance.get<AiKey>("/ai-key", { silent: true });
        return data;
    },

    // Checked with the provider first, so this can take a while and fails with the reason. A saved key is also picked
    saveKey: async (fields: { provider: AiProvider; model: string; key: string }): Promise<AiKey> => {
        const { data } = await instance.put<AiKey>("/ai-key", fields, { silent: true });
        return data;
    },

    removeKey: async (): Promise<AiKey> => {
        const { data } = await instance.delete<AiKey>("/ai-key", { silent: true });
        return data;
    },
};

export default AiService;
