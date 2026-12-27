<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('visitors can read the accessibility page', function () {
    $this->get(route('accessibility'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('accessibility'));
});

test('users can read the accessibility page before they verify their email address', function () {
    $this->actingAs(User::factory()->unverified()->create())
        ->get(route('accessibility'))
        ->assertOk();
});
