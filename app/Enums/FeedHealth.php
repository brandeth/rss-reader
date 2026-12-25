<?php

namespace App\Enums;

enum FeedHealth: string
{
    case Pending = 'pending';
    case Healthy = 'healthy';
    case Quiet = 'quiet';
    case Error = 'error';
    case Dead = 'dead';

    /**
     * Tell whether the feed needs attention. A quiet feed works, it just has nothing new.
     */
    public function isProblem(): bool
    {
        return $this === self::Error || $this === self::Dead;
    }
}
