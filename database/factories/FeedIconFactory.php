<?php

namespace Database\Factories;

use App\Models\FeedIcon;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FeedIcon>
 */
class FeedIconFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'url' => fake()->unique()->url().'/favicon.ico',
            'type' => 'image/svg+xml',
            'content' => base64_encode('<svg xmlns="http://www.w3.org/2000/svg"/>'),
            'checked_at' => now(),
        ];
    }
}
