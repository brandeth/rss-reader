<?php

namespace App\Http\Controllers;

use App\Http\Requests\CategoryRequest;
use App\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class CategoryController extends Controller
{
    /**
     * Create a category at the end of the list.
     */
    public function store(CategoryRequest $request): RedirectResponse
    {
        $categories = $request->user()->categories();

        $category = $categories->create([
            'name' => $request->validated('name'),
            'position' => (int) $categories->max('position') + 1,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Category “:name” created.', ['name' => $category->name])]);

        return back();
    }

    /**
     * Rename a category.
     */
    public function update(CategoryRequest $request, Category $category): RedirectResponse
    {
        Gate::authorize('update', $category);

        $category->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Category renamed to “:name”.', ['name' => $category->name])]);

        return back();
    }

    /**
     * Delete a category. Its feeds are kept without a category.
     */
    public function destroy(Category $category): RedirectResponse
    {
        Gate::authorize('delete', $category);

        $category->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Category “:name” deleted.', ['name' => $category->name])]);

        return to_route('subscriptions.index');
    }
}
