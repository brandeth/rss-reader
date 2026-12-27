<?php

namespace App\Http\Requests;

use App\Models\Category;
use App\Models\Feed;
use App\Models\Subscription;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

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
     * Get the checks that follow the rules.
     *
     * @return list<callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isEmpty() && Subscription::roomFor($this->user()) === 0) {
                    $validator->errors()->add('url', __('You can follow up to :count feeds. Unfollow one to add another.', ['count' => Subscription::MAX_PER_USER]));
                }
            },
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
