import { type ReactNode } from "react"

// The mascot. Its colours are only for these drawings; see Mascot in DESIGN.md. All are decoration, so say the same in text.
const DEEP = "#1b1a52"
const BODY = "M156 16 C126 56 44 92 36 168 C30 226 72 256 120 256 C168 256 210 226 204 168 C198 112 146 84 156 16 Z"

const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const
const limb = { ...line, stroke: "var(--inky-body)", strokeWidth: 20 }
const ink = { ...line, stroke: DEEP, strokeWidth: 5 }
const faint = { ...line, stroke: "#a9afd0", strokeWidth: 5 }

/** The logo: Inky's face on a yellow tile, simple enough for small sizes. The same drawing is in public/Logo.svg. */
export function InkyFace({ className }: { className?: string }) {
    return (
        <svg viewBox="-42.5 -26.5 325 325" className={className} aria-hidden="true">
            <rect x="-42.5" y="-26.5" width="325" height="325" rx="75" fill="#ffd84a" />
            <path d={BODY} fill="#2f2d86" />
            <ellipse cx="120" cy="160" rx="66" ry="48" fill="#f6f7ff" />
            <ellipse cx="92" cy="152" rx="13" ry="18" fill={DEEP} />
            <ellipse cx="148" cy="152" rx="13" ry="18" fill={DEEP} />
            <path d="M104 178 Q120 194 136 178" {...ink} strokeWidth="8" />
        </svg>
    )
}

const eyes = (y: number) => [96, 144].map((x) => (
    <g key={x}>
        <ellipse cx={x} cy={y} rx="10" ry="14" fill={DEEP} />
        <circle cx={x + 3} cy={y - 6} r="4" fill="#fff" />
    </g>
))

const leftArm = <path d="M50 188 C28 198 18 212 16 228" {...limb} />

// What is behind the body, on the face, and in front of everything
const POSES: Record<"hello" | "reading" | "asleep", { arms?: ReactNode; face: ReactNode; front?: ReactNode }> = {
    hello: {
        arms: <>{leftArm}<path d="M190 178 C218 168 234 146 238 118" {...limb} /></>,
        face: <>{eyes(156)}<path d="M107 175 Q120 198 133 175 Z" fill={DEEP} stroke={DEEP} strokeWidth="4" strokeLinejoin="round" /></>,
    },
    reading: {
        face: <>{eyes(162)}<path d="M112 184 Q120 190 128 184" {...ink} /></>,
        front: (
            <g transform="translate(28.8 70) scale(0.76)">
                <path d="M120 212 Q84 194 42 204 V262 Q84 252 120 270 Q156 252 198 262 V204 Q156 194 120 212 Z" {...ink} fill="#fff" />
                <path d="M120 212 V268" {...ink} />
                <path d="M60 220 Q84 216 104 224" {...faint} />
                <path d="M60 236 Q84 232 104 240" {...line} stroke="#ffd84a" strokeWidth="9" />
                <path d="M136 224 Q158 216 180 220" {...faint} />
                <path d="M136 240 Q158 232 180 236" {...faint} />
                <ellipse cx="40" cy="236" rx="13" ry="15" fill="var(--inky-body)" />
                <ellipse cx="200" cy="236" rx="13" ry="15" fill="var(--inky-body)" />
            </g>
        ),
    },
    asleep: {
        arms: <>{leftArm}<path d="M190 188 C212 198 222 212 224 228" {...limb} /></>,
        face: (
            <>
                <path d="M86 158 Q96 168 106 158" {...ink} />
                <path d="M134 158 Q144 168 154 158" {...ink} />
                <ellipse cx="120" cy="180" rx="5" ry="6" fill={DEEP} />
            </>
        ),
        front: (
            <>
                <path d="M192 84 H210 L192 106 H210" {...limb} strokeWidth="6" />
                <path d="M222 44 H246 L222 72 H246" {...limb} strokeWidth="7" />
            </>
        ),
    },
}

/** Inky from head to toe. */
export default function Inky({ pose, className }: { pose: keyof typeof POSES; className?: string }) {
    const { arms, face, front } = POSES[pose]
    return (
        <svg viewBox="-14 6 276 276" className={className} aria-hidden="true">
            <ellipse cx="120" cy="270" rx="92" ry="9" fill="var(--inky-shadow)" />
            {arms}
            <ellipse cx="90" cy="260" rx="25" ry="12" fill="var(--inky-feet)" />
            <ellipse cx="150" cy="260" rx="25" ry="12" fill="var(--inky-feet)" />
            <path d={BODY} fill="var(--inky-body)" />
            <path d="M124 68 C106 84 86 96 72 114" {...line} stroke="var(--inky-shine)" strokeWidth="9" />
            <ellipse cx="120" cy="160" rx="66" ry="48" fill="#f6f7ff" />
            <ellipse cx="75" cy="176" rx="10" ry="6" fill="#ffb3a1" />
            <ellipse cx="165" cy="176" rx="10" ry="6" fill="#ffb3a1" />
            {face}
            <g transform="translate(20.4 40) scale(0.83)">
                <path d="M120 224 C106 208 88 199 76 202 C69 205 77 217 76 224 C77 231 69 243 76 246 C88 249 106 240 120 224 Z" fill="#ff6b4a" />
                <path d="M120 224 C134 208 152 199 164 202 C171 205 163 217 164 224 C163 231 171 243 164 246 C152 249 134 240 120 224 Z" fill="#ff6b4a" />
                <path d="M104 219 L90 214 M104 229 L90 234 M136 219 L150 214 M136 229 L150 234" {...line} stroke="#d9441f" strokeWidth="4" />
                <rect x="110" y="213" width="20" height="22" rx="7" fill="#d9441f" />
            </g>
            {front}
        </svg>
    )
}
