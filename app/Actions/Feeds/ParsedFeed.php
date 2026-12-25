<?php

namespace App\Actions\Feeds;

final readonly class ParsedFeed
{
    /**
     * @param  list<ParsedItem>  $items
     */
    public function __construct(
        public ?string $title,
        public ?string $description,
        public ?string $siteUrl,
        public ?string $iconUrl,
        public array $items,
    ) {}
}
