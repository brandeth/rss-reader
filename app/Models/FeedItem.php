<?php

namespace App\Models;

use Database\Factories\FeedItemFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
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
 * @property Carbon|null $published_at The date the feed gave, if any.
 * @property Carbon $sort_at The date to order by, always set and never in the future.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['guid_hash', 'url', 'title', 'author', 'summary', 'content', 'published_at', 'sort_at'])]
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
