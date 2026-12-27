<?php

use App\Actions\Feeds\HostResolver;
use App\Enums\FeedError;
use App\Jobs\RefreshFeedJob;
use App\Models\Category;
use App\Models\Feed;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;

use function Pest\Laravel\mock;

beforeEach(function () {
    Http::preventStrayRequests();
});

/**
 * Upload an OPML file with the given outlines.
 */
function uploadOutlines(string $outlines): TestResponse
{
    return uploadFile('<?xml version="1.0" encoding="UTF-8"?><opml version="2.0"><head><title>Feeds</title></head><body>'.$outlines.'</body></opml>');
}

function uploadFile(string $contents, string $name = 'feeds.opml'): TestResponse
{
    return test()->post(route('feed-import.upload'), ['file' => UploadedFile::fake()->createWithContent($name, $contents)]);
}

test('visitors cannot import or export feeds', function (string $method, string $route) {
    $this->{$method}(route($route))->assertRedirect(route('login'));
})->with([
    ['get', 'feed-import.create'],
    ['post', 'feed-import.upload'],
    ['get', 'feed-import.preview'],
    ['post', 'feed-import.store'],
    ['get', 'feed-import.result'],
    ['get', 'feed-export'],
]);

test('a file is previewed without adding or requesting anything', function () {
    Queue::fake();
    $this->actingAs(User::factory()->create());

    uploadOutlines('<outline text="Design"><outline type="rss" text="One" xmlUrl="https://one.test/feed"/></outline>')
        ->assertRedirect(route('feed-import.preview'));

    $this->get(route('feed-import.preview'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('feeds/import-preview')
        ->where('room', Subscription::MAX_PER_USER)
        ->where('feeds', [[
            'url' => 'https://one.test/feed',
            'title' => 'One',
            'category' => 'Design',
            'copies' => 1,
            'isFollowed' => false,
            'problem' => null,
        ]]));
    $this->assertDatabaseEmpty(Feed::class);
    $this->assertDatabaseEmpty(Category::class);
    Queue::assertNothingPushed();
});

test('feeds are found in the different ways that readers write them', function (string $outlines, ?string $title, ?string $category) {
    $this->actingAs(User::factory()->create());

    uploadOutlines($outlines);

    $this->get(route('feed-import.preview'))->assertInertia(fn (Assert $page) => $page
        ->has('feeds', 1)
        ->where('feeds.0.url', 'https://one.test/feed')
        ->where('feeds.0.title', $title)
        ->where('feeds.0.category', $category)
        ->where('feeds.0.problem', null));
})->with([
    'without a type' => ['<outline text="One" xmlUrl="https://one.test/feed"/>', 'One', null],
    'lower case attribute' => ['<outline type="rss" text="One" xmlurl="https://one.test/feed"/>', 'One', null],
    'other attribute' => ['<outline type="rss" text="One" url="https://one.test/feed"/>', 'One', null],
    'only an address' => ['<outline xmlUrl="https://one.test/feed"/>', null, null],
    'nested categories' => ['<outline text="Outer"><outline text="Inner"><outline text="One" xmlUrl="https://one.test/feed"/></outline></outline>', 'One', 'Inner'],
    'category without a name' => ['<outline text="Outer"><outline><outline text="One" xmlUrl="https://one.test/feed"/></outline></outline>', 'One', 'Outer'],
    'encoded name' => ['<outline text="Tips &amp;amp; Tricks" xmlUrl="https://one.test/feed"/>', 'Tips & Tricks', null],
    'link to a page' => ['<outline type="link" text="Page" url="https://one.test/"/><outline text="One" xmlUrl="https://one.test/feed"/>', 'One', null],
    'long category' => ['<outline text="'.str_repeat('a', 60).'"><outline text="One" xmlUrl="https://one.test/feed"/></outline>', 'One', str_repeat('a', 50)],
]);

test('duplicates and unusable addresses are flagged', function () {
    $user = User::factory()->create();
    Subscription::factory()->for($user)->for(Feed::factory()->state(['url' => 'https://followed.test/feed']))->create();
    Subscription::factory()->for($user)
        ->for(Feed::factory()->state(['url' => 'https://moved.test/new', 'starter_url' => 'https://moved.test/feed']))->create();
    Subscription::factory()->for(Feed::factory()->state(['url' => 'https://other.test/feed']))->create();
    $this->actingAs($user);

    uploadOutlines(<<<'XML'
        <outline text="Followed" xmlUrl="https://followed.test/feed"/>
        <outline text="Moved" xmlUrl="https://moved.test/feed"/>
        <outline text="Other" xmlUrl="https://other.test/feed"/>
        <outline text="Other again" xmlUrl="https://OTHER.test/feed#top"/>
        <outline text="Private" xmlUrl="http://127.0.0.1/feed"/>
        <outline text="Script" xmlUrl="javascript:alert(1)"/>
        <outline text="Local file" xmlUrl="file:///etc/passwd"/>
        XML);

    $this->get(route('feed-import.preview'))->assertInertia(fn (Assert $page) => $page
        ->where('feeds', fn ($feeds): bool => $feeds->map(fn (array $feed): array => [$feed['title'], $feed['copies'], $feed['isFollowed'], $feed['problem']])->all() === [
            ['Followed', 1, true, null],
            ['Moved', 1, true, null],
            ['Other', 2, false, null],
            ['Private', 1, false, FeedError::BlockedAddress->message()],
            ['Script', 1, false, FeedError::InvalidUrl->message()],
            ['Local file', 1, false, FeedError::InvalidUrl->message()],
        ]));
});

test('files that are not a list of feeds are refused', function (string $contents, string $message) {
    $this->actingAs(User::factory()->create());

    uploadFile($contents)->assertSessionHasErrors(['file' => $message]);

    $this->get(route('feed-import.preview'))->assertRedirect(route('feed-import.create'));
})->with([
    'picture' => [base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), 'This is not an OPML file. Export your feeds from your other reader and choose the file it gives you.'],
    'web page' => ['<html><body><outline xmlUrl="https://one.test/feed"/></body></html>', 'This is not an OPML file. Export your feeds from your other reader and choose the file it gives you.'],
    'text' => ['Hello', 'This is not an OPML file. Export your feeds from your other reader and choose the file it gives you.'],
    'empty file' => ['', 'This is not an OPML file. Export your feeds from your other reader and choose the file it gives you.'],
    'no feeds' => ['<opml version="2.0"><body><outline text="Empty"/></body></opml>', 'There are no feeds in this file.'],
]);

test('a file cannot be too large or list too many feeds', function () {
    $this->actingAs(User::factory()->create());
    $outlines = fn (int $count): string => implode('', array_map(fn (int $number): string => "<outline xmlUrl=\"https://example.com/{$number}\"/>", range(1, $count)));

    $this->post(route('feed-import.upload'), ['file' => UploadedFile::fake()->create('feeds.opml', 1025)])
        ->assertSessionHasErrors(['file' => 'This file is larger than 1 MB, which is too large for a list of feeds.']);
    uploadOutlines($outlines(201))
        ->assertSessionHasErrors(['file' => 'This file has more than 200 feeds. Split it into smaller files and import them one by one.']);
    uploadOutlines($outlines(200))->assertSessionHasNoErrors();
});

test('a file is required', function () {
    $this->actingAs(User::factory()->create())->post(route('feed-import.upload'))
        ->assertSessionHasErrors(['file' => 'Choose the file with your feeds.']);
});

test('entities in a file cannot read files or multiply', function () {
    $this->actingAs(User::factory()->create());
    $path = str_replace('\\', '/', base_path('composer.json'));

    uploadFile(<<<XML
        <?xml version="1.0"?>
        <!DOCTYPE opml [<!ENTITY secret SYSTEM "file:///{$path}"><!ENTITY word "expanded">]>
        <opml version="2.0"><body><outline text="A &word; B" xmlUrl="https://one.test/feed"><outline>&secret;</outline></outline></body></opml>
        XML);

    $this->get(route('feed-import.preview'))->assertInertia(fn (Assert $page) => $page
        ->has('feeds', 1)
        ->where('feeds.0.title', fn (string $title): bool => ! str_contains($title, 'expanded')));
});

test('the previewed feeds are followed in their categories and fetched', function () {
    Queue::fake();
    $user = User::factory()->create();
    $design = Category::factory()->for($user)->create(['name' => 'Design', 'position' => 3]);
    $this->actingAs($user);
    uploadOutlines(<<<'XML'
        <outline text="design"><outline text="One" xmlUrl="https://one.test/feed"/></outline>
        <outline text="Tech"><outline text="Two" xmlUrl="https://two.test/feed"/></outline>
        <outline xmlUrl="https://three.test/feed"/>
        <outline text="Two again" xmlUrl="https://two.test/feed"/>
        <outline text="Private" xmlUrl="http://localhost:8000/feed"/>
        XML);

    $this->post(route('feed-import.store'))->assertRedirect(route('feed-import.result'));

    $subscriptions = $user->subscriptions()->with(['feed', 'category'])->orderBy('id')->get();
    expect($subscriptions->map(fn (Subscription $subscription): array => [$subscription->feed->url, $subscription->custom_title, $subscription->category?->name])->all())->toBe([
        ['https://one.test/feed', 'One', 'Design'],
        ['https://two.test/feed', 'Two', 'Tech'],
        ['https://three.test/feed', null, null],
    ])
        ->and($user->categories()->orderBy('position')->pluck('position', 'name')->all())->toBe(['Design' => 3, 'Tech' => 4])
        ->and($subscriptions[0]->category_id)->toBe($design->id)
        ->and(Feed::count())->toBe(3);
    Queue::assertPushedTimes(RefreshFeedJob::class, 3);

    $this->get(route('feed-import.result'))->assertInertia(fn (Assert $page) => $page
        ->component('feeds/import-result')
        ->has('feeds', 3)
        ->where('feeds.0.health', 'pending')
        ->where('skipped', 1)
        ->has('invalid', 1)
        ->where('invalid.0.title', 'Private')
        ->where('invalid.0.problem', FeedError::BlockedAddress->message()));
});

test('names in a file do not change a feed for other users', function () {
    Queue::fake();
    $feed = Feed::factory()->create(['url' => 'https://one.test/feed', 'title' => 'Original', 'last_attempted_at' => now()]);
    $other = Subscription::factory()->for($feed)->create();
    $user = User::factory()->create();
    $this->actingAs($user);
    uploadOutlines('<outline text="Changed" xmlUrl="https://one.test/feed"/>');

    $this->post(route('feed-import.store'));

    expect($user->subscriptions()->sole()->title())->toBe('Changed')
        ->and($other->fresh()->title())->toBe('Original')
        ->and($feed->fresh()->title)->toBe('Original');
    Queue::assertNothingPushed();
});

test('feeds the user already follows stay as they are', function () {
    Queue::fake();
    $user = User::factory()->create();
    $subscription = Subscription::factory()->for($user)
        ->for(Feed::factory()->state(['url' => 'https://one.test/feed']))->create(['custom_title' => 'Mine']);
    $this->actingAs($user);
    uploadOutlines('<outline text="Tech"><outline text="One" xmlUrl="https://one.test/feed"/><outline text="Two" xmlUrl="https://two.test/feed"/></outline>');

    $this->post(route('feed-import.store'));

    expect($subscription->fresh())->custom_title->toBe('Mine')->category_id->toBeNull()
        ->and($user->subscriptions()->count())->toBe(2);
    $this->get(route('feed-import.result'))->assertInertia(fn (Assert $page) => $page->has('feeds', 1)->where('skipped', 1));
});

test('a file is only imported once', function () {
    Queue::fake();
    $this->actingAs(User::factory()->create());
    uploadOutlines('<outline text="One" xmlUrl="https://one.test/feed"/>');

    $this->post(route('feed-import.store'))->assertRedirect(route('feed-import.result'));
    $this->post(route('feed-import.store'))->assertRedirect(route('feed-import.create'));

    expect(Subscription::count())->toBe(1);
});

test('the result tells which feeds do not work', function () {
    mock(HostResolver::class)->shouldReceive('resolve')->andReturn(['93.184.216.34']);
    Http::fake([
        'https://works.test/feed' => Http::response('<rss version="2.0"><channel><title>Works</title><item><title>Hello</title></item></channel></rss>'),
        'https://gone.test/feed' => Http::response('', 404),
    ]);
    $this->actingAs(User::factory()->create());
    uploadOutlines('<outline xmlUrl="https://works.test/feed"/><outline text="Defunct" xmlUrl="https://gone.test/feed"/>');

    $this->post(route('feed-import.store'));

    $this->get(route('feed-import.result'))->assertInertia(fn (Assert $page) => $page
        ->where('feeds.0.title', 'Works')
        ->where('feeds.0.health', 'healthy')
        ->where('feeds.1.title', 'Defunct')
        ->where('feeds.1.health', 'error')
        ->where('feeds.1.problem', FeedError::NotFound->message()));
});

test('an import cannot go over the number of feeds a user can follow', function () {
    $user = User::factory()->create();
    Subscription::factory()->count(Subscription::MAX_PER_USER - 1)->for($user)->create();
    $this->actingAs($user);
    uploadOutlines('<outline text="Tech"><outline xmlUrl="https://one.test/feed"/><outline xmlUrl="https://two.test/feed"/></outline>');

    $this->get(route('feed-import.preview'))->assertInertia(fn (Assert $page) => $page->where('room', 1));
    $this->post(route('feed-import.store'))
        ->assertSessionHasErrors(['import' => 'You can follow up to 500 feeds. Unfollow some, or import a smaller file.']);

    expect($user->subscriptions()->count())->toBe(Subscription::MAX_PER_USER - 1)
        ->and($user->categories()->count())->toBe(0);
});

test('importing is limited per user, and per address for guests', function () {
    $user = User::factory()->create();
    $import = fn (User $user): TestResponse => $this->actingAs($user)->post(route('feed-import.store'));

    foreach (range(1, 5) as $attempt) {
        $import($user)->assertSessionHasNoErrors();
    }

    $import($user)->assertRedirect()->assertSessionHasErrors(['import' => 'You can import 5 times per hour. Try again later.']);
    $this->flushSession();
    $import(User::factory()->create())->assertSessionHasNoErrors();

    foreach (range(1, 5) as $attempt) {
        $import(User::factory()->guest()->create())->assertSessionHasNoErrors();
    }

    $import(User::factory()->guest()->create())->assertSessionHasErrors('import');
});
