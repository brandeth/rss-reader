<?php

namespace App\Actions\Feeds;

/**
 * A URL that has been checked, along with the only addresses that may be used to reach it.
 */
final readonly class PublicUrl
{
    /**
     * @param  list<string>  $addresses
     */
    public function __construct(
        public string $url,
        public string $host,
        public int $port,
        public array $addresses,
    ) {}
}
