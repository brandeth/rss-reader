<?php

namespace App\Actions\Feeds;

final readonly class FoundFeed
{
    /**
     * @param  string  $url  The address to save, which can differ from the one that was entered.
     */
    public function __construct(
        public string $url,
        public DownloadedFeed $download,
        public ParsedFeed $parsed,
    ) {}
}
