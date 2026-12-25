<?php

namespace App\Http\Controllers;

use App\Actions\Guests\StartGuestSession;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GuestSessionController extends Controller
{
    /**
     * Show a page that starts a guest session by itself, so that guest mode can be shared as a link.
     *
     * Opening the link does not create an account yet, because search engines and link previews open it too.
     */
    public function create(Request $request): Response|RedirectResponse
    {
        return $request->user() === null ? Inertia::render('guest') : to_route('dashboard');
    }

    public function store(Request $request, StartGuestSession $startGuestSession): RedirectResponse
    {
        if ($request->user() === null) {
            $startGuestSession->handle($request);
        }

        return to_route('dashboard');
    }
}
