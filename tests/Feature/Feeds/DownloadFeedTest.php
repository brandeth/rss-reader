<?php

use App\Actions\Feeds\DownloadFeed;
use App\Actions\Feeds\HostResolver;
use App\Enums\FeedError;
use App\Exceptions\FeedException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

use function Pest\Laravel\mock;

beforeEach(function () {
    Http::preventStrayRequests();

    mock(HostResolver::class)->shouldReceive('resolve')->andReturnUsing(
        fn (string $host): array => [$host === 'internal.example' ? '10.0.0.5' : '93.184.216.34'],
    );
});

test('a feed is downloaded with its caching details', function () {
    Http::fake(['https://example.com/feed' => Http::response('<rss/>', 200, [
        'Content-Type' => 'application/rss+xml',
        'ETag' => '"abc"',
        'Last-Modified' => 'Mon, 15 Jan 2024 10:30:00 GMT',
        'Cache-Control' => 'public, max-age=7200',
    ])]);

    $download = app(DownloadFeed::class)->handle('https://example.com/feed');

    expect($download)
        ->body->toBe('<rss/>')
        ->contentType->toBe('application/rss+xml')
        ->movedTo->toBeNull()
        ->etag->toBe('"abc"')
        ->lastModified->toBe('Mon, 15 Jan 2024 10:30:00 GMT')
        ->maxAge->toBe(7200);
});

test('requests connect to the address that was checked', function () {
    $options = [];
    Http::fake(function (Request $request, array $sent) use (&$options) {
        $options = $sent;

        return Http::response('<rss/>');
    });

    app(DownloadFeed::class)->handle('https://example.com/feed');

    expect($options)
        ->curl->toBe([CURLOPT_RESOLVE => ['example.com:443:93.184.216.34']])
        ->proxy->toBe('')
        ->allow_redirects->toBeFalse();
});

test('an unchanged feed has no body', function () {
    Http::fake(['https://example.com/feed' => Http::response('', 304)]);

    $download = app(DownloadFeed::class)->handle('https://example.com/feed', '"abc"', 'Mon, 15 Jan 2024 10:30:00 GMT');

    expect($download->body)->toBeNull();
    Http::assertSent(fn (Request $request): bool => $request->hasHeader('If-None-Match', '"abc"')
        && $request->hasHeader('If-Modified-Since', 'Mon, 15 Jan 2024 10:30:00 GMT'));
});

test('only permanent redirects change the address of a feed', function (int $first, int $second, ?string $movedTo) {
    Http::fake([
        'https://example.com/feed' => Http::response('', $first, ['Location' => '/new']),
        'https://example.com/new' => Http::response('', $second, ['Location' => 'https://example.org/feed']),
        'https://example.org/feed' => Http::response('<rss/>'),
    ]);

    $download = app(DownloadFeed::class)->handle('https://example.com/feed');

    expect($download)
        ->url->toBe('https://example.org/feed')
        ->movedTo->toBe($movedTo);
})->with([
    'both permanent' => [301, 308, 'https://example.org/feed'],
    'second temporary' => [301, 302, 'https://example.com/new'],
    'first temporary' => [302, 301, null],
]);

test('redirects to a private server are not followed', function () {
    Http::fake(['https://example.com/feed' => Http::response('', 302, ['Location' => 'http://internal.example/admin'])]);

    expect(fn () => app(DownloadFeed::class)->handle('https://example.com/feed'))
        ->toThrow(FeedException::class, FeedError::BlockedAddress->message());
    Http::assertSentCount(1);
});

test('endless redirects are stopped', function () {
    Http::fake(['https://example.com/feed' => Http::response('', 302, ['Location' => '/feed'])]);

    expect(fn () => app(DownloadFeed::class)->handle('https://example.com/feed'))
        ->toThrow(FeedException::class, FeedError::TooManyRedirects->message());
    Http::assertSentCount(6);
});

test('failed responses are explained', function (int $status, FeedError $error) {
    Http::fake(['https://example.com/feed' => Http::response('', $status)]);

    expect(fn () => app(DownloadFeed::class)->handle('https://example.com/feed'))
        ->toThrow(FeedException::class, $error->message());
})->with([
    [403, FeedError::AccessDenied],
    [404, FeedError::NotFound],
    [410, FeedError::Gone],
    [429, FeedError::RateLimited],
    [503, FeedError::ServerError],
    [418, FeedError::UnexpectedResponse],
]);

test('connection problems are explained', function (string $message, FeedError $error) {
    Http::fake(['https://example.com/feed' => Http::failedConnection($message)]);

    expect(fn () => app(DownloadFeed::class)->handle('https://example.com/feed'))
        ->toThrow(FeedException::class, $error->message());
})->with([
    'timeout' => ['cURL error 28: Operation timed out', FeedError::Timeout],
    'certificate' => ['cURL error 60: SSL certificate problem', FeedError::UntrustedCertificate],
    'refused' => ['cURL error 7: Failed to connect', FeedError::Unreachable],
]);

test('compressed feeds are unpacked', function () {
    Http::fake(['https://example.com/feed' => Http::response(gzencode('<rss/>'))]);

    expect(app(DownloadFeed::class)->handle('https://example.com/feed')->body)->toBe('<rss/>');
});

test('oversized feeds are refused', function (Closure $body) {
    Http::fake(['https://example.com/feed' => Http::response($body())]);

    expect(fn () => app(DownloadFeed::class)->handle('https://example.com/feed'))
        ->toThrow(FeedException::class, FeedError::TooLarge->message());
})->with([
    'plain' => [fn () => str_repeat('a', DownloadFeed::MAX_BYTES + 1)],
    'after unpacking' => [fn () => gzencode(str_repeat('a', DownloadFeed::MAX_BYTES + 1))],
]);
