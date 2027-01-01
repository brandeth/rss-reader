<?php

use App\Models\User;

function attemptLogin(User $user, string $visitorAddress)
{
    return test()->withHeader('X-Forwarded-For', $visitorAddress)
        ->post(route('login.store'), ['email' => $user->email, 'password' => 'wrong-password']);
}

test('visitors behind a trusted proxy do not share a login limit', function () {
    config(['trustedproxy.proxies' => '*']);
    $user = User::factory()->create();

    foreach (range(1, 5) as $attempt) {
        attemptLogin($user, '203.0.113.1')->assertRedirect();
    }

    attemptLogin($user, '203.0.113.1')->assertTooManyRequests();
    attemptLogin($user, '203.0.113.2')->assertRedirect();
});

test('the address in X-Real-IP is used instead of one a visitor claims to have', function () {
    config(['trustedproxy.proxies' => '*']);
    $user = User::factory()->create();
    $this->withHeader('X-Real-IP', '203.0.113.1');

    foreach (range(1, 5) as $attempt) {
        attemptLogin($user, "198.51.100.{$attempt}")->assertRedirect();
    }

    attemptLogin($user, '198.51.100.6')->assertTooManyRequests();
});

test('only the header that the host uses is trusted', function () {
    config(['trustedproxy.proxies' => '*', 'trustedproxy.visitor_header' => 'CF-Connecting-IP']);
    $user = User::factory()->create();
    $this->withHeader('CF-Connecting-IP', '203.0.113.1');

    foreach (range(1, 5) as $attempt) {
        $this->withHeader('X-Real-IP', "198.51.100.{$attempt}");
        attemptLogin($user, "198.51.100.{$attempt}")->assertRedirect();
    }

    $this->withHeader('X-Real-IP', '198.51.100.6');
    attemptLogin($user, '198.51.100.6')->assertTooManyRequests();
});

test('visitors can not choose their own address without a trusted proxy', function () {
    $user = User::factory()->create();

    foreach (range(1, 5) as $attempt) {
        attemptLogin($user, "203.0.113.{$attempt}")->assertRedirect();
    }

    attemptLogin($user, '203.0.113.6')->assertTooManyRequests();
});

test('links use https behind a trusted proxy but keep the host of the request', function () {
    config(['trustedproxy.proxies' => '*']);

    $this->withHeaders(['X-Forwarded-Proto' => 'https', 'X-Forwarded-Host' => 'evil.example'])
        ->get('http://reader.test/dashboard')
        ->assertRedirect('https://reader.test/login');
});
