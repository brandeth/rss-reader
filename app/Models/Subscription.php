<?php

namespace App\Models;

use App\Enums\FeedHealth;
use App\Enums\FeedStatus;
use Database\Factories\SubscriptionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int $feed_id
 * @property int|null $category_id
 * @property string|null $custom_title
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read int|null $unread_count Only set by the "withStats" scope.
 * @property-read int|null $saved_count Only set where feeds are managed.
 * @property-read Carbon|null $latest_item_at Only set by the "withStats" scope.
 */
#[Fillable(['feed_id', 'category_id', 'custom_title'])]
class Subscription extends Model
{
    /** @use HasFactory<SubscriptionFactory> */
    use HasFactory;

    public const MAX_PER_USER = 500;

    private const QUIET_AFTER_DAYS = 30;

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Feed, $this>
     */
    public function feed(): BelongsTo
    {
        return $this->belongsTo(Feed::class);
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * @return HasMany<FeedItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(FeedItem::class, 'feed_id', 'feed_id');
    }

    /**
     * Get how many more feeds a user can follow.
     */
    public static function roomFor(User $user): int
    {
        return max(0, self::MAX_PER_USER - $user->subscriptions()->count());
    }

    /**
     * Get the name the user knows the feed by.
     */
    public function title(): string
    {
        return $this->custom_title ?? $this->feed->title ?? parse_url($this->feed->url, PHP_URL_HOST) ?: $this->feed->url;
    }

    /**
     * Get the health of the feed. A feed that has not published lately is quiet, which is not a problem.
     */
    public function health(): FeedHealth
    {
        return match ($this->feed->status) {
            FeedStatus::Pending => FeedHealth::Pending,
            FeedStatus::Error => FeedHealth::Error,
            FeedStatus::Dead => FeedHealth::Dead,
            FeedStatus::Active => $this->latest_item_at?->lt(now()->subDays(self::QUIET_AFTER_DAYS))
                ? FeedHealth::Quiet
                : FeedHealth::Healthy,
        };
    }

    /**
     * Limit the query to the feeds of one of the lists that items are shown in.
     *
     * @param  Builder<Subscription>  $query
     * @param  int  $id  The category or subscription, for lists that belong to one.
     */
    #[Scope]
    protected function inList(Builder $query, string $type, int $id): void
    {
        match ($type) {
            'category' => $query->where('category_id', $id),
            'uncategorized' => $query->whereNull('category_id'),
            'feed' => $query->whereKey($id),
            default => $query,
        };
    }

    /**
     * Add the number of unread items and the date of the newest item.
     *
     * @param  Builder<Subscription>  $query
     */
    #[Scope]
    protected function withStats(Builder $query, User $user): void
    {
        $query
            ->withCount(['items as unread_count' => fn (Builder $query) => $query->whereDoesntHave(
                'reads',
                fn (Builder $query) => $query->where('user_id', $user->id),
            )])
            ->withMax('items as latest_item_at', 'sort_at')
            ->withCasts(['latest_item_at' => 'datetime']);
    }
}
