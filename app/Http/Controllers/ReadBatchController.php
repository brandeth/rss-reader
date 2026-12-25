<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\MarkItemsAsRead;
use App\Http\Requests\StoreReadBatchRequest;
use App\Models\ItemRead;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ReadBatchController extends Controller
{
    /**
     * Mark all items in a view as read.
     */
    public function store(StoreReadBatchRequest $request, MarkItemsAsRead $markItemsAsRead): RedirectResponse
    {
        $batchId = (string) Str::uuid();

        $count = $markItemsAsRead->handle(
            $request->user(),
            $request->subscriptions(),
            $request->integer('through'),
            $batchId,
        );

        Inertia::flash('toast', $count === 0
            ? ['type' => 'info', 'message' => __('There was nothing left to mark as read.')]
            : [
                'type' => 'success',
                'message' => trans_choice('{1} 1 article marked as read.|[2,*] :count articles marked as read.', $count),
                'undoUrl' => route('read-batches.destroy', $batchId, absolute: false),
            ]);

        return back();
    }

    /**
     * Undo marking items as read.
     */
    public function destroy(Request $request, string $batch): RedirectResponse
    {
        $count = ItemRead::query()->where('user_id', $request->user()->id)->where('batch_id', $batch)->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => trans_choice('{1} 1 article marked as unread.|[0,*] :count articles marked as unread.', $count),
        ]);

        return back();
    }
}
