// The account Inky has open. AccountGate sets it before any page is shown.
let current = ""

export const setAccountId = (uid: string) => {
    current = uid
}

export const getAccountId = (): string => current
