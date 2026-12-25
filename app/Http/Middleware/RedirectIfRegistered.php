<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\Middleware\RedirectIfAuthenticated;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Keeps signed-in users away from the login and sign-up pages, but lets guest accounts in.
 */
class RedirectIfRegistered extends RedirectIfAuthenticated
{
    public function handle(Request $request, Closure $next, string ...$guards): Response
    {
        return $request->user()?->is_guest
            ? $next($request)
            : parent::handle($request, $next, ...$guards);
    }
}
