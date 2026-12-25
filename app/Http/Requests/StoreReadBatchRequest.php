<?php

namespace App\Http\Requests;

use App\Models\Subscription;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReadBatchRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(['all', 'category', 'uncategorized', 'feed'])],
            'id' => ['required_if:type,category,feed', 'nullable', 'integer'],
            'through' => ['required', 'integer', 'min:0'],
        ];
    }

    /**
     * Get the user's subscriptions that the request applies to.
     *
     * @return Builder<Subscription>
     */
    public function subscriptions(): Builder
    {
        $subscriptions = $this->user()->subscriptions()->getQuery();

        return match ($this->validated('type')) {
            'category' => $subscriptions->where('category_id', $this->integer('id')),
            'uncategorized' => $subscriptions->whereNull('category_id'),
            'feed' => $subscriptions->whereKey($this->integer('id')),
            default => $subscriptions,
        };
    }
}
