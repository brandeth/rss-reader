<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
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

        // A shared database can have the extension in a schema that the app does not look in by itself.
        $operators = DB::getQueryGrammar()->wrap(DB::table('pg_extension')
            ->join('pg_namespace', 'pg_namespace.oid', '=', 'pg_extension.extnamespace')
            ->where('extname', 'pg_trgm')
            ->value('nspname').'.gin_trgm_ops');

        Schema::table('feed_items', function (Blueprint $table) use ($operators) {
            $table->rawIndex("title {$operators}, summary {$operators}", 'feed_items_search_index')->algorithm('gin');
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
