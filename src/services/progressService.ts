import { TIMEZONE } from "@/lib/events";
import type { StudyProgress } from "@/types/type.ts";
import instance from "./instance";

const ProgressService = {
    today: async (): Promise<StudyProgress> => {
        const { data } = await instance.get<StudyProgress>("/progress/today", { params: { tz: TIMEZONE }, silent: true });
        return data;
    },
};

export default ProgressService;
