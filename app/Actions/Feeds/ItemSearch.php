<?php

namespace App\Actions\Feeds;

use App\Enums\SearchPeriod;
use App\Models\FeedItem;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\Request;

/**
 * What a user looks for on the search page. The reader uses it too, to stay within the results.
 */
final readonly class ItemSearch
{
    /**
     * @param  'all'|'category'|'uncategorized'|'feed'  $type  Which of the user's lists to look through.
     * @param  int|null  $id  The category or subscription, for lists that belong to one.
     */
    private function __construct(
        private User $user,
        public string $text,
        public string $type,
        public ?int $id,
        public ?SearchPeriod $period,
    ) {}

    /**
     * Read the search from the address. A list that does not exist or has no feeds falls back to all items.
     */
    public static function fromRequest(Request $request, User $user): self
    {
        $id = $request->integer('id');
        $type = match ($request->query('in')) {
            'category' => 'category',
            'uncategorized' => 'uncategorized',
            'feed' => 'feed',
            default => 'all',
        };

        if ($type !== 'all' && $user->subscriptions()->inList($type, $id)->doesntExist()) {
            $type = 'all';
        }

        return new self(
            $user,
            $request->string('search')->trim()->toString(),
            $type,
            in_array($type, ['category', 'feed'], true) ? $id : null,
            SearchPeriod::tryFrom($request->string('period')->toString()),
        );
    }

    /**
     * Get the user's subscriptions that are looked through.
     *
     * @return HasMany<Subscription, User>
     */
    public function subscriptions(): HasMany
    {
        return $this->user->subscriptions()->inList($this->type, (int) $this->id);
    }

    /**
     * Get the items that match. Without any text, nothing does.
     *
     * @return Builder<FeedItem>
     */
    public function items(): Builder
    {
        return FeedItem::query()
            ->whereIn('feed_id', $this->subscriptions()->select('feed_id'))
            ->when($this->text === '', fn (Builder $query) => $query->whereRaw('false'))
            ->when($this->period, fn (Builder $query, SearchPeriod $period) => $query->where('sort_at', '>=', $period->start()))
            ->matching($this->text);
    }

    /**
     * Get the parameters for the address of the search, in alphabetical order.
     *
     * @return array<string, int|string>
     */
    public function toQuery(): array
    {
        return array_filter([
            'id' => $this->id,
            'in' => $this->type === 'all' ? null : $this->type,
            'period' => $this->period?->value,
            'search' => $this->text,
        ], fn (int|string|null $value): bool => $value !== null && $value !== '');
    }
}
