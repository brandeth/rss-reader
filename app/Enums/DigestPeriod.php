<?php

namespace App\Enums;

use Carbon\CarbonImmutable;

enum DigestPeriod: string
{
    case Day = 'day';
    case Week = 'week';

    public function start(): CarbonImmutable
    {
        return match ($this) {
            self::Day => CarbonImmutable::now()->subDay(),
            self::Week => CarbonImmutable::now()->subWeek(),
        };
    }
}
