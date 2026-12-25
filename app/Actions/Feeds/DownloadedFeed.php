<?php

namespace App\Actions\Feeds;

final readonly class DownloadedFeed
{
    /**
     * @param  string|null  $body  Null when the feed has not changed since the last download.
     * @param  string  $url  Where the feed was found after following redirects.
     * @param  string|null  $movedTo  The new address, when the website says the feed has moved for good.
     * @param  int|null  $maxAge  Seconds the website allows the feed to be cached for.
     */
    public function __construct(
        public ?string $body,
        public ?string $contentType,
        public string $url,
        public ?string $movedTo,
        public ?string $etag,
        public ?string $lastModified,
        public ?int $maxAge,
    ) {}
}
