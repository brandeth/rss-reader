<?php

namespace App\Http\Middleware;

use App\Actions\Feeds\BuildSidebar;
use Carbon\CarbonInterval;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
                'guestLifetime' => $request->user()?->is_guest
                    ? CarbonInterval::minutes(config()->integer('session.lifetime'))->cascade()->forHumans()
                    : null,
                // The browser stores who closed the message, so that the next guest still sees it.
                'hasClosedGuestMessage' => $request->user() !== null
                    && $request->cookie('closed_guest_message') === (string) $request->user()->id,
            ],
            'sidebar' => fn () => $request->user() ? app(BuildSidebar::class)->handle($request->user()) : null,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
