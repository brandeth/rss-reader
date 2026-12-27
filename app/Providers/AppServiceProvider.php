<?php

namespace App\Providers;

use App\Jobs\RefreshFeedJob;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\DevCommands;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureRateLimiting();

        DevCommands::artisan('schedule:work', 'schedule');
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    /**
     * Configure the rate limiters used by the application.
     */
    protected function configureRateLimiting(): void
    {
        RateLimiter::for('feed-hosts', fn (RefreshFeedJob $job): Limit => Limit::perMinute(10)
            ->by((string) parse_url($job->feed->url, PHP_URL_HOST)));

        // Guests can start over with a new account, so they are recognized by their address.
        RateLimiter::for('feed-imports', fn (Request $request): Limit => Limit::perHour(5)
            ->by($request->user()?->is_guest ? "guest:{$request->ip()}" : "user:{$request->user()?->id}")
            ->response(fn (): RedirectResponse => back()->withErrors([
                'import' => __('You can import 5 times per hour. Try again later.'),
            ])));
    }
}
