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
        Schema::create('feeds', function (Blueprint $table) {
            $table->id();
            $table->string('url', 768)->unique();
            $table->string('title')->nullable();
            $table->text('description')->nullable();
            $table->text('site_url')->nullable();
            $table->text('icon_url')->nullable();
            $table->string('status')->default('pending');
            $table->string('last_error')->nullable();
            $table->unsignedInteger('failure_count')->default(0);
            $table->text('etag')->nullable();
            $table->text('last_modified')->nullable();
            $table->timestamp('last_attempted_at')->nullable();
            $table->timestamp('last_succeeded_at')->nullable();
            $table->timestamp('next_fetch_at')->nullable()->index();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('feeds');
    }
};
