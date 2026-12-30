import { type FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { confirm } from "@/lib/dialogs"
import { getErrorMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"
import AiService from "@/services/aiService"
import type { Ai, AiChoice, AiKey, AiProvider } from "@/types/type.ts"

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
            onSaved(await AiService.saveKey({ provider, model: model.trim(), key: key.trim() }))
            toast.success(`Your ${name} key works. Inky uses it now`)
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

const dollars = (n: number) => `$${n.toFixed(2)}`

function Choice({ id, name, badge, checked, disabled, onPick, children }: {
    id: AiChoice; name: string; badge?: string; checked: boolean; disabled: boolean; onPick: () => void; children: ReactNode
}) {
    return (
        <div className={cn("space-y-3 rounded-lg border p-4", checked && "border-primary")}>
            <label className={cn("flex items-center gap-3 font-medium", disabled && "text-muted-foreground")}>
                <input type="radio" name="ai" value={id} checked={checked} disabled={disabled} onChange={onPick} className="size-4 shrink-0 accent-primary" />
                <span className="min-w-0 flex-1">{name}</span>
                {badge ? <Badge variant="outline">{badge}</Badge> : null}
            </label>
            <div className="space-y-3 pl-7 text-sm">{children}</div>
        </div>
    )
}

function TestButton({ choice, name, children }: { choice: AiChoice; name: string; children?: ReactNode }) {
    const [isTesting, setIsTesting] = useState(false)
    const [result, setResult] = useState<{ ok: boolean; message: string | null } | null>(null)

    const test = async () => {
        try {
            setIsTesting(true)
            setResult(null)
            setResult(await AiService.test(choice))
        } catch (err) {
            setResult({ ok: false, message: getErrorMessage(err, "The test didn't finish. Please try again.") })
        } finally {
            setIsTesting(false)
        }
    }

    return (
        <div>
            <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" disabled={isTesting} onClick={() => void test()} aria-label={`Test ${name}`}>
                    {isTesting ? <Spinner className="h-4 w-4" /> : null}
                    {isTesting ? "Waiting for an answer..." : "Test"}
                </Button>
                {children}
            </div>
            <div aria-live="polite">
                {result?.ok ? <p className="mt-3">{name} answered. It's ready to use.</p> : null}
                {result && !result.ok ? <Alert variant="destructive" className="mt-3"><AlertDescription>{result.message}</AlertDescription></Alert> : null}
            </div>
        </div>
    )
}

export default function AiSettings() {
    const [ai, setAi] = useState<Ai | null>(null)
    const [saved, setSaved] = useState<AiKey | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [isBusy, setIsBusy] = useState(false)
    // The key form is open: to add the first key, or to replace the saved one
    const [isAddingKey, setIsAddingKey] = useState(false)
    const card = useRef<HTMLDivElement>(null)
    const linkedHere = useLocation().hash === "#ai"

    const load = useCallback(async () => {
        try {
            setLoadError(null)
            const [nextAi, nextKey] = await Promise.all([AiService.get(), AiService.getKey()])
            setAi(nextAi)
            setSaved(nextKey)
        } catch (err) {
            setLoadError(getErrorMessage(err, "We couldn't load your AI settings."))
        }
    }, [])

    useEffect(() => {
        void load()
    }, [load])

    const isLoaded = ai !== null
    useEffect(() => {
        if (linkedHere && isLoaded) card.current?.scrollIntoView()
    }, [linkedHere, isLoaded])

    const pick = async (choice: AiChoice, name: string) => {
        try {
            setIsBusy(true)
            setAi(await AiService.pick(choice))
            setIsAddingKey(false)
            toast.success(`Inky uses ${name} now`)
        } catch (err) {
            toast.error(getErrorMessage(err, "We couldn't switch the AI. Please try again."))
        } finally {
            setIsBusy(false)
        }
    }

    const removeKey = async () => {
        if (!(await confirm({
            title: "Remove your API key?", description: "Inky forgets it. It keeps working elsewhere until you delete it at the provider.",
            action: "Remove key", destructive: true,
        }))) return
        try {
            setIsBusy(true)
            setSaved(await AiService.removeKey())
            setAi(await AiService.get())
            toast.success("API key removed")
        } catch (err) {
            toast.error(getErrorMessage(err, "We couldn't remove your key. Please try again."))
        } finally {
            setIsBusy(false)
        }
    }

    const hasKey = Boolean(saved?.provider)
    const selected = isAddingKey && !hasKey ? "key" : ai?.using

    return (
        <Card id="ai" ref={card} className="scroll-mt-20">
            <CardHeader>
                <CardTitle>AI</CardTitle>
                <CardDescription>
                    Pick what answers in Inky. Your questions, notes and mail go only to the one you pick, on your own plan. If Gmail
                    is connected, that includes looking for events in new mail every 15 minutes while Inky is open.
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
                ) : !ai || !saved ? <Skeleton className="h-64 w-full max-w-2xl" /> : (
                    <fieldset className="max-w-2xl space-y-3" disabled={isBusy}>
                        <legend className="sr-only">What answers in Inky</legend>
                        {ai.using === null ? <p className="text-sm">No AI is set up yet. Install one of these tools on this computer, or add an API key.</p> : null}

                        {ai.clis.map(({ id, name, login, installed }) => (
                            <Choice key={id} id={id} name={name} badge={installed ? undefined : "Not installed"} checked={selected === id}
                                    disabled={!installed} onPick={() => void pick(id, name)}>
                                <p className="text-muted-foreground">
                                    {installed ? "Sign in once by running " : "After installing it, sign in by running "}
                                    <code className="whitespace-nowrap font-mono text-foreground">{login}</code> in a terminal on this computer.
                                </p>
                                {id === "gemini" ? (
                                    <p className="text-muted-foreground">
                                        Google's terms limit using this sign-in from other software, and it can suspend accounts over it. A Google Gemini API key avoids that.
                                    </p>
                                ) : null}
                                {installed ? <TestButton choice={id} name={name} /> : null}
                            </Choice>
                        ))}

                        <Choice id="key" name="API key" checked={selected === "key"} disabled={!hasKey && !saved.available}
                                onPick={() => { if (hasKey) void pick("key", "your API key"); else setIsAddingKey(true) }}>
                            {saved.provider && !isAddingKey ? (
                                <>
                                    <p className="text-muted-foreground">
                                        Your <span className="font-medium text-foreground">{PROVIDERS[saved.provider].name}</span> key ending
                                        in <span className="font-mono text-foreground">{saved.last4}</span>, with the
                                        model <span className="break-all font-mono text-foreground">{saved.model}</span>.
                                    </p>
                                    <TestButton choice="key" name="Your API key">
                                        {saved.available ? <Button type="button" variant="outline" size="sm" onClick={() => setIsAddingKey(true)}>Replace</Button> : null}
                                        <Button type="button" variant="outline" size="sm" onClick={() => void removeKey()}>Remove</Button>
                                    </TestButton>
                                </>
                            ) : isAddingKey ? (
                                <KeyForm saved={saved} onCancel={() => setIsAddingKey(false)}
                                         onSaved={(key) => { setSaved(key); setIsAddingKey(false); void AiService.get().then(setAi, () => load()) }} />
                            ) : saved.available ? (
                                <p className="text-muted-foreground">From OpenAI, Anthropic, Google Gemini or OpenRouter, which bills you for what Inky uses.</p>
                            ) : (
                                <p className="text-muted-foreground">
                                    To store a key safely, first set <code className="font-mono">INTEGRATIONS_KEY</code> in the backend's <code className="font-mono">.env</code> and restart it.
                                </p>
                            )}
                        </Choice>

                        {ai.server ? (
                            <Choice id="server" name="Set up in .env" checked={selected === "server"} disabled={false} onPick={() => void pick("server", "the AI from .env")}>
                                <p className="text-muted-foreground">
                                    The models and key from the backend's <code className="font-mono">.env</code>. Used {dollars(ai.server.spend_today)} of
                                    today's {dollars(ai.server.cap)} limit.
                                </p>
                                <TestButton choice="server" name="The AI from .env" />
                            </Choice>
                        ) : null}
                    </fieldset>
                )}
            </CardContent>
        </Card>
    )
}
