<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UploadOpmlRequest extends FormRequest
{
    private const MAX_KILOBYTES = 1024;

    /**
     * Get the validation rules that apply to the request.
     *
     * The extension says nothing about the contents, so those are checked when the file is read.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'max:'.self::MAX_KILOBYTES],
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
            'file.required' => __('Choose the file with your feeds.'),
            'file.max' => __('This file is larger than 1 MB, which is too large for a list of feeds.'),
            'file.uploaded' => __('The file could not be uploaded. It can be up to 1 MB.'),
        ];
    }
}
