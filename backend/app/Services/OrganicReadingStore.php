<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;

// Penyimpanan SEMENTARA di cache: hanya bacaan terakhir tiap perangkat.
// Bagian penyimpanan (Dimitri): ganti isi kedua fungsi ini dengan query database.
class OrganicReadingStore
{
    private const KEY = 'organic.latest';

    public function save(array $reading): array
    {
        $all = Cache::get(self::KEY, []);
        $all[$reading['device_code']] = $reading;
        Cache::forever(self::KEY, $all);

        return $reading;
    }

    public function latest(): array
    {
        return array_values(Cache::get(self::KEY, []));
    }
}
