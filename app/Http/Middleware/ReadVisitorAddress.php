<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Railway puts the address of the visitor in X-Real-IP, while Laravel reads X-Forwarded-For.
 */
class ReadVisitorAddress
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (config('trustedproxy.proxies') !== null && $request->headers->has('X-Real-IP')) {
            $request->headers->set('X-Forwarded-For', $request->headers->get('X-Real-IP'));
        }

        return $next($request);
    }
}
