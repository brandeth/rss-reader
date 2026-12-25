<?php

use App\Actions\Feeds\ParseFeedDate;

test('feed dates are converted to UTC', function (string $value, string $expected) {
    expect((new ParseFeedDate)->handle($value)?->toIso8601ZuluString())->toBe($expected);
})->with([
    'RFC 822' => ['Mon, 15 Jan 2024 10:30:00 GMT', '2024-01-15T10:30:00Z'],
    'named timezone' => ['Mon, 15 Jan 2024 10:30:00 EST', '2024-01-15T15:30:00Z'],
    'UT timezone' => ['Mon, 15 Jan 2024 10:30:00 UT', '2024-01-15T10:30:00Z'],
    'two digit year' => ['Mon, 15 Jan 24 10:30:00 +0100', '2024-01-15T09:30:00Z'],
    'wrong weekday' => ['Fri, 15 Jan 2024 10:30:00 GMT', '2024-01-15T10:30:00Z'],
    'ISO 8601' => ['2024-01-15T10:30:00+02:00', '2024-01-15T08:30:00Z'],
    'no timezone' => ['2024-01-15 10:30:00', '2024-01-15T10:30:00Z'],
    'written out' => ['January 15, 2024', '2024-01-15T00:00:00Z'],
    'timestamp' => ['1705314600', '2024-01-15T10:30:00Z'],
]);

test('values that are not dates are ignored', function (?string $value) {
    expect((new ParseFeedDate)->handle($value))->toBeNull();
})->with([
    'missing' => [null],
    'empty' => [''],
    'relative word' => ['tomorrow'],
    'relative offset' => ['+10 days'],
    'text' => ['not a date'],
    'zero date' => ['0000-00-00 00:00:00'],
    'placeholder year' => ['0001-01-01T00:00:00Z'],
]);
