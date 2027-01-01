<?php

namespace App\Http\Controllers;

use App\Models\FeedIcon;
use Illuminate\Http\Response;

class FeedIconController extends Controller
{
    /**
     * Show the stored copy of an icon.
     *
     * The file comes from another website and an SVG can contain scripts, so it must never act as a page of this one.
     */
    public function __invoke(int $icon): Response
    {
        $icon = FeedIcon::query()->whereNotNull('type')->findOrFail($icon);

        return response((string) base64_decode((string) $icon->content, true), headers: [
            'Content-Type' => (string) $icon->type,
            'Cache-Control' => 'public, max-age=2592000',
            'Content-Security-Policy' => "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
