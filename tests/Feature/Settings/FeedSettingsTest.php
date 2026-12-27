<?php

use App\Enums\RefreshInterval;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('visitors cannot use the feed settings', function () {
    $this->get(route('feed-settings.edit'))->assertRedirect(route('login'));
    $this->put(route('feed-settings.update'), ['refresh_interval' => 15])->assertRedirect(route('login'));
});

test('feeds are checked every half hour unless a user chooses otherwise', function () {
    $this->actingAs(User::factory()->create())->get(route('feed-settings.edit'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('settings/feeds')
        ->where('auth.user.refresh_interval', 30));
});

test('the refresh interval is saved', function (User $user, string $value, RefreshInterval $interval) {
    $this->actingAs($user)->put(route('feed-settings.update'), ['refresh_interval' => $value])
        ->assertRedirect(route('feed-settings.edit'))
        ->assertInertiaFlash('toast.message', 'Feed settings saved.');

    expect($user->fresh()->refresh_interval)->toBe($interval);
})->with([
    'member' => [fn () => User::factory()->create(), '15', RefreshInterval::QuarterHour],
    'guest' => [fn () => User::factory()->guest()->create(), '60', RefreshInterval::Hour],
    'manual' => [fn () => User::factory()->create(), '0', RefreshInterval::Manual],
]);

test('other intervals are rejected', function (mixed $value) {
    $user = User::factory()->create();

    $this->actingAs($user)->put(route('feed-settings.update'), ['refresh_interval' => $value])
        ->assertSessionHasErrors('refresh_interval');

    expect($user->fresh()->refresh_interval)->toBe(RefreshInterval::HalfHour);
})->with(['1', '-15', 'often', '', null]);
