<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateLayoutRequest;
use Illuminate\Http\RedirectResponse;

class LayoutController extends Controller
{
    /**
     * Save how the user likes to see lists of articles.
     */
    public function update(UpdateLayoutRequest $request): RedirectResponse
    {
        $request->user()->update($request->validated());

        return back();
    }
}
