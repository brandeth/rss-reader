<?php

use App\Actions\Feeds\FeedText;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Articles that are no longer in their feed are not read again, so their summaries are changed here.
     */
    public function up(): void
    {
        DB::table('feed_items')
            ->select(['id', 'summary'])
            ->where(fn ($query) => $query
                ->whereLike('summary', '%Comments URL: http%')
                ->orWhereLike('summary', '%Continue reading on %»')
                ->orWhereLike('summary', 'http%'))
            ->chunkById(500, function (Collection $items): void {
                foreach ($items as $item) {
                    DB::table('feed_items')
                        ->where('id', $item->id)
                        ->update(['summary' => app(FeedText::class)->withoutLinkText($item->summary) ?: null]);
                }
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // The removed text is not kept. It comes back when the feed is read again with the earlier code.
    }
};
