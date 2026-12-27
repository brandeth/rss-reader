<?php

namespace App\Enums;

/**
 * How many minutes a user wants between automatic checks of their feeds.
 */
enum RefreshInterval: int
{
    case QuarterHour = 15;
    case HalfHour = 30;
    case Hour = 60;
    case Manual = 0;

    /**
     * Get the intervals that check feeds without being asked.
     *
     * @return list<self>
     */
    public static function automatic(): array
    {
        return [self::QuarterHour, self::HalfHour, self::Hour];
    }
}
