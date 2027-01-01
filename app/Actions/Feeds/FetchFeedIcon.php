<?php

namespace App\Actions\Feeds;

use App\Exceptions\FeedException;
use App\Models\FeedIcon;
use finfo;

class FetchFeedIcon
{
    private const MAX_BYTES = 256 * 1024;

    /** The type is read from the file itself, because websites often send a page instead of an icon. */
    private const TYPES = [
        'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'image/svg+xml',
        'image/vnd.microsoft.icon', 'image/x-icon',
    ];

    public function __construct(private DownloadFeed $download) {}

    /**
     * Download an icon and keep a copy. A copy that is already stored stays when the website has a problem.
     */
    public function handle(FeedIcon $icon): void
    {
        $icon->update(['checked_at' => now()]);

        try {
            $content = (string) $this->download->handle($icon->url, accept: 'image/*', maxBytes: self::MAX_BYTES)->body;
        } catch (FeedException) {
            return;
        }

        $type = (string) (new finfo(FILEINFO_MIME_TYPE))->buffer($content);

        if (in_array($type, self::TYPES, true)) {
            $icon->update(['type' => $type, 'content' => base64_encode($content)]);
        }
    }
}
