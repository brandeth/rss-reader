<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Trigrams let the database find a word anywhere in a text without reading every item.
        Schema::ensureExtensionExists('pg_trgm');

        Schema::table('feed_items', function (Blueprint $table) {
            $table->rawIndex('title gin_trgm_ops, summary gin_trgm_ops', 'feed_items_search_index')->algorithm('gin');
        });
    }

    /**
     * Reverse the migrations. The extension stays, because something else may use it.
     */
    public function down(): void
    {
        Schema::table('feed_items', function (Blueprint $table) {
            $table->dropIndex('feed_items_search_index');
        });
    }
};
