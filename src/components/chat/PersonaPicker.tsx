import { useRef, useState } from "react"
import { Bot, ChevronDown, Pencil, Plus } from "lucide-react"
import { toast } from "sonner"

import PersonaSheet from "@/components/chat/PersonaSheet"
import { InkyFace } from "@/components/Inky"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { getErrorMessage } from "@/lib/errors"
import PersonaService from "@/services/personaService"
import type { Persona, PersonaList } from "@/types/type.ts"

const MAX_PERSONAS = 10

type Props = { personas: PersonaList; name: string; disabled: boolean; onChange: (personas: PersonaList) => void }

/** Who answers in this workspace's chat, and the student's own personas. */
export default function PersonaPicker({ personas, name, disabled, onChange }: Props) {
    const [editing, setEditing] = useState<Persona | "new" | null>(null)
    // Not used to disable the button: the keyboard returns to it while a new persona is still being picked
    const [busy, setBusy] = useState(false)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const { built_in, custom, selected } = personas
    const current = custom.find((p) => p.id === selected)
    const full = custom.length >= MAX_PERSONAS

    const choose = async (id: string, list = personas) => {
        try {
            setBusy(true)
            await PersonaService.select(id)
            onChange({ ...list, selected: id })
            toast.success(`${[...list.built_in, ...list.custom].find((p) => p.id === id)?.name} will write the next reply`)
        } catch (err) {
            toast.error(getErrorMessage(err, "We couldn't switch the persona."))
        } finally {
            setBusy(false)
        }
    }

    const saved = (persona: Persona) => {
        const isNew = editing === "new"
        const list = { ...personas, custom: isNew ? [...custom, persona] : custom.map((p) => (p.id === persona.id ? persona : p)) }
        onChange(list)
        setEditing(null)
        if (isNew) void choose(persona.id, list)
    }

    const removed = (id: string) => {
        onChange({ ...personas, custom: custom.filter((p) => p.id !== id), selected: selected === id ? built_in[0].id : selected })
        setEditing(null)
    }

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button ref={triggerRef} type="button" variant="outline" size="sm" disabled={disabled} aria-label={`Persona: ${name}. Change persona`}>
                        {selected === built_in[0].id ? <InkyFace className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                        <span className="max-w-40 truncate">{name}</span>
                        <ChevronDown className="h-4 w-4 opacity-60" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-72">
                    <DropdownMenuRadioGroup value={selected} onValueChange={(id) => { if (id !== selected && !busy) void choose(id) }}>
                        <DropdownMenuLabel>Personas</DropdownMenuLabel>
                        {built_in.map((p) => (
                            <DropdownMenuRadioItem key={p.id} value={p.id}>
                                <span className="min-w-0">
                                    <span className="block font-medium">{p.name}</span>
                                    <span className="block text-xs text-muted-foreground">{p.description}</span>
                                </span>
                            </DropdownMenuRadioItem>
                        ))}
                        {custom.length ? <DropdownMenuLabel>Your personas</DropdownMenuLabel> : null}
                        {custom.map((p) => (
                            <DropdownMenuRadioItem key={p.id} value={p.id}><span className="truncate">{p.name}</span></DropdownMenuRadioItem>
                        ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    {current ? (
                        <DropdownMenuItem onSelect={() => setEditing(current)}>
                            <Pencil /> <span className="truncate">Edit {current.name}</span>
                        </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem disabled={full} onSelect={() => setEditing("new")}>
                        <Plus /> {full ? `You have ${MAX_PERSONAS} personas, the most you can have` : "New persona"}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            {editing ? (
                <PersonaSheet persona={editing === "new" ? null : editing} returnTo={triggerRef} onClose={() => setEditing(null)} onSaved={saved} onRemoved={removed} />
            ) : null}
        </>
    )
}
