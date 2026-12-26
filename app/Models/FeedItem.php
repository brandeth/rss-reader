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
use Illuminate\Support\Carbon;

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
