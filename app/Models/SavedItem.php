<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\WithoutIncrementing;
use Illuminate\Database\Eloquent\Attributes\WithoutTimestamps;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Records that a user saved an item for later.
 *
 * @property int $user_id
 * @property int $feed_item_id
 * @property Carbon $saved_at
 */
#[Fillable(['user_id', 'feed_item_id', 'saved_at'])]
#[WithoutIncrementing]
#[WithoutTimestamps]
class SavedItem extends Model
{
    protected $primaryKey = 'feed_item_id';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'saved_at' => 'datetime',
        ];
    }
}
