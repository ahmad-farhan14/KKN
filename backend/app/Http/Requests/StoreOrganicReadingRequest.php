<?php

namespace App\Http\Requests;

use App\Services\OrganicDeviceRegistry;
use Carbon\Carbon;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class StoreOrganicReadingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // sudah diperiksa oleh VerifyIotApiKey
    }

    // Rapikan input sebelum divalidasi.
    protected function prepareForValidation(): void
    {
        $code = $this->input('device_code');

        if (is_string($code)) {
            $code = strtoupper(trim($code));
            $this->merge(['device_code' => $code]);
        }

        // SDD 7.2: kalau ultrasonik kirim distance_cm (jarak kosong), ubah jadi height_cm.
        if (! $this->has('height_cm') && is_numeric($this->input('distance_cm')) && is_string($code)) {
            $device = $this->device();

            if ($device) {
                $this->merge(['height_cm' => $device['max_height_cm'] - (float) $this->input('distance_cm')]);
            }
        }
    }

    public function rules(): array
    {
        $device = $this->device();
        $cfg = config('iot.validation');
        $tolerance = 1 + $cfg['tolerance'];

        $maxWeight = $device
            ? min(round($device['max_weight_kg'] * $tolerance, 2), $cfg['hard_max_weight_kg'])
            : $cfg['hard_max_weight_kg'];
        $maxHeight = $device
            ? min(round($device['max_height_cm'] * $tolerance, 2), $cfg['hard_max_height_cm'])
            : $cfg['hard_max_height_cm'];

        return [
            'device_code' => [
                'bail', 'required', 'string', 'max:32',
                'regex:/^(TMP-BILIK|WRG-TITIK)-\d{2}$/',
                function (string $attribute, mixed $value, Closure $fail) use ($device) {
                    if ($device === null) {
                        $fail("Perangkat {$value} belum terdaftar.");
                    } elseif (! $device['is_active']) {
                        $fail("Perangkat {$value} sedang nonaktif.");
                    }
                },
            ],
            'weight_kg' => ['required', 'numeric', "between:0,{$maxWeight}"],
            'height_cm' => ['required', 'numeric', "between:0,{$maxHeight}"],
            'recorded_at' => [
                'bail', 'nullable', 'string',
                'regex:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/',
                'date',
                function (string $attribute, mixed $value, Closure $fail) use ($cfg) {
                    $time = Carbon::parse($value);

                    if ($time->isAfter(now()->addMinutes($cfg['max_future_minutes']))) {
                        $fail('Waktu pencatatan tidak boleh di masa depan.');
                    } elseif ($time->isBefore(now()->subDays($cfg['max_age_days']))) {
                        $fail("Waktu pencatatan terlalu lama (maksimal {$cfg['max_age_days']} hari ke belakang).");
                    }
                },
            ],
            'extra_data' => ['nullable', 'array:temp_c,moisture_pct,gas_ppm'],
            'extra_data.temp_c' => ['nullable', 'numeric', 'between:-10,100'],
            'extra_data.moisture_pct' => ['nullable', 'numeric', 'between:0,100'],
            'extra_data.gas_ppm' => ['nullable', 'numeric', 'between:0,10000'],
        ];
    }

    public function messages(): array
    {
        return [
            'required' => ':attribute wajib diisi.',
            'numeric' => ':attribute harus berupa angka.',
            'between.numeric' => ':attribute harus antara :min dan :max.',
            'string' => ':attribute harus berupa teks.',
            'device_code.regex' => 'Format kode perangkat salah (contoh: TMP-BILIK-02 atau WRG-TITIK-01).',
            'recorded_at.regex' => 'Format waktu harus ISO 8601, contoh: 2026-12-02T14:00:00Z.',
            'recorded_at.date' => 'Waktu pencatatan bukan tanggal yang valid.',
            'extra_data.array' => 'extra_data harus objek JSON dengan kunci temp_c, moisture_pct, gas_ppm saja.',
        ];
    }

    public function attributes(): array
    {
        return [
            'device_code' => 'Kode perangkat',
            'weight_kg' => 'Berat (kg)',
            'height_cm' => 'Tinggi (cm)',
            'recorded_at' => 'Waktu pencatatan',
            'extra_data.temp_c' => 'Suhu (temp_c)',
            'extra_data.moisture_pct' => 'Kelembapan (moisture_pct)',
            'extra_data.gas_ppm' => 'Gas (gas_ppm)',
        ];
    }

    private function device(): ?array
    {
        $code = $this->input('device_code');

        return is_string($code) ? app(OrganicDeviceRegistry::class)->find($code) : null;
    }
}
