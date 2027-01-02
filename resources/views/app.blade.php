<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const appearance = '{{ $appearance ?? "system" }}';

                if (appearance === 'system') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }

                // Text and contrast settings are only stored in the browser. The app validates them once it starts.
                try {
                    const settings = JSON.parse(localStorage.getItem('display-settings')) ?? {};

                    if ((settings.contrast ?? 'device') === 'device' && window.matchMedia('(prefers-contrast: more)').matches) {
                        settings.contrast = 'high';
                    }

                    Object.assign(document.documentElement.dataset, settings);

                    @if ($page['component'] === 'welcome')
                        // Cover the painting before it shows, because a pencil draws it at the first visit.
                        if (!sessionStorage.getItem('landing-entrance') && settings.contrast !== 'high' && settings.scenery !== 'still' && window.matchMedia('(prefers-reduced-motion: no-preference)').matches && !window.matchMedia('(forced-colors: active)').matches) {
                            document.documentElement.dataset.entrance = 'wait';
                        }
                    @endif
                } catch {}
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: #fffcf6;
            }

            html.dark {
                background-color: #0d1117;
            }
        </style>

        <link rel="icon" href="/favicon.ico" sizes="32x32">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Laravel') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
