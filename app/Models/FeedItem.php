<?php

namespace App\Models;

use Database\Factories\FeedItemFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property int $feed_id
 * @property string $guid_hash
 * @property string|null $url
 * @property string $title Plain text.
 * @property string|null $author
 * @property string|null $summary Plain text.
 * @property string|null $content Untrusted HTML from the feed. Sanitize it before rendering.
 * @property string|null $image_url A picture on the website of the feed.
 * @property Carbon|null $published_at The date the feed gave, if any.
 * @property Carbon $sort_at The date to order by, always set and never in the future.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['guid_hash', 'url', 'title', 'author', 'summary', 'content', 'image_url', 'published_at', 'sort_at'])]
class FeedItem extends Model
{
    /** @use HasFactory<FeedItemFactory> */
    use HasFactory;

    private const MAX_SEARCH_LENGTH = 100;

    /**
     * @return BelongsTo<Feed, $this>
     */
    public function feed(): BelongsTo
    {
        return $this->belongsTo(Feed::class);
    }

    /**
     * @return HasMany<ItemRead, $this>
     */
    public function reads(): HasMany
    {
        return $this->hasMany(ItemRead::class);
    }

    /**
     * @return HasMany<SavedItem, $this>
     */
    public function saves(): HasMany
    {
        return $this->hasMany(SavedItem::class);
    }

    /**
     * Select what lists show of an item, and whether the user read or saved it.
     *
     * @param  Builder<FeedItem>  $query
     */
    #[Scope]
    protected function forList(Builder $query, User $user): void
    {
        $query
            ->select($query->qualifyColumns(['id', 'feed_id', 'url', 'title', 'summary', 'image_url', 'published_at', 'sort_at']))
            ->selectRaw('content is not null as has_content')
            ->withExists([
                'reads as is_read' => fn (Builder $query) => $query->where('user_id', $user->id),
                'saves as is_saved' => fn (Builder $query) => $query->where('user_id', $user->id),
            ]);
    }

    /**
     * Limit the query to items the user saved, and make the date they were saved available.
     *
     * @param  Builder<FeedItem>  $query
     */
    #[Scope]
    protected function savedBy(Builder $query, User $user): void
    {
        $query->join('saved_items', fn (JoinClause $join) => $join
            ->on('saved_items.feed_item_id', '=', 'feed_items.id')
            ->where('saved_items.user_id', $user->id));
    }

    /**
     * Limit the query to items with every word of a search in the title or summary.
     *
     * @param  Builder<FeedItem>  $query
     */
    #[Scope]
    protected function matching(Builder $query, string $search): void
    {
        foreach (Str::of($search)->limit(self::MAX_SEARCH_LENGTH, '')->split('/\s+/u', flags: PREG_SPLIT_NO_EMPTY) as $word) {
            $pattern = '%'.addcslashes($word, '\\%_').'%';

            $query->where(fn (Builder $query) => $query
                ->whereLike('title', $pattern)
                ->orWhereLike('summary', $pattern));
        }
    }

    /**
     * Limit the query to items the user has not read yet.
     *
     * @param  Builder<FeedItem>  $query
     */
    #[Scope]
    protected function unreadBy(Builder $query, User $user): void
    {
        $query->whereDoesntHave('reads', fn (Builder $query) => $query->where('user_id', $user->id));
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'sort_at' => 'datetime',
        ];
    }
}
