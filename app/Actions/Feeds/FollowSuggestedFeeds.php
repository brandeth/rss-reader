<?php

namespace App\Actions\Feeds;

use App\Jobs\RefreshFeedJob;
use App\Models\Feed;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class FollowSuggestedFeeds
{
    public function __construct(private FeedCatalogue $catalogue, private LoadCuratedFeeds $loadCuratedFeeds) {}

    /**
     * Subscribe a user to feeds from the catalogue, in the category they are listed in.
     *
     * Feeds the user already follows stay as they are.
     *
     * @param  list<string>  $urls  The addresses of the feeds in the catalogue.
     * @return int The number of feeds that were added.
     */
    public function handle(User $user, array $urls): int
    {
        $chosen = $this->catalogue->categories()
            ->map(fn (array $feeds): Collection => collect($feeds)->whereIn('url', $urls)->values())
            ->filter->isNotEmpty();

        [$feeds, $count] = DB::transaction(function () use ($user, $chosen): array {
            $feeds = $this->loadCuratedFeeds->handle($chosen->flatten(1));
            $position = (int) $user->categories()->max('position');
            $count = 0;

            foreach ($chosen as $name => $curated) {
                $followed = $user->subscriptions()->whereIn('feed_id', $curated->map(fn (array $feed): int => $feeds[$feed['url']]->id))->pluck('feed_id');
                $missing = $curated->reject(fn (array $feed): bool => $followed->contains($feeds[$feed['url']]->id));

                if ($missing->isEmpty()) {
                    continue;
                }

                $category = $user->categories()->firstOrCreate(['name' => $name], ['position' => ++$position]);

                foreach ($missing as $feed) {
                    $user->subscriptions()->create([
                        'feed_id' => $feeds[$feed['url']]->id,
                        'category_id' => $category->id,
                        'custom_title' => $feed['title'],
                    ]);
                    $count++;
                }
            }

            return [$feeds, $count];
        });

        // The scheduler would find new feeds too, but only after a few minutes.
        $feeds->whereNull('last_attempted_at')->each(fn (Feed $feed) => RefreshFeedJob::dispatch($feed));

        return $count;
    }
}
