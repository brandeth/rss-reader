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

];
