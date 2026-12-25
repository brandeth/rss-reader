<?php

namespace App\Actions\Feeds;

use Carbon\CarbonImmutable;
use Throwable;

class ParseFeedDate
{
    /**
     * Turn any of the date formats found in feeds into a UTC date.
     */
    public function handle(?string $value): ?CarbonImmutable
    {
        $value = trim((string) $value);

        if (preg_match('/^\d{9,10}$/', $value)) {
            $value = '@'.$value;
        } else {
            $value = $this->normalize($value);

            if (! $this->looksLikeDate($value)) {
                return null;
            }
        }

        try {
            $date = CarbonImmutable::parse($value, 'UTC')->utc();
        } catch (Throwable) {
            return null;
        }

        return $date->year >= 1990 && $date->year <= now()->year + 1 ? $date : null;
    }

    /**
     * Remove the parts that make PHP misread or reject a date.
     *
     * A weekday that does not match its date would otherwise move the date forward.
     */
    private function normalize(string $value): string
    {
        $value = (string) preg_replace('/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?\s+/i', '', $value);

        return (string) preg_replace('/\bUT$/', 'UTC', $value);
    }

    /**
     * Reject words such as "tomorrow", which PHP would accept as a date.
     */
    private function looksLikeDate(string $value): bool
    {
        return preg_match('/^(\d{4}|\d{1,2}[\s\-\/.]|[a-z]{3,9}\.?\s+\d)/i', $value) === 1;
    }
}
