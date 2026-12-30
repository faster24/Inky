import type { AiKey, AiProvider } from "@/types/type.ts";
import instance from "./instance";

const AiKeyService = {
    get: async (): Promise<AiKey> => {
        const { data } = await instance.get<AiKey>("/ai-key", { silent: true });
        return data;
    },

    // Checked with the provider first, so this can take a while and fails with the reason
    save: async (fields: { provider: AiProvider; model: string; key: string }): Promise<AiKey> => {
        const { data } = await instance.put<AiKey>("/ai-key", fields, { silent: true });
        return data;
    },

    remove: async (): Promise<AiKey> => {
        const { data } = await instance.delete<AiKey>("/ai-key", { silent: true });
        return data;
    },
};

export default AiKeyService;
