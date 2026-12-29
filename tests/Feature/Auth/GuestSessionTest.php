<?php

use App\Actions\Feeds\AddStarterFeeds;
use App\Jobs\RefreshFeedJob;
use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\ItemRead;
use App\Models\SavedItem;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(fn () => Queue::fake());

test('a visitor gets a temporary account with the starter feeds', function () {
    $this->post(route('guest.store'))->assertRedirect(route('dashboard'));

    $guest = User::sole();

    $this->assertAuthenticatedAs($guest);
    expect($guest)
        ->is_guest->toBeTrue()
        ->email->toBeNull()
        ->password->toBeNull()
        ->and($guest->subscriptions()->count())->toBe(19)
        ->and($guest->categories()->count())->toBe(5);
});

test('only starter feeds that were never loaded are fetched for a new guest', function () {
    $this->post(route('guest.store'));
    Queue::assertPushed(RefreshFeedJob::class, 19);

    Feed::query()->update(['last_attempted_at' => now()]);
    auth()->logout();
    Queue::fake();
    $this->post(route('guest.store'));

    Queue::assertNothingPushed();
});

test('guests can open every page of the app', function (string $route) {
    $this->actingAs(User::factory()->guest()->create())->get(route($route))->assertOk();
})->with(['dashboard', 'digest', 'saved', 'discover', 'subscriptions.index', 'subscriptions.create', 'feed-import.create', 'feed-settings.edit', 'appearance.edit']);

test('guests see how long their session lasts and users do not', function () {
    config(['session.lifetime' => 120]);

    $this->actingAs(User::factory()->guest()->create())->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('auth.guestLifetime', '2 hours'));
    $this->actingAs(User::factory()->create())->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('auth.guestLifetime', null));
});

test('a closed guest message stays closed for that guest only', function () {
    $guest = User::factory()->guest()->create();

    $this->actingAs($guest)->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('auth.hasClosedGuestMessage', false));

    $this->withUnencryptedCookie('closed_guest_message', (string) $guest->id)->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('auth.hasClosedGuestMessage', true));
    $this->actingAs(User::factory()->guest()->create())->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('auth.hasClosedGuestMessage', false));
});

test('opening the guest link does not create an account', function () {
    $this->get(route('guest.create'))->assertOk()->assertInertia(fn (Assert $page) => $page->component('guest'));

    $this->assertDatabaseEmpty(User::class);
});

test('signed-in users keep their account when they use the guest link', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->get(route('guest.create'))->assertRedirect(route('dashboard'));
    $this->actingAs($user)->post(route('guest.store'))->assertRedirect(route('dashboard'));

    $this->assertAuthenticatedAs($user);
    $this->assertDatabaseCount(User::class, 1);
});

test('starting guest sessions is limited', function () {
    foreach (range(1, 10) as $attempt) {
        $this->post(route('guest.store'))->assertRedirect();
        auth()->logout();
    }

    $this->post(route('guest.store'))->assertTooManyRequests();
});

test('signing up keeps what a guest saved', function () {
    $this->post(route('guest.store'));
    $guest = User::sole();
    $item = FeedItem::factory()->for($guest->subscriptions()->firstOrFail()->feed)->readBy($guest)->savedBy($guest)->create();

    $this->post(route('register.store'), [
        'name' => 'Ada', 'email' => 'ada@example.com', 'password' => 'password', 'password_confirmation' => 'password',
    ])->assertRedirect(route('dashboard', absolute: false));

    $user = User::sole();

    $this->assertAuthenticatedAs($user);
    expect($user)
        ->id->toBe($guest->id)
        ->name->toBe('Ada')
        ->email->toBe('ada@example.com')
        ->is_guest->toBeFalse()
        ->email_verified_at->toBeNull()
        ->and($user->subscriptions()->count())->toBe(19);
    $this->assertDatabaseHas(ItemRead::class, ['user_id' => $user->id, 'feed_item_id' => $item->id]);
    $this->assertDatabaseHas(SavedItem::class, ['user_id' => $user->id, 'feed_item_id' => $item->id]);
});

test('a guest stays a guest when signing up fails', function () {
    User::factory()->create(['email' => 'taken@example.com']);
    $guest = User::factory()->guest()->create();

    $this->actingAs($guest)->post(route('register.store'), [
        'name' => 'Ada', 'email' => 'taken@example.com', 'password' => 'password', 'password_confirmation' => 'password',
    ])->assertSessionHasErrors('email');

    expect($guest->fresh())->is_guest->toBeTrue()->email->toBeNull();
});

test('logging in to an existing account deletes the guest and leaves the account as it was', function () {
    $user = User::factory()->create();
    $this->post(route('guest.store'));
    $guest = User::where('is_guest', true)->sole();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);

    $this->assertAuthenticatedAs($user);
    $this->assertModelMissing($guest);
    expect($user->subscriptions()->count())->toBe(0);
});

test('a failed login keeps the guest session', function () {
    $user = User::factory()->create();
    $this->post(route('guest.store'));
    $guest = User::where('is_guest', true)->sole();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'wrong']);

    $this->assertAuthenticatedAs($guest);
});

test('ending a guest session deletes the guest and the feeds only they followed', function () {
    $guest = User::factory()->guest()->create();
    app(AddStarterFeeds::class)->handle($guest);
    $own = Feed::factory()->has(Subscription::factory()->for($guest))->create();
    $shared = Feed::factory()->has(Subscription::factory()->for($guest))->has(Subscription::factory())->create();

    $this->actingAs($guest)->post(route('logout'));

    $this->assertGuest();
    $this->assertModelMissing($guest);
    $this->assertModelMissing($own);
    $this->assertModelExists($shared);
    expect(Feed::query()->starter()->count())->toBe(19);
});

test('logging out keeps a registered user', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->post(route('logout'));

    $this->assertModelExists($user);
});

test('guests are sent to sign-up from pages that need an account', function (string $method, string $route) {
    $guest = User::factory()->guest()->create();

    $this->actingAs($guest)->call($method, route($route))->assertRedirect(route('register'));
    $this->assertModelExists($guest);
})->with([
    'profile' => ['GET', 'profile.edit'],
    'profile update' => ['PATCH', 'profile.update'],
    'account deletion' => ['DELETE', 'profile.destroy'],
    'security' => ['GET', 'security.edit'],
    'password' => ['PUT', 'user-password.update'],
]);

test('login and sign-up are open to guests but not to registered users', function (string $route) {
    $this->actingAs(User::factory()->guest()->create())->get(route($route))->assertOk();
    $this->actingAs(User::factory()->create())->get(route($route))->assertRedirect(route('dashboard'));
})->with(['login', 'register']);

test('a guest cannot confirm a password they do not have', function () {
    $this->actingAs(User::factory()->guest()->create())
        ->post(route('password.confirm.store'), ['password' => ''])
        ->assertSessionHasErrors('password');
});

test('only guests whose session has ended are deleted', function () {
    config(['session.lifetime' => 120]);
    $ended = User::factory()->guest()->create(['last_seen_at' => now()->subMinutes(131)]);
    $active = User::factory()->guest()->create(['last_seen_at' => now()->subMinutes(119)]);
    $user = User::factory()->create(['last_seen_at' => now()->subYear()]);

    $this->artisan('guests:prune')->assertSuccessful();

    $this->assertModelMissing($ended);
    $this->assertModelExists($active);
    $this->assertModelExists($user);
});

test('using the app keeps a guest session alive', function () {
    $guest = User::factory()->guest()->create(['last_seen_at' => now()->subHour()]);

    $this->freezeSecond();
    $this->actingAs($guest)->get(route('dashboard'));

    expect($guest->fresh()?->last_seen_at?->equalTo(now()))->toBeTrue();
});
