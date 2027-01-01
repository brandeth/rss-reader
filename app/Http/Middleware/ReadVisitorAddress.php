<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Hosts put the address of the visitor in a header of their own, while Laravel reads X-Forwarded-For.
 */
class ReadVisitorAddress
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $header = config('trustedproxy.visitor_header');

        if (config('trustedproxy.proxies') !== null && $request->headers->has($header)) {
            $request->headers->set('X-Forwarded-For', $request->headers->get($header));
        }

        return $next($request);
    }
}
