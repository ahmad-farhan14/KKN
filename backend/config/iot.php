<?php

// Registri perangkat SEMENTARA (dummy) — meniru tabel `organic_devices` di SDD 6.1.
// Nanti kalau database sudah ada, cukup ubah OrganicDeviceRegistry agar baca dari DB.
$devices = [];

for ($n = 1; $n <= 12; $n++) {
    $devices[sprintf('TMP-BILIK-%02d', $n)] = [
        'name' => "Bilik Komposter #{$n}",
        'source_type' => 'tempat_penampungan',
        'max_height_cm' => 80,
        'max_weight_kg' => 100,
        'is_active' => true,
    ];
}

for ($n = 1; $n <= 3; $n++) {
    $devices[sprintf('WRG-TITIK-%02d', $n)] = [
        'name' => sprintf('Titik Warga RT %02d', $n),
        'source_type' => 'lingkungan_warga',
        'max_height_cm' => 65,
        'max_weight_kg' => 45,
        'is_active' => true,
    ];
}

return [
    'organic_api_key' => env('IOT_ORGANIC_API_KEY'),

    'organic_devices' => $devices,

    // Batas kewajaran data sensor.
    'validation' => [
        'tolerance' => 0.10,        // sensor boleh melebihi kapasitas bilik maksimal 10%
        'hard_max_weight_kg' => 500, // batas mutlak (SDD 7.2)
        'hard_max_height_cm' => 250, // batas mutlak (SDD 7.2)
        'max_future_minutes' => 5,   // toleransi jam ESP32 lebih cepat dari server
        'max_age_days' => 7,         // data lebih tua dari ini ditolak
    ],
];
