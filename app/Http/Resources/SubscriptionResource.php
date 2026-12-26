<?php

namespace App\Http\Resources;

use App\Models\Subscription;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Subscription
 */
class SubscriptionResource extends JsonResource
{
    public static $wrap = null;

    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title(),
            'customTitle' => $this->custom_title,
            'originalTitle' => $this->feed->title,
            'categoryId' => $this->category_id,
            'description' => $this->feed->description,
            'feedUrl' => $this->feed->url,
            'siteUrl' => $this->feed->site_url,
            'iconUrl' => $this->feed->iconUrl(),
            'health' => $this->health()->value,
            'problem' => $this->feed->last_error?->message(),
            'lastUpdatedAt' => $this->feed->last_succeeded_at?->toIso8601ZuluString(),
            'nextCheckAt' => $this->feed->next_fetch_at?->toIso8601ZuluString(),
            'savedCount' => (int) $this->saved_count,
            'latestItemAt' => $this->latest_item_at?->toIso8601ZuluString(),
        ];
    }
}
