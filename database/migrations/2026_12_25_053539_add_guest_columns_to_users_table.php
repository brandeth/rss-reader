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
        Schema::table('users', function (Blueprint $table) {
            $table->string('email')->nullable()->change();
            $table->string('password')->nullable()->change();
            $table->boolean('is_guest')->default(false);
            $table->timestamp('last_seen_at')->nullable();

            $table->index(['is_guest', 'last_seen_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('users')->where('is_guest', true)->delete();

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['is_guest', 'last_seen_at']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['is_guest', 'last_seen_at']);
            $table->string('email')->nullable(false)->change();
            $table->string('password')->nullable(false)->change();
        });
    }
};
