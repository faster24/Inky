import { type ReactNode, useCallback, useEffect, useState } from "react"
import { Outlet } from "react-router-dom"

import Inky from "@/components/Inky"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { setAccountId } from "@/lib/account"
import { getErrorMessage } from "@/lib/errors"
import { setWorkspaceId } from "@/lib/workspace"
import AuthService from "@/services/authService"
import type { Account, Accounts } from "@/types/type.ts"

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`

const contents = ({ pages, files, chats }: Account) =>
    [pages && count(pages, "notebook page"), files && count(files, "file"), chats && count(chats, "chat")].filter(Boolean).join(", ") || "Empty"

function FullPage({ pose, title, children }: { pose: "hello" | "asleep"; title: string; children: ReactNode }) {
    return (
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 p-4 py-10">
            <Inky pose={pose} className="size-32 shrink-0" />
            <h1 className="text-balance text-center text-2xl font-bold tracking-tight">{title}</h1>
            {children}
        </main>
    )
}

/** There is no sign-in. Pages wait here only until it's known whose data to open. */
export default function AccountGate() {
    const [found, setFound] = useState<Accounts | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [picking, setPicking] = useState<string | null>(null)

    const load = useCallback(async () => {
        try {
            setError(null)
            const accounts = await AuthService.accounts()
            setAccountId(accounts.current ?? "")
            setFound(accounts)
        } catch (err) {
            setError(getErrorMessage(err, "Its backend isn't answering. Check that it's running, then try again."))
        }
    }, [])

    useEffect(() => {
        void load()
    }, [load])

    const pick = async (uid: string) => {
        try {
            setPicking(uid)
            setError(null)
            await AuthService.pickAccount(uid)
            // The remembered workspace may belong to another account
            setWorkspaceId(null, true)
            await load()
        } catch (err) {
            setError(getErrorMessage(err, "That account couldn't be opened. Please try again."))
        } finally {
            setPicking(null)
        }
    }

    if (found?.current) return <Outlet />

    if (!found) {
        return error ? (
            <FullPage pose="asleep" title="Inky can't start yet">
                <p className="text-pretty text-center text-muted-foreground">{error}</p>
                <Button type="button" onClick={() => void load()}>Try again</Button>
            </FullPage>
        ) : <div className="flex min-h-dvh items-center justify-center"><Spinner className="h-6 w-6" /></div>
    }

    return (
        <FullPage pose="hello" title="Which account is yours?">
            <p className="text-pretty text-center text-muted-foreground">
                Inky no longer needs a sign-in, and opens one account by itself. The others stay as they are, and you can switch in Settings.
            </p>
            {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
            <ul className="w-full space-y-2">
                {found.accounts.map((account) => (
                    <li key={account.uid}>
                        <Button type="button" variant="outline" disabled={picking !== null} onClick={() => void pick(account.uid)}
                                className="h-auto w-full justify-between gap-3 whitespace-normal px-4 py-3 text-left">
                            <span className="min-w-0">
                                <span className="block break-words font-medium">{account.display_name || account.email || "No name"}</span>
                                {account.display_name && account.email ? <span className="block break-all text-sm font-normal text-muted-foreground">{account.email}</span> : null}
                                <span className="block text-sm font-normal text-muted-foreground">{contents(account)}</span>
                            </span>
                            {picking === account.uid ? <Spinner className="h-4 w-4" /> : null}
                        </Button>
                    </li>
                ))}
            </ul>
        </FullPage>
    )
}
