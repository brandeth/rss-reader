<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\WriteOpml;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class FeedExportController extends Controller
{
    /**
     * Download the user's feeds and categories.
     */
    public function __invoke(Request $request, WriteOpml $writeOpml): Response
    {
        return response($writeOpml->handle($request->user()), headers: [
            'Content-Type' => 'text/x-opml; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="feeds-'.now()->toDateString().'.opml"',
        ]);
    }
}
