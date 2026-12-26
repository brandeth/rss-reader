<?php

namespace App\Enums;

enum SavedSort: string
{
    case Saved = 'saved';
    case Published = 'published';

    /**
     * Get the column to order by, newest first.
     */
    public function column(): string
    {
        return match ($this) {
            self::Saved => 'saved_items.saved_at',
            self::Published => 'feed_items.sort_at',
        };
    }
}
