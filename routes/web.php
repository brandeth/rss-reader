<?php

use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
    Route::inertia('digest', 'digest')->name('digest');
    Route::inertia('saved', 'saved')->name('saved');
    Route::inertia('discover', 'discover')->name('discover');
});

require __DIR__.'/settings.php';
