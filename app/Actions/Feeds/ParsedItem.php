<?php

namespace App\Actions\Feeds;

use Carbon\CarbonImmutable;

final readonly class ParsedItem
{
    /**
     * @param  string  $guid  Whatever identifies the item within its feed.
     * @param  string|null  $content  Untrusted HTML, only set when there is more to read than the summary.
     */
    public function __construct(
        public string $guid,
        public ?string $url,
        public string $title,
        public ?string $author,
        public ?string $summary,
        public ?string $content,
        public ?CarbonImmutable $publishedAt,
    ) {}
}
