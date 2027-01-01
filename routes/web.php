<?php

use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CategoryOrderController;
use App\Http\Controllers\DigestController;
use App\Http\Controllers\DiscoverController;
use App\Http\Controllers\FeedExportController;
use App\Http\Controllers\FeedIconController;
use App\Http\Controllers\FeedImportController;
use App\Http\Controllers\FeedLookupController;
use App\Http\Controllers\FeedPreviewController;
use App\Http\Controllers\FeedRefreshController;
use App\Http\Controllers\GuestSessionController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\ItemController;
use App\Http\Controllers\ItemReadController;
use App\Http\Controllers\LayoutController;
use App\Http\Controllers\OnboardingController;
use App\Http\Controllers\ReadBatchController;
use App\Http\Controllers\ReaderController;
use App\Http\Controllers\SavedItemController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\SubscriptionController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');
Route::inertia('accessibility', 'accessibility')->name('accessibility');

// Icons are not personal. Without a session, they load faster and browsers can share them between accounts.
Route::get('feed-icons/{icon}', FeedIconController::class)
    ->where('icon', '[0-9]{1,18}')
    ->withoutMiddleware('web')
    ->name('feed-icons.show');

Route::get('guest', [GuestSessionController::class, 'create'])->name('guest.create');
Route::post('guest', [GuestSessionController::class, 'store'])->middleware('throttle:10,1')->name('guest.store');

Route::middleware(['auth', 'verified'])->whereNumber(['item', 'category', 'subscription'])->group(function () {
    Route::get('dashboard', [ItemController::class, 'index'])->name('dashboard');
    Route::get('digest', DigestController::class)->name('digest');
    Route::get('saved', [SavedItemController::class, 'index'])->name('saved');
    Route::get('search', SearchController::class)->name('search');
    Route::get('discover', [DiscoverController::class, 'index'])->name('discover');
    Route::post('discover', [DiscoverController::class, 'store'])->middleware('throttle:60,1')->name('discover.store');
    Route::post('discover/lookup', FeedLookupController::class)->middleware('throttle:20,1')->name('discover.lookup');
    Route::get('discover/preview', FeedPreviewController::class)->middleware('throttle:60,1')->name('discover.preview');
    Route::put('layout', [LayoutController::class, 'update'])->name('layout.update');

    Route::get('get-started', [OnboardingController::class, 'show'])->name('onboarding.show');
    Route::post('get-started', [OnboardingController::class, 'store'])->middleware('throttle:20,1')->name('onboarding.store');
    Route::delete('get-started', [OnboardingController::class, 'destroy'])->name('onboarding.skip');

    Route::get('items/{item}', [ReaderController::class, 'show'])->name('items.show');
    Route::put('items/{item}/read', [ItemReadController::class, 'store'])->name('items.read');
    Route::delete('items/{item}/read', [ItemReadController::class, 'destroy'])->name('items.unread');
    Route::put('items/{item}/saved', [SavedItemController::class, 'store'])->name('items.save');
    Route::delete('items/{item}/saved', [SavedItemController::class, 'destroy'])->name('items.unsave');
    Route::post('read-batches', [ReadBatchController::class, 'store'])->name('read-batches.store');
    Route::delete('read-batches/{batch}', [ReadBatchController::class, 'destroy'])->name('read-batches.destroy');

    Route::get('categories/uncategorized', [ItemController::class, 'uncategorized'])->name('categories.uncategorized');
    Route::get('categories/{category}', [ItemController::class, 'category'])->name('categories.show');
    Route::resource('categories', CategoryController::class)->only(['store', 'update', 'destroy']);
    Route::put('category-order', [CategoryOrderController::class, 'update'])->name('category-order.update');

    Route::post('feeds', [SubscriptionController::class, 'store'])->middleware('throttle:20,1')->name('subscriptions.store');
    Route::resource('feeds', SubscriptionController::class)
        ->only(['index', 'create', 'edit', 'update', 'destroy'])
        ->parameters(['feeds' => 'subscription'])
        ->names('subscriptions');
    Route::post('feeds/refresh', [FeedRefreshController::class, 'all'])->middleware('throttle:20,1')->name('subscriptions.refresh-all');
    Route::post('feeds/{subscription}/refresh', [FeedRefreshController::class, 'one'])->middleware('throttle:20,1')->name('subscriptions.refresh');
    Route::get('feeds/import', [FeedImportController::class, 'create'])->name('feed-import.create');
    Route::post('feeds/import', [FeedImportController::class, 'upload'])->middleware('throttle:20,1')->name('feed-import.upload');
    Route::get('feeds/import/preview', [FeedImportController::class, 'preview'])->name('feed-import.preview');
    Route::post('feeds/import/preview', [FeedImportController::class, 'store'])->middleware('throttle:feed-imports')->name('feed-import.store');
    Route::get('feeds/import/result', [FeedImportController::class, 'result'])->name('feed-import.result');
    Route::get('feeds/export', FeedExportController::class)->middleware('throttle:20,1')->name('feed-export');
    Route::get('feeds/{subscription}', [ItemController::class, 'subscription'])->name('subscriptions.show');
});

require __DIR__.'/settings.php';
