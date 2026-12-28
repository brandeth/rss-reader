import type { SVGAttributes } from 'react';

/**
 * A wave that shelters the sun, like a cove.
 */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            aria-hidden="true"
            {...props}
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path d="M.5 19.8C5 18.8 5.8 13.3 8.4 8.8 11.4 3.4 17.6 1.8 21.6 6.4 17.4 5.8 14.4 7.8 14.4 11.6 14.4 15.6 18.4 18.6 23.5 19.2 16 22.8 7.5 22.8.5 19.8Z" />
            <circle cx="19.8" cy="12" r="3.3" className="fill-signal" />
        </svg>
    );
}
