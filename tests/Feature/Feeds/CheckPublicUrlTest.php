<?php

use App\Actions\Feeds\CheckPublicUrl;
use App\Actions\Feeds\HostResolver;
use App\Enums\FeedError;
use App\Exceptions\FeedException;

use function Pest\Laravel\mock;

test('public addresses are returned so the request can be tied to them', function () {
    mock(HostResolver::class)->shouldReceive('resolve')->with('example.com')->andReturn(['93.184.216.34']);

    $url = app(CheckPublicUrl::class)->handle('HTTPS://Example.com./feed?x=1#top');

    expect($url)
        ->url->toBe('https://example.com/feed?x=1')
        ->host->toBe('example.com')
        ->port->toBe(443)
        ->addresses->toBe(['93.184.216.34']);
});

test('international domain names are supported', function () {
    mock(HostResolver::class)->shouldReceive('resolve')->with('xn--mnchen-3ya.de')->andReturn(['93.184.216.34']);

    expect(app(CheckPublicUrl::class)->handle('https://münchen.de/feed')->host)->toBe('xn--mnchen-3ya.de');
});

test('hosts that resolve to a private address are blocked', function (string $address) {
    mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['93.184.216.34', $address]);

    expect(fn () => app(CheckPublicUrl::class)->handle('https://example.com/feed'))
        ->toThrow(FeedException::class, FeedError::BlockedAddress->message());
})->with([
    'loopback' => '127.0.0.1',
    'private 10' => '10.0.0.5',
    'private 172' => '172.16.0.5',
    'private 192' => '192.168.1.1',
    'cloud metadata' => '169.254.169.254',
    'carrier NAT' => '100.64.0.1',
    'unspecified' => '0.0.0.0',
    'multicast' => '224.0.0.1',
    'IPv6 loopback' => '::1',
    'IPv6 mapped loopback' => '::ffff:127.0.0.1',
    'IPv6 private' => 'fd00::1',
    'IPv6 link local' => 'fe80::1',
    'IPv6 site local' => 'fec0::1',
    'NAT64 metadata' => '64:ff9b::a9fe:a9fe',
    '6to4 loopback' => '2002:7f00:1::',
]);

test('unsafe URLs are refused without looking them up', function (string $url, FeedError $error) {
    mock(HostResolver::class)->shouldNotReceive('resolve');

    expect(fn () => app(CheckPublicUrl::class)->handle($url))->toThrow(FeedException::class, $error->message());
})->with([
    'file' => ['file:///etc/passwd', FeedError::InvalidUrl],
    'gopher' => ['gopher://example.com/', FeedError::InvalidUrl],
    'no scheme' => ['example.com/feed', FeedError::InvalidUrl],
    'no host' => ['https:///feed', FeedError::InvalidUrl],
    'backslash' => ['https://example.com\\@127.0.0.1/', FeedError::InvalidUrl],
    'line break' => ["https://example.com/\r\nHost: internal", FeedError::InvalidUrl],
    'credentials' => ['https://user:secret@example.com/', FeedError::BlockedAddress],
    'other port' => ['http://example.com:6379/', FeedError::BlockedAddress],
    'loopback address' => ['http://127.0.0.1/', FeedError::BlockedAddress],
    'IPv6 loopback address' => ['http://[::1]/', FeedError::BlockedAddress],
    'decimal address' => ['http://2130706433/', FeedError::BlockedAddress],
    'short address' => ['http://127.1/', FeedError::BlockedAddress],
    'hexadecimal address' => ['http://0x7f.0x1/', FeedError::BlockedAddress],
]);

test('hosts that cannot be found are reported as unreachable', function () {
    mock(HostResolver::class)->shouldReceive('resolve')->andReturn([]);

    expect(fn () => app(CheckPublicUrl::class)->handle('https://missing.example/feed'))
        ->toThrow(FeedException::class, FeedError::Unreachable->message());
});
