<?php

namespace App\Http\Requests;

use App\Models\Category;
use App\Models\Feed;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSubscriptionRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'url' => ['required', 'string', 'max:'.Feed::MAX_URL_LENGTH],
            'category_id' => ['nullable', 'integer', Rule::exists(Category::class, 'id')->where('user_id', $this->user()->id)],
        ];
    }

    /**
     * Get the error messages for the defined validation rules.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'url.required' => __('Enter the address of a website or feed.'),
        ];
    }
}
