<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\SubscribeToFeed;
use App\Actions\Feeds\Unsubscribe;
use App\Exceptions\FeedException;
use App\Http\Requests\StoreSubscriptionRequest;
use App\Http\Requests\UpdateSubscriptionRequest;
use App\Http\Resources\SubscriptionResource;
use App\Models\Category;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SubscriptionController extends Controller
{
    /**
     * Show the user's feeds and categories.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $subscriptions = $user->subscriptions()
            ->with('feed')
            ->withLatestItemDate()
            ->withCount(['items as saved_count' => fn (Builder $query) => $query->whereHas(
                'saves',
                fn (Builder $query) => $query->where('user_id', $user->id),
            )])
            ->get()
            ->sortBy(fn (Subscription $subscription): string => $subscription->title(), SORT_NATURAL | SORT_FLAG_CASE)
            ->sortByDesc(fn (Subscription $subscription): bool => $subscription->health()->isProblem())
            ->values();

        return Inertia::render('feeds/index', [
            'feeds' => SubscriptionResource::collection($subscriptions)->resolve($request),
            'categories' => $this->categories($user),
        ]);
    }

    /**
     * Show the form to add a feed.
     */
    public function create(Request $request): Response
    {
        return Inertia::render('feeds/create', [
            'categories' => $this->categories($request->user()),
        ]);
    }

    /**
     * Subscribe the user to a feed after checking that it can be read.
     *
     * @throws ValidationException
     */
    public function store(StoreSubscriptionRequest $request, SubscribeToFeed $subscribeToFeed): RedirectResponse
    {
        try {
            $subscription = $subscribeToFeed->handle(
                $request->user(),
                $request->validated('url'),
                $request->filled('category_id') ? $request->integer('category_id') : null,
            );
        } catch (FeedException $exception) {
            throw ValidationException::withMessages(['url' => $exception->getMessage()]);
        }

        if (! $subscription->wasRecentlyCreated) {
            throw ValidationException::withMessages([
                'url' => __('You already follow this feed as “:title”.', ['title' => $subscription->title()]),
            ]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('You now follow “:title”.', ['title' => $subscription->title()])]);

        return to_route('subscriptions.show', $subscription);
    }

    /**
     * Show the form to edit a feed.
     */
    public function edit(Request $request, Subscription $subscription): Response
    {
        Gate::authorize('update', $subscription);

        return Inertia::render('feeds/edit', [
            'feed' => SubscriptionResource::make($subscription),
            'categories' => $this->categories($request->user()),
        ]);
    }

    /**
     * Change the title and category the user gave to a feed.
     */
    public function update(UpdateSubscriptionRequest $request, Subscription $subscription): RedirectResponse
    {
        Gate::authorize('update', $subscription);

        $subscription->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('“:title” saved.', ['title' => $subscription->title()])]);

        return to_route('subscriptions.index');
    }

    /**
     * Unsubscribe the user from a feed.
     */
    public function destroy(Subscription $subscription, Unsubscribe $unsubscribe): RedirectResponse
    {
        Gate::authorize('delete', $subscription);

        $title = $subscription->title();
        $unsubscribe->handle($subscription);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('You no longer follow “:title”.', ['title' => $title])]);

        return to_route('subscriptions.index');
    }

    /**
     * @return list<array{id: int, name: string}>
     */
    private function categories(User $user): array
    {
        return array_values($user->categories()->orderBy('position')->orderBy('id')->get()
            ->map(fn (Category $category): array => ['id' => $category->id, 'name' => $category->name])
            ->all());
    }
}
