<?php

use App\Models\Category;
use App\Models\Feed;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;

test('the user\'s feeds are exported in their categories', function () {
    $this->travelTo('2026-01-02 03:04:05');
    $user = User::factory()->create();
    [$design, $tech] = Category::factory()->for($user)
        ->forEachSequence(['name' => 'Design & UX', 'position' => 2], ['name' => 'Tech', 'position' => 1])->create();
    $follow = fn (string $name, ?Category $category) => Subscription::factory()->for($user)
        ->for(Feed::factory()->state(['url' => "https://{$name}.test/feed?a=1&b=2", 'site_url' => "https://{$name}.test/", 'title' => 'Original']))
        ->create(['category_id' => $category?->id, 'custom_title' => $name]);
    $follow('one', $design);
    $follow('two', $tech);
    $follow('three', null);
    Subscription::factory()->create();

    $response = $this->actingAs($user)->get(route('feed-export'))
        ->assertOk()
        ->assertDownload('feeds-2026-01-02.opml')
        ->assertHeader('Content-Type', 'text/x-opml; charset=UTF-8');

    $body = simplexml_load_string($response->getContent())->body;
    expect(array_map(fn (SimpleXMLElement $outline): string => (string) $outline['text'], iterator_to_array($body->outline, false)))
        ->toBe(['Tech', 'Design & UX', 'three'])
        ->and((string) $body->outline[0]->outline['text'])->toBe('two')
        ->and((string) $body->outline[1]->outline['xmlUrl'])->toBe('https://one.test/feed?a=1&b=2')
        ->and((string) $body->outline[1]->outline['htmlUrl'])->toBe('https://one.test/')
        ->and((string) $body->outline[1]->outline['type'])->toBe('rss')
        ->and($response->getContent())->toContain('<opml version="2.0">');
});

test('an exported file can be imported again', function () {
    $user = User::factory()->create();
    Subscription::factory()->for($user)->for(Category::factory()->for($user)->state(['name' => '"Quotes" <& more>']))
        ->for(Feed::factory()->state(['url' => 'https://one.test/feed']))->create(['custom_title' => "Tom\x08 & <Jerry>"]);
    $contents = $this->actingAs($user)->get(route('feed-export'))->getContent();

    $this->actingAs(User::factory()->create())
        ->post(route('feed-import.upload'), ['file' => UploadedFile::fake()->createWithContent('feeds.opml', $contents)]);

    $this->get(route('feed-import.preview'))->assertInertia(fn (Assert $page) => $page
        ->has('feeds', 1)
        ->where('feeds.0.url', 'https://one.test/feed')
        ->where('feeds.0.title', 'Tom & <Jerry>')
        ->where('feeds.0.category', '"Quotes" <& more>'));
});
