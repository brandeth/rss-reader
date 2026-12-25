<?php

namespace App\Exceptions;

use App\Enums\FeedError;
use Illuminate\Contracts\Debug\ShouldntReport;
use RuntimeException;
use Throwable;

class FeedException extends RuntimeException implements ShouldntReport
{
    /**
     * @param  int|null  $retryAfter  Seconds the website asked us to wait before trying again.
     */
    public function __construct(
        public readonly FeedError $error,
        public readonly ?int $retryAfter = null,
        ?Throwable $previous = null,
    ) {
        parent::__construct($error->message(), previous: $previous);
    }
}
