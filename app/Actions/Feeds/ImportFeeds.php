<?php

namespace App\Actions\Feeds;

use App\Exceptions\OpmlException;
use App\Jobs\RefreshFeedJob;
use App\Models\Category;
use App\Models\Feed;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * @phpstan-import-type ListedFeed from ReadOpml
 */
class ImportFeeds
{
    /**
     * Get the addresses of the listed feeds that the user already follows.
     *
     * @param  list<ListedFeed>  $listed
     * @return list<string>
     */
    public function followed(User $user, array $listed): array
    {
        $feeds = $this->find(array_column($listed, 'url'));
        $followedIds = $user->subscriptions()->whereIn('feed_id', $feeds->pluck('id'))->pluck('feed_id');

        return array_values($feeds->filter(fn (Feed $feed): bool => $followedIds->contains($feed->id))->keys()->all());
    }

    /**
     * Subscribe a user to the listed feeds that can be used and that they do not follow yet.
     *
     * The feeds themselves are shared with other users, so the names in the list only go to this user's
     * subscriptions. Whether a feed works is found out in the background.
     *
     * @param  list<ListedFeed>  $listed
     * @return Collection<int, Subscription> The new subscriptions.
     *
     * @throws OpmlException
     */
    public function handle(User $user, array $listed): Collection
    {
        $subscriptions = DB::transaction(function () use ($user, $listed): Collection {
            // Two imports at the same time could otherwise go over the limit together.
            User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();

            $followed = $this->followed($user, $listed);
            $new = collect($listed)->filter(fn (array $feed): bool => $feed['error'] === null && ! in_array($feed['url'], $followed, true));

            if ($new->count() > Subscription::roomFor($user)) {
                throw new OpmlException(__('You can follow up to :count feeds. Unfollow some, or import a smaller file.', ['count' => Subscription::MAX_PER_USER]));
            }

            $feeds = $this->findOrCreate(array_values($new->pluck('url')->all()));
            $categories = $this->categories($user, $new->pluck('category')->filter()->unique());

            return $new
                ->unique(fn (array $feed): int => $feeds[$feed['url']]->id)
                ->map(fn (array $feed): Subscription => $user->subscriptions()->create([
                    'feed_id' => $feeds[$feed['url']]->id,
                    'category_id' => $feed['category'] === null ? null : $categories[mb_strtolower($feed['category'])]->id,
                    'custom_title' => $feed['title'] === $feeds[$feed['url']]->title ? null : $feed['title'],
                ])->setRelation('feed', $feeds[$feed['url']]))
                ->values();
        });

        // The scheduler would find new feeds too, but only after a few minutes.
        $subscriptions
            ->filter(fn (Subscription $subscription): bool => $subscription->feed->last_attempted_at === null)
            ->each(fn (Subscription $subscription) => RefreshFeedJob::dispatch($subscription->feed));

        return $subscriptions;
    }

    /**
     * Get the feeds that are already known by the address they are listed with.
     *
     * @param  list<string>  $urls
     * @return Collection<string, Feed>
     */
    private function find(array $urls): Collection
    {
        $feeds = Feed::query()->whereIn('url', $urls)->orWhereIn('starter_url', $urls)->get()->toBase();

        // A curated feed that moved is still recognized by the address it had before.
        return $feeds->whereNotNull('starter_url')->keyBy(fn (Feed $feed): string => (string) $feed->starter_url)
            ->merge($feeds->keyBy(fn (Feed $feed): string => $feed->url))
            ->only($urls);
    }

    /**
     * @param  list<string>  $urls
     * @return Collection<string, Feed>
     */
    private function findOrCreate(array $urls): Collection
    {
        $missing = array_diff($urls, $this->find($urls)->keys()->all());

        Feed::query()->insertOrIgnore(array_values(array_map(
            fn (string $url): array => ['url' => $url, 'created_at' => now(), 'updated_at' => now()],
            $missing,
        )));

        return $this->find($urls);
    }

    /**
     * Get the user's categories by their name in lower case, and create the ones that are missing.
     *
     * @param  Collection<int, string>  $names
     * @return Collection<string, Category>
     */
    private function categories(User $user, Collection $names): Collection
    {
        $categories = $user->categories()->get()->toBase()->keyBy(fn (Category $category): string => mb_strtolower($category->name));
        $position = (int) $categories->max('position');

        foreach ($names as $name) {
            if (! $categories->has(mb_strtolower($name))) {
                $categories->put(mb_strtolower($name), $user->categories()->create(['name' => $name, 'position' => ++$position]));
            }
        }

        return $categories;
    }
}
