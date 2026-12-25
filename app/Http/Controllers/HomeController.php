<?php

namespace App\Http\Controllers;

use App\Models\Feed;
use App\Models\FeedItem;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    private const PREVIEW_CATEGORIES = ['Frontend', 'Design', 'Backend & DevOps'];

    private const PREVIEW_SIZE = 5;

    private const CACHE_KEY = 'landing.articles';

    /**
     * Show the landing page with recent articles from the starter feeds.
     */
    public function __invoke(): Response
    {
        $starters = config()->array('feeds.starter');
        $articles = Cache::get(self::CACHE_KEY) ?? $this->articles($starters);

        // On a new installation the first articles arrive within minutes, so an empty list is not kept.
        if ($articles !== []) {
            Cache::add(self::CACHE_KEY, $articles, now()->addMinutes(5));
        }

        return Inertia::render('welcome', [
            'articles' => $articles,
            'categories' => collect($starters)
                ->map(fn (array $feeds, string $name): array => ['name' => $name, 'feeds' => array_column($feeds, 'title')])
                ->values(),
        ]);
    }

    /**
     * Get the newest article of the feeds that published last.
     *
     * @param  array<string, list<array{title: string, url: string, site_url: string}>>  $starters
     * @return list<array{id: int, title: string, summary: string|null, source: string, category: string, date: string}>
     */
    private function articles(array $starters): array
    {
        $sources = [];

        foreach (self::PREVIEW_CATEGORIES as $category) {
            foreach ($starters[$category] ?? [] as $feed) {
                $sources[$feed['url']] = ['source' => $feed['title'], 'category' => $category];
            }
        }

        return array_values(Feed::query()
            ->whereIn('starter_url', array_keys($sources))
            ->with(['items' => fn ($query) => $query
                ->select(['id', 'feed_id', 'title', 'summary', 'sort_at'])
                ->orderByDesc('sort_at')
                ->limit(1)])
            ->get()
            ->flatMap(fn (Feed $feed) => $feed->items->map(fn (FeedItem $item): array => [
                'id' => $item->id,
                'title' => $item->title,
                'summary' => $item->summary,
                'date' => $item->sort_at->toIso8601ZuluString(),
                ...$sources[$feed->starter_url],
            ]))
            ->sortByDesc('date')
            ->take(self::PREVIEW_SIZE)
            ->all());
    }
}
