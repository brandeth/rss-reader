<?php

namespace Database\Factories;

use App\Models\Feed;
use App\Models\FeedItem;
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
}
