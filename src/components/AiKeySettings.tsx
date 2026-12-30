import { type FormEvent, useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { confirm } from "@/lib/dialogs"
import { getErrorMessage } from "@/lib/errors"
import AiKeyService from "@/services/aiKeyService"
import type { AiKey, AiProvider } from "@/types/type.ts"

const PROVIDERS: Record<AiProvider, { name: string; models: string }> = {
    openai: { name: "OpenAI", models: "https://developers.openai.com/api/docs/models" },
    anthropic: { name: "Anthropic", models: "https://platform.claude.com/docs/en/models/overview" },
    gemini: { name: "Google Gemini", models: "https://aistudio.google.com/docs/models" },
    openrouter: { name: "OpenRouter", models: "https://openrouter.ai/models" },
}

function KeyForm({ saved, onSaved, onCancel }: { saved: AiKey; onSaved: (key: AiKey) => void; onCancel?: () => void }) {
    const [provider, setProvider] = useState<AiProvider>(saved.provider ?? "openai")
    const [model, setModel] = useState(saved.model ?? "")
    const [key, setKey] = useState("")
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const { name, models } = PROVIDERS[provider]

    const save = async (event: FormEvent) => {
        event.preventDefault()
        try {
            setIsSaving(true)
            setError(null)
            onSaved(await AiKeyService.save({ provider, model: model.trim(), key: key.trim() }))
            toast.success(`Your ${name} key works and is saved`)
        } catch (err) {
            setError(getErrorMessage(err, "That didn't work. Check the key and the model name for typing mistakes."))
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <form className="max-w-md space-y-4" onSubmit={(event) => void save(event)}>
            <div className="space-y-2">
                <label htmlFor="ai-key-provider" className="block text-sm font-medium">Provider</label>
                <Select id="ai-key-provider" value={provider} disabled={isSaving}
                        onChange={(event) => { setProvider(event.target.value as AiProvider); setModel("") }}>
                    {Object.entries(PROVIDERS).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}
                </Select>
            </div>
            <div className="space-y-2">
                <label htmlFor="ai-key-model" className="block text-sm font-medium">Model</label>
                <Input id="ai-key-model" value={model} onChange={(event) => setModel(event.target.value)} maxLength={200} required
                       disabled={isSaving} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="ai-key-model-help" />
                <p id="ai-key-model-help" className="text-sm text-muted-foreground">
                    Used for every AI feature. Copy its exact name from{" "}
                    <a href={models} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">{name}'s model list</a>.
                </p>
            </div>
            <div className="space-y-2">
                <label htmlFor="ai-key-secret" className="block text-sm font-medium">API key</label>
                <Input id="ai-key-secret" type="password" value={key} onChange={(event) => setKey(event.target.value)} maxLength={500} required
                       disabled={isSaving} autoComplete="off" aria-describedby="ai-key-secret-help" />
                <p id="ai-key-secret-help" className="text-sm text-muted-foreground">
                    Stored encrypted. Saving sends one short test message with it.
                </p>
            </div>
            {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
            <div className="flex gap-2">
                <Button type="submit" disabled={isSaving || !model.trim() || !key.trim()}>
                    {isSaving ? <Spinner className="h-4 w-4" /> : null}
                    {isSaving ? "Checking..." : "Check and save"}
                </Button>
                {onCancel ? <Button type="button" variant="outline" disabled={isSaving} onClick={onCancel}>Cancel</Button> : null}
            </div>
        </form>
    )
}

export default function AiKeySettings() {
    const [saved, setSaved] = useState<AiKey | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [isReplacing, setIsReplacing] = useState(false)
    const [isRemoving, setIsRemoving] = useState(false)

    const load = useCallback(async () => {
        try {
            setLoadError(null)
            setSaved(await AiKeyService.get())
        } catch (err) {
            setLoadError(getErrorMessage(err, "We couldn't load your AI key."))
        }
    }, [])

    useEffect(() => {
        void load()
    }, [load])

    const remove = async () => {
        if (!(await confirm({
            title: "Remove your AI key?", description: "AI features go back to this server's own AI. Your key keeps working elsewhere until you delete it at the provider.",
            action: "Remove key", destructive: true,
        }))) return
        try {
            setIsRemoving(true)
            setSaved(await AiKeyService.remove())
            toast.success("AI key removed")
        } catch (err) {
            toast.error(getErrorMessage(err, "We couldn't remove your key. Please try again."))
        } finally {
            setIsRemoving(false)
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Your AI key</CardTitle>
                <CardDescription>
                    Optional. AI features use your own account at an AI provider, which bills you for them. That includes
                    looking for events in new mail, every 15 minutes while StudyBuddy is open, if Gmail is connected.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {loadError ? (
                    <Alert variant="destructive">
                        <AlertDescription className="space-y-3">
                            <p>{loadError}</p>
                            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
                        </AlertDescription>
                    </Alert>
                ) : !saved ? <Skeleton className="h-9 w-full max-w-md" /> : saved.provider && !isReplacing ? (
                    <div className="space-y-4">
                        <p className="text-sm">
                            Using your <span className="font-medium">{PROVIDERS[saved.provider].name}</span> key ending
                            in <span className="font-mono">{saved.last4}</span>, with the
                            model <span className="break-all font-mono">{saved.model}</span>.
                        </p>
                        <div className="flex gap-2">
                            {saved.available ? <Button type="button" variant="outline" disabled={isRemoving} onClick={() => setIsReplacing(true)}>Replace</Button> : null}
                            <Button type="button" variant="outline" disabled={isRemoving} onClick={() => void remove()}>Remove</Button>
                        </div>
                    </div>
                ) : saved.available ? (
                    <KeyForm saved={saved} onSaved={(key) => { setSaved(key); setIsReplacing(false) }}
                             onCancel={isReplacing ? () => setIsReplacing(false) : undefined} />
                ) : (
                    <p className="text-sm text-muted-foreground">
                        This server can't store keys yet. Whoever runs it has to set <code>INTEGRATIONS_KEY</code> in the backend's <code>.env</code> first.
                    </p>
                )}
            </CardContent>
        </Card>
    )
}
