<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\WithoutIncrementing;
use Illuminate\Database\Eloquent\Attributes\WithoutTimestamps;
use Illuminate\Database\Eloquent\Model;

/**
 * Records that a user has read an item. Items without a record are unread.
 *
 * @property int $user_id
 * @property int $feed_item_id
 * @property string|null $batch_id Identifies items that were marked as read together, so it can be undone.
 */
#[Fillable(['user_id', 'feed_item_id', 'batch_id'])]
#[WithoutIncrementing]
#[WithoutTimestamps]
class ItemRead extends Model
{
    protected $primaryKey = 'feed_item_id';
}
