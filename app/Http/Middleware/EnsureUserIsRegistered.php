<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Sends guests to the sign-up page, for pages about an email address or password they do not have.
 */
class EnsureUserIsRegistered
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        return $request->user()?->is_guest ? to_route('register') : $next($request);
    }
}
