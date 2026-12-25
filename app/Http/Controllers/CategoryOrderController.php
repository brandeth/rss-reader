<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateCategoryOrderRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;

class CategoryOrderController extends Controller
{
    /**
     * Save the order of the user's categories.
     */
    public function update(UpdateCategoryOrderRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request): void {
            foreach ($request->validated('categories') as $position => $id) {
                $request->user()->categories()->whereKey($id)->update(['position' => $position]);
            }
        });

        return back();
    }
}
