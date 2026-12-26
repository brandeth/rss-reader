<?php

use App\Actions\Feeds\HostResolver;
use App\Actions\Feeds\ParseFeed;
use App\Actions\Feeds\RefreshFeed;
use App\Models\Feed;
use App\Models\FeedItem;
use Illuminate\Support\Facades\Http;

use function Pest\Laravel\mock;

function itemImage(string $item): ?string
{
    $body = '<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/">'
        ."<channel><title>Feed</title><item><title>Item</title><link>https://example.com/posts/1</link>{$item}</item></channel></rss>";

    return app(ParseFeed::class)->handle($body, 'application/rss+xml', 'https://example.com/feed')->items[0]->imageUrl;
}

test('the picture of an item is found', function (string $item, string $expected) {
    expect(itemImage($item))->toBe($expected);
})->with([
    'widest media content' => [
        '<media:content url="https://example.com/s.jpg" medium="image" width="300"/><media:content url="https://example.com/l.jpg" medium="image" width="1200"/>',
        'https://example.com/l.jpg',
    ],
    'media content in a group' => ['<media:group><media:content url="https://example.com/a.webp"/></media:group>', 'https://example.com/a.webp'],
    'thumbnail of a video' => [
        '<media:content url="https://example.com/a.mp4" type="video/mp4"/><media:thumbnail url="https://example.com/t.jpg"/>',
        'https://example.com/t.jpg',
    ],
    'enclosure' => ['<enclosure url="https://example.com/e.png" type="image/png" length="1"/>', 'https://example.com/e.png'],
    'named picture before one in the text' => [
        '<description>&lt;img src="https://example.com/text.jpg"&gt;</description><enclosure url="https://example.com/e.png" type="image/png"/>',
        'https://example.com/e.png',
    ],
    'relative address in the text' => ['<description>&lt;img alt="a > b" src="../img/a.jpg?w=1&amp;amp;h=2"&gt;</description>', 'https://example.com/img/a.jpg?w=1&h=2'],
    'lazy loaded' => ['<description>&lt;img src="data:image/gif;base64,R0" data-src="https://example.com/lazy.jpg"&gt;</description>', 'https://example.com/lazy.jpg'],
    'after a tracker and an icon' => [
        '<content:encoded>&lt;img src="https://pixel.example.com/p.gif"&gt;&lt;img src="/i.png" width="16"&gt;&lt;img src="/real.png" width="800"&gt;</content:encoded>',
        'https://example.com/real.png',
    ],
]);

test('items without a usable picture have none', function (string $item) {
    expect(itemImage($item))->toBeNull();
})->with([
    'no picture' => ['<description>Text</description>'],
    'audio enclosure' => ['<enclosure url="https://example.com/a.mp3" type="audio/mpeg"/>'],
    'script address' => ['<description>&lt;img src="javascript:alert(1)"&gt;</description>'],
    'tracking pixel' => ['<description>&lt;img src="https://example.com/p.gif" width="1" height="1"&gt;</description>'],
]);

test('stored items get their picture when the feed is read again', function () {
    Http::preventStrayRequests();
    mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['93.184.216.34']);
    $feed = Feed::factory()->create(['url' => 'https://example.com/feed']);
    $item = FeedItem::factory()->for($feed)->create(['guid_hash' => hash('sha256', '1'), 'image_url' => null]);
    Http::fake(['https://example.com/feed' => Http::response(
        '<rss version="2.0"><channel><title>Feed</title><item><guid>1</guid><title>Item</title><enclosure url="https://example.com/a.png" type="image/png"/></item></channel></rss>',
    )]);

    app(RefreshFeed::class)->handle($feed);

    expect($item->fresh()->image_url)->toBe('https://example.com/a.png');
});
