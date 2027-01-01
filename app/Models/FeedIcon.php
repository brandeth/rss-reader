<?php

namespace App\Models;

use Database\Factories\FeedIconFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * A copy of the icon of a website. Readers load it from here, so the website does not learn who they are.
 *
 * @property int $id
 * @property string $url The address of the original.
 * @property string|null $type Null until the icon has been downloaded, or when the website has none.
 * @property string|null $content The image in base64, which every database can store as text.
 * @property Carbon|null $checked_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['url', 'type', 'content', 'checked_at'])]
class FeedIcon extends Model
{
    /** @use HasFactory<FeedIconFactory> */
    use HasFactory;

    public const MAX_URL_LENGTH = 768;

    /** Everything that lists need. The image itself is left out, because it can be large. */
    public const LISTED = ['id', 'url', 'type', 'checked_at'];

    private const CHECK_DAYS = 30;

    private const CHECK_MISSING_DAYS = 1;

    /**
     * @return HasMany<Feed, $this>
     */
    public function feeds(): HasMany
    {
        return $this->hasMany(Feed::class);
    }

    /**
     * Get the address of the copy, if there is one.
     */
    public function copyUrl(): ?string
    {
        return $this->type === null ? null : route('feed-icons.show', $this->id, absolute: false);
    }

    /**
     * Limit the query to icons that were never downloaded, or that may have changed since.
     *
     * @param  Builder<FeedIcon>  $query
     */
    #[Scope]
    protected function due(Builder $query): void
    {
        $query->where(fn (Builder $query) => $query
            ->whereNull('checked_at')
            ->orWhere('checked_at', '<=', now()->subDays(self::CHECK_DAYS))
            ->orWhere(fn (Builder $query) => $query
                ->whereNull('type')
                ->where('checked_at', '<=', now()->subDays(self::CHECK_MISSING_DAYS))));
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'checked_at' => 'datetime',
        ];
    }
}
