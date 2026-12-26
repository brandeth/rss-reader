<?php

namespace Database\Factories;

use App\Models\Feed;
use App\Models\FeedItem;
use App\Models\ItemRead;
use App\Models\SavedItem;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FeedItem>
 */
class FeedItemFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'feed_id' => Feed::factory(),
            'guid_hash' => hash('sha256', fake()->unique()->uuid()),
            'url' => fake()->url(),
            'title' => fake()->sentence(),
            'author' => fake()->name(),
            'summary' => fake()->paragraph(),
            'published_at' => now(),
            'sort_at' => now(),
        ];
    }

    /**
     * Indicate that a user has read the item.
     */
    public function readBy(User $user): static
    {
        return $this->afterCreating(function (FeedItem $item) use ($user): void {
            ItemRead::create(['user_id' => $user->id, 'feed_item_id' => $item->id]);
        });
    }

    /**
     * Indicate that a user saved the item for later.
     */
    public function savedBy(User $user, ?CarbonInterface $savedAt = null): static
    {
        return $this->afterCreating(function (FeedItem $item) use ($user, $savedAt): void {
            SavedItem::create(['user_id' => $user->id, 'feed_item_id' => $item->id, 'saved_at' => $savedAt ?? now()]);
        });
    }
}
