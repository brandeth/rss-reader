<?php

namespace App\Models;

use App\Enums\FeedError;
use App\Enums\FeedStatus;
use App\Enums\RefreshInterval;
use Database\Factories\FeedFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * A feed is shared by everyone who subscribes to it, so it is only fetched once.
 *
 * @property int $id
 * @property string $url
 * @property string|null $starter_url The configured address of a curated feed.
 * @property string|null $title
 * @property string|null $description
 * @property string|null $site_url
 * @property string|null $icon_url
 * @property int|null $feed_icon_id The stored copy of the icon.
 * @property FeedStatus $status
 * @property FeedError|null $last_error
 * @property int $failure_count
 * @property string|null $etag
 * @property string|null $last_modified
 * @property Carbon|null $last_attempted_at
 * @property Carbon|null $last_succeeded_at
 * @property Carbon|null $next_fetch_at The earliest time to fetch again, after a problem or because the website asks for it.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'url', 'starter_url', 'title', 'description', 'site_url', 'icon_url', 'status', 'last_error', 'failure_count',
    'etag', 'last_modified', 'last_attempted_at', 'last_succeeded_at', 'next_fetch_at',
])]
class Feed extends Model
{
    /** @use HasFactory<FeedFactory> */
    use HasFactory;

    public const MAX_URL_LENGTH = 768;

    /**
     * Fetches start a little after the scheduler runs. Without this, every feed would wait for one more run.
     */
    private const SCHEDULE_SLACK_MINUTES = 1;

    /**
     * Feeds are almost always shown with their icon.
     *
     * @var list<string>
     */
    protected $with = ['icon'];

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'pending',
        'failure_count' => 0,
    ];

    /**
     * @return HasMany<Subscription, $this>
     */
    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    /**
     * @return HasMany<FeedItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(FeedItem::class);
    }

    /**
     * @return BelongsTo<FeedIcon, $this>
     */
    public function icon(): BelongsTo
    {
        return $this->belongsTo(FeedIcon::class, 'feed_icon_id')->select(FeedIcon::LISTED);
    }

    /**
     * Get the address of the stored icon, or null when there is none yet.
     */
    public function iconUrl(): ?string
    {
        return $this->icon?->copyUrl();
    }

    /**
     * Get the address of the feed's own icon, or the usual address of its website's icon.
     */
    public function iconSource(): string
    {
        return $this->icon_url ?? rtrim((string) preg_replace('#^(https?://[^/?\#]+).*$#is', '$1', $this->site_url ?? $this->url), '/').'/favicon.ico';
    }

    /**
     * Limit the query to feeds that are ready for another fetch and that someone wants to have checked by now.
     *
     * A feed is shared, so the shortest interval of the people who follow it counts. Every feed is
     * fetched once, even when they only want to check it themselves.
     *
     * @param  Builder<Feed>  $query
     */
    #[Scope]
    protected function due(Builder $query): void
    {
        $query
            ->where(fn (Builder $query) => $query
                ->whereNull('next_fetch_at')
                ->orWhere('next_fetch_at', '<=', now()))
            ->where(function (Builder $query): void {
                $query
                    ->where(fn (Builder $query) => $query->whereNull('last_attempted_at')->whereHas('subscriptions'))
                    ->orWhere(fn (Builder $query) => $query->starter()->notCheckedFor(config()->integer('feeds.refresh_interval')));

                foreach (RefreshInterval::automatic() as $interval) {
                    $query->orWhere(fn (Builder $query) => $query
                        ->notCheckedFor($interval->value)
                        ->whereHas('subscriptions.user', fn (Builder $query) => $query->where('refresh_interval', $interval)));
                }
            });
    }

    /**
     * Limit the query to feeds whose last check is a number of minutes ago.
     *
     * When to retry a feed with a problem only depends on "next_fetch_at".
     *
     * @param  Builder<Feed>  $query
     */
    #[Scope]
    protected function notCheckedFor(Builder $query, int $minutes): void
    {
        $query->where(fn (Builder $query) => $query
            ->whereNull('last_attempted_at')
            ->orWhereIn('status', [FeedStatus::Error, FeedStatus::Dead])
            ->orWhere('last_attempted_at', '<=', now()->subMinutes($minutes - self::SCHEDULE_SLACK_MINUTES)));
    }

    /**
     * Limit the query to the curated feeds, which are always kept up to date so that they are ready for new readers.
     *
     * @param  Builder<Feed>  $query
     */
    #[Scope]
    protected function starter(Builder $query): void
    {
        $query->whereIn('starter_url', self::starterUrls());
    }

    /**
     * Limit the query to feeds that can be deleted, because nobody follows them and they are not curated.
     *
     * @param  Builder<Feed>  $query
     */
    #[Scope]
    protected function unused(Builder $query): void
    {
        $query
            ->whereDoesntHave('subscriptions')
            ->where(fn (Builder $query) => $query
                ->whereNull('starter_url')
                ->orWhereNotIn('starter_url', self::starterUrls()));
    }

    /**
     * @return list<string>
     */
    private static function starterUrls(): array
    {
        return array_column(array_merge(...array_values(config()->array('feeds.starter'))), 'url');
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => FeedStatus::class,
            'last_error' => FeedError::class,
            'last_attempted_at' => 'datetime',
            'last_succeeded_at' => 'datetime',
            'next_fetch_at' => 'datetime',
        ];
    }
}
