<?php

namespace App\Enums;

use Carbon\CarbonImmutable;

enum SearchPeriod: string
{
    case Day = 'day';
    case Week = 'week';
    case Month = 'month';
    case Year = 'year';

    public function start(): CarbonImmutable
    {
        return match ($this) {
            self::Day => CarbonImmutable::now()->subDay(),
            self::Week => CarbonImmutable::now()->subWeek(),
            self::Month => CarbonImmutable::now()->subMonthNoOverflow(),
            self::Year => CarbonImmutable::now()->subYearNoOverflow(),
        };
    }
}
