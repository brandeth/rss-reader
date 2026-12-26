<?php

namespace App\Http\Resources;

use App\Models\FeedItem;
use App\Models\Subscription;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * An item as its reader sees it. The "subscription" relation must be set to the reader's own subscription.
 *
 * @mixin FeedItem
 */
class FeedItemResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var Subscription $subscription */
        $subscription = $this->getRelation('subscription');

        return [
            'id' => $this->id,
            'url' => $this->url,
            'title' => $this->title,
            'summary' => $this->summary,
            'imageUrl' => $this->image_url,
            'hasContent' => (bool) $this->getAttribute('has_content'),
            'date' => $this->sort_at->toIso8601ZuluString(),
            'hasDate' => $this->published_at !== null,
            'isRead' => (bool) $this->getAttribute('is_read'),
            'isSaved' => (bool) $this->getAttribute('is_saved'),
            'savedAt' => $this->whenHas('saved_at', fn (CarbonInterface $savedAt): string => $savedAt->toIso8601ZuluString()),
            'source' => [
                'id' => $subscription->id,
                'title' => $subscription->title(),
                'iconUrl' => $subscription->feed->iconUrl(),
            ],
            'category' => $subscription->category?->name,
        ];
    }
}
