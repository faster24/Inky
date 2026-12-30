import { type FormEvent, type RefObject, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { confirm, confirmDiscard } from "@/lib/dialogs"
import { getErrorMessage } from "@/lib/errors"
import PersonaService from "@/services/personaService"
import type { Persona, PersonaFields } from "@/types/type.ts"

const MAX_NOTES = 500
const EMPTY: PersonaFields = { name: "", tone: "friendly", length: "balanced", style: "direct", notes: "" }

const CHOICES: { key: "tone" | "length" | "style"; label: string; options: [string, string][] }[] = [
    { key: "tone", label: "Tone", options: [["friendly", "Friendly"], ["neutral", "Neutral"], ["strict", "Strict"], ["playful", "Playful"], ["formal", "Formal"]] },
    { key: "length", label: "Answer length", options: [["short", "Short"], ["balanced", "Balanced"], ["detailed", "Detailed"]] },
    {
        key: "style", label: "Teaching style",
        options: [["direct", "Explain directly"], ["questions", "Ask guiding questions"], ["exams", "Focus on exams"], ["analogies", "Use analogies"], ["examples", "Worked examples"]],
    },
]

const fieldsOf = ({ name, tone, length, style, notes }: PersonaFields): PersonaFields => ({ name, tone, length, style, notes })

type Props = {
    // Null makes a new one
    persona: Persona | null
    // Where the keyboard goes when the panel closes: the menu item that opened it is gone by then
    returnTo: RefObject<HTMLElement | null>
    onClose: () => void
    onSaved: (persona: Persona) => void
    onRemoved: (id: string) => void
}

export default function PersonaSheet({ persona, returnTo, onClose, onSaved, onRemoved }: Props) {
    const start = fieldsOf(persona ?? EMPTY)
    const [form, setForm] = useState(start)
    const [busy, setBusy] = useState(false)
    const set = (changes: Partial<PersonaFields>) => setForm((f) => ({ ...f, ...changes }))

    const close = async () => {
        if (!busy && (JSON.stringify(form) === JSON.stringify(start) || await confirmDiscard())) onClose()
    }
    const run = async (work: () => Promise<void>, fallback: string) => {
        try {
            setBusy(true)
            await work()
        } catch (err) {
            toast.error(getErrorMessage(err, fallback))
            setBusy(false)
        }
    }
    const save = (e: FormEvent) => {
        e.preventDefault()
        void run(async () => onSaved(await (persona ? PersonaService.update(persona.id, form) : PersonaService.create(form))), "We couldn't save the persona.")
    }
    const remove = async (target: Persona) => {
        if (await confirm({
            title: "Delete this persona?", description: `"${target.name}" will be deleted, and workspaces using it go back to StudyBuddy. Its replies stay in your chats.`,
            action: "Delete persona", destructive: true,
        })) void run(async () => {
            await PersonaService.remove(target.id)
            onRemoved(target.id)
        }, "We couldn't delete the persona.")
    }

    return (
        <Sheet open onOpenChange={(open) => { if (!open) void close() }}>
            <SheetContent className="w-full overflow-y-auto sm:max-w-md" onCloseAutoFocus={(e) => { e.preventDefault(); returnTo.current?.focus() }}>
                <SheetHeader>
                    <SheetTitle>{persona ? "Edit persona" : "New persona"}</SheetTitle>
                    <SheetDescription>You can use it in every workspace. A workspace's own instructions come first.</SheetDescription>
                </SheetHeader>
                <form className="mt-6 space-y-5" onSubmit={save}>
                    <div className="space-y-2">
                        <label htmlFor="persona-name" className="block text-sm font-medium">Name</label>
                        <Input id="persona-name" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={40} placeholder="e.g. Coach Kim" required />
                    </div>
                    {CHOICES.map(({ key, label, options }) => (
                        <div key={key} className="space-y-2">
                            <label htmlFor={`persona-${key}`} className="block text-sm font-medium">{label}</label>
                            <Select id={`persona-${key}`} value={form[key]} onChange={(e) => set({ [key]: e.target.value })}>
                                {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                            </Select>
                        </div>
                    ))}
                    <div className="space-y-2">
                        <label htmlFor="persona-notes" className="block text-sm font-medium">Anything else (optional)</label>
                        <Textarea id="persona-notes" value={form.notes} onChange={(e) => set({ notes: e.target.value })} maxLength={MAX_NOTES} rows={4}
                                  placeholder="e.g. Talk like a football coach and use sports examples." aria-describedby="persona-notes-help" />
                        <p id="persona-notes-help" className="flex justify-between gap-4 text-sm text-muted-foreground">
                            <span>How it talks, or a character to play.</span>
                            <span>{form.notes.length}/{MAX_NOTES}</span>
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button type="submit" disabled={busy || !form.name.trim()}>{busy ? <Spinner className="h-4 w-4" /> : null} {persona ? "Save" : "Create persona"}</Button>
                        <Button type="button" variant="ghost" onClick={() => void close()} disabled={busy}>Cancel</Button>
                        {persona ? (
                            <Button type="button" variant="ghost" className="ml-auto text-destructive hover:text-destructive" onClick={() => void remove(persona)} disabled={busy}>Delete</Button>
                        ) : null}
                    </div>
                </form>
            </SheetContent>
        </Sheet>
    )
}
