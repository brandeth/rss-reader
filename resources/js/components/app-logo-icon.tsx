import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            aria-hidden="true"
            {...props}
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path d="M3 4h18v4H3zM3 11h10v9H3zM16 11h5v3h-5zM16 17h5v3h-5z" />
        </svg>
    );
}
