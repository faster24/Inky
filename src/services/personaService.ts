import type { Persona, PersonaFields, PersonaList } from "@/types/type.ts";
import instance from "./instance";

const personaUrl = (id: string) => `/personas/${encodeURIComponent(id)}`;

const PersonaService = {
    list: async (): Promise<PersonaList> => {
        const { data } = await instance.get<PersonaList>("/personas", { silent: true });
        return data;
    },

    // For the current workspace only
    select: async (id: string): Promise<void> => {
        await instance.put("/personas/selected", { id }, { silent: true });
    },

    create: async (fields: PersonaFields): Promise<Persona> => {
        const { data } = await instance.post<Persona>("/personas", fields, { silent: true });
        return data;
    },

    update: async (id: string, fields: PersonaFields): Promise<Persona> => {
        const { data } = await instance.patch<Persona>(personaUrl(id), fields, { silent: true });
        return data;
    },

    remove: async (id: string): Promise<void> => {
        await instance.delete(personaUrl(id), { silent: true });
    },
};

export default PersonaService;
