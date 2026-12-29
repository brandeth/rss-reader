/**
 * The sun and the moon in the header, in front of the same ones in the pictures. They stay solid when the theme changes: the moon slides over the sun like in an eclipse, and back. Point at them inside a `group` to warm their color.
 */
export function SunAndMoon({ className }: { className: string }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="-17.5 -17.5 35 35"
            className={`size-[35px] overflow-hidden rounded-full ${className}`}
        >
            <defs>
                <linearGradient id="sun-face" x2="0" y2="1">
                    <stop offset="0" stopColor="#ff993f" />
                    <stop offset=".65" stopColor="#ffb45c" />
                    <stop offset="1" stopColor="#ffd28a" />
                </linearGradient>
                <linearGradient id="moon-face" x2="0" y2="1">
                    <stop offset="0" stopColor="#fff7d6" />
                    <stop offset=".65" stopColor="#eae4cc" />
                    <stop offset="1" stopColor="#c4d2d1" />
                </linearGradient>
            </defs>
            {/* The sun is a little larger, so it shrinks once the moon covers it. */}
            <g className="transition-[scale] duration-200 dark:scale-90 dark:delay-500">
                <circle r="17.5" fill="url(#sun-face)" />
                <circle
                    r="17.5"
                    fill="#f9672b"
                    className="opacity-0 transition-opacity duration-300 group-hover:opacity-45"
                />
            </g>
            <g className="translate-x-[33px] -translate-y-3 transition-[translate] duration-700 ease-in-out dark:translate-0">
                <circle r="16.5" fill="url(#moon-face)" />
                <circle
                    r="16.5"
                    fill="#ffc861"
                    className="opacity-0 transition-opacity duration-300 group-hover:opacity-55"
                />
                <path
                    fill="#a9a79d"
                    opacity=".24"
                    transform="translate(0 -32)"
                    d="M-9 22q5-4 7 1t-2 6l-4 3q-6 0-5-4t4-6M5 20q6 0 7 5l-3 2-5-1q-3-4 1-6M-3 32q2-5 7-2t2 6l-4 2-4-1zM-12 36l5-2 2 3-1 5-4-1zM9 36q5-5 6-1l-3 6-3-2zM0 43q4-3 7 0l-3 2z"
                />
                <g fill="#949696" opacity=".38">
                    <circle cx="-7" cy="-7" r="2" />
                    <circle cx="10" cy="-2" r="2.3" />
                    <circle cx="-1" cy="8" r="1.3" />
                    <circle cx="1" cy="-12" r="1.2" />
                </g>
            </g>
        </svg>
    );
}
