<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Trusted Proxies
    |--------------------------------------------------------------------------
    |
    | The addresses of the proxies in front of the application, separated by
    | commas. Their headers tell the application who the visitor is and that
    | the visitor uses HTTPS. Use "*" when the host runs a proxy with an
    | unknown address and the application can only be reached through it.
    |
    */

    'proxies' => env('TRUSTED_PROXIES'),

    /*
    |--------------------------------------------------------------------------
    | Visitor Address Header
    |--------------------------------------------------------------------------
    |
    | The header in which the host puts the address of the visitor. It must be
    | one that the host always replaces. Otherwise visitors can send their own
    | and get around limits, such as the one for login attempts. Railway uses
    | X-Real-IP, and Render uses CF-Connecting-IP.
    |
    */

    'visitor_header' => env('VISITOR_ADDRESS_HEADER', 'X-Real-IP'),

];
