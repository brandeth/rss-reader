<?php

namespace App\Http\Requests;

use App\Actions\Feeds\FeedCatalogue;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PreviewFeedRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(FeedCatalogue $catalogue): array
    {
        return [
            'url' => ['required', 'string', Rule::in($catalogue->urls())],
        ];
    }

    /**
     * Get the messages for rules that need more explanation.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'url.in' => __('This feed is no longer suggested. Reload the page and try again.'),
        ];
    }
}
