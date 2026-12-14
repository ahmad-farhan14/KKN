<?php

namespace App\Services;

// Daftar perangkat SEMENTARA dari config/iot.php (dummy, belum ada database).
// Bagian database: ganti isi find() dengan query ke tabel organic_devices.
class OrganicDeviceRegistry
{
    public function find(string $code): ?array
    {
        $device = (config('iot.organic_devices') ?? [])[$code] ?? null;

        return $device ? ['device_code' => $code, ...$device] : null;
    }
}
