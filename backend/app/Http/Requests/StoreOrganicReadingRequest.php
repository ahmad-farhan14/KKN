<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreOrganicReadingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // sudah diperiksa oleh VerifyIotApiKey
    }

    // Aturan dasar sesuai SDD 7.2.
    // Bagian validasi (Rafli): tambahkan cek device_code terdaftar & aktif.
    public function rules(): array
    {
        return [
            'device_code' => ['required', 'string', 'max:32'],
            'weight_kg' => ['required', 'numeric', 'between:0,500'],
            'height_cm' => ['required', 'numeric', 'between:0,250'],
            'recorded_at' => ['nullable', 'date'],
            'extra_data' => ['nullable', 'array'],
        ];
    }
}
