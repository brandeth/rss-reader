<?php

use App\Jobs\RefreshFeedJob;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Queue::fake();
});

test('visitors cannot choose feeds', function () {
    $this->get(route('onboarding.show'))->assertRedirect(route('login'));
    $this->post(route('onboarding.store'))->assertRedirect(route('login'));
    $this->delete(route('onboarding.skip'))->assertRedirect(route('login'));
});

test('new users choose their first feeds before they see the list', function () {
    $user = User::factory()->withoutOnboarding()->create();

    $this->actingAs($user)->get(route('dashboard'))->assertRedirect(route('onboarding.show'));

    $this->actingAs($user)->get(route('onboarding.show'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('onboarding')
        ->has('topics', 5)
        ->where('topics.0.name', 'Frontend'));
});

test('users who already follow feeds go straight to the list', function () {
    $user = User::factory()->withoutOnboarding()->has(Subscription::factory())->create();

    $this->actingAs($user)->get(route('dashboard'))->assertOk();
});

test('the chosen feeds are followed and fetched', function () {
    $user = User::factory()->withoutOnboarding()->create();

    $this->actingAs($user)
        ->post(route('onboarding.store'), ['feeds' => ['https://sidebar.io/feed.xml', 'https://react.dev/rss.xml']])
        ->assertRedirect(route('dashboard'))
        ->assertInertiaFlash('toast.message', 'You now follow 2 feeds.');

    expect($user->subscriptions()->pluck('custom_title')->all())->toEqualCanonicalizing(['Sidebar.io', 'React Blog'])
        ->and($user->categories()->orderBy('position')->pluck('name')->all())->toBe(['Frontend', 'Design']);
    Queue::assertPushed(RefreshFeedJob::class, 2);
});

test('choosing nothing asks for a choice', function () {
    $user = User::factory()->withoutOnboarding()->create();

    $this->actingAs($user)->post(route('onboarding.store'), ['feeds' => []])
        ->assertSessionHasErrors(['feeds' => 'Choose at least one feed, or skip this step.']);

    expect($user->fresh()->onboarded_at)->toBeNull();
});

test('users who skip are not asked again', function () {
    $user = User::factory()->withoutOnboarding()->create();

    $this->actingAs($user)->delete(route('onboarding.skip'))->assertRedirect(route('dashboard'));

    $this->actingAs($user->fresh())->get(route('dashboard'))->assertOk();
    $this->actingAs($user->fresh())->get(route('onboarding.show'))->assertRedirect(route('discover'));
});
