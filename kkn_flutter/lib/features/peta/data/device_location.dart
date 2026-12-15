import 'package:latlong2/latlong.dart';

/// Kategori sumber titik sesuai wireframe Peta Lokasi.
///
/// Sejalan dengan `source_type` di backend (`tempat_penampungan`,
/// `lingkungan_warga`), ditambah `bankSampah` untuk kategori "Bank Sampah"
/// yang muncul di wireframe mobile tapi belum ada di `backend/config/iot.php`.
enum DeviceCategory { penampungan, warga, bankSampah }

String categoryLabel(DeviceCategory c) {
  switch (c) {
    case DeviceCategory.penampungan:
      return 'Penampungan';
    case DeviceCategory.warga:
      return 'Warga';
    case DeviceCategory.bankSampah:
      return 'Bank Sampah';
  }
}

class DeviceLocation {
  const DeviceLocation({
    required this.deviceCode,
    required this.name,
    required this.shortLabel,
    required this.category,
    required this.position,
    required this.maxHeightCm,
    required this.maxWeightKg,
  });

  /// Kode perangkat kanonik backend (mis. `TMP-BILIK-02`, `WRG-TITIK-01`).
  /// Untuk Bank Sampah pakai placeholder `BANK-SAMPAH-01` sampai backend
  /// menentukan kodenya.
  final String deviceCode;

  /// Nama manusiawi untuk ditampilkan di bottom sheet (mis. "Bilik #2 · Blok A").
  final String name;

  /// Label pendek di pin peta (`#1`..`#12`, `W1`..`W3`, `BS`).
  final String shortLabel;

  final DeviceCategory category;

  final LatLng position;

  /// Kapasitas maksimum — disalin dari `backend/config/iot.php` agar simulator
  /// lokal menghasilkan angka realistis (sampai integrasi REST API siap).
  final double maxHeightCm;
  final double maxWeightKg;
}

/// Registri koordinat SEMENTARA.
///
/// Backend `GET /api/organic/latest` belum mengembalikan `latitude`/`longitude`
/// (lihat `backend/config/iot.php` dan `backend/app/Services/`). Koordinat
/// berikut adalah dummy di sekitar area peta demo (Bandung, Indonesia) agar
/// peta bisa dirender dan di-build jadi APK untuk diuji.
///
/// TODO(backend): minta tim backend (Ahmad Farhan / tim web) menambahkan
/// `latitude` & `longitude` ke respons `/api/organic/latest`, lalu hapus
/// registri ini dan ambil koordinat dari state hasil integrasi REST API.
class DeviceLocationRegistry {
  DeviceLocationRegistry._();

  /// Pusat default peta (tengah-tengah sebaran titik dummy).
  static const LatLng defaultCenter = LatLng(-6.8915, 107.6107);
  static const double defaultZoom = 17.0;

  static final List<DeviceLocation> all = [
    // 12 bilik komposter (Blok A: #1-#6, Blok B: #7-#12).
    for (var i = 1; i <= 12; i++)
      DeviceLocation(
        deviceCode: 'TMP-BILIK-${i.toString().padLeft(2, '0')}',
        name: 'Bilik #$i · Blok ${i <= 6 ? 'A' : 'B'}',
        shortLabel: '#$i',
        category: DeviceCategory.penampungan,
        position: LatLng(
          -6.8910 + (i - 1) * 0.00015,
          107.6102 + ((i - 1) % 3) * 0.00022,
        ),
        maxHeightCm: 80,
        maxWeightKg: 100,
      ),
    // 3 titik warga.
    for (var i = 1; i <= 3; i++)
      DeviceLocation(
        deviceCode: 'WRG-TITIK-${i.toString().padLeft(2, '0')}',
        name: 'Titik Warga RT 0$i',
        shortLabel: 'W$i',
        category: DeviceCategory.warga,
        position: LatLng(
          -6.8920 - i * 0.00030,
          107.6118 + i * 0.00025,
        ),
        maxHeightCm: 65,
        maxWeightKg: 45,
      ),
    // Bank Sampah KKN — sementara 1 titik (belum ada di backend).
    const DeviceLocation(
      deviceCode: 'BANK-SAMPAH-01',
      name: 'Bank Sampah KKN',
      shortLabel: 'BS',
      category: DeviceCategory.bankSampah,
      position: LatLng(-6.8930, 107.6115),
      maxHeightCm: 120,
      maxWeightKg: 300,
    ),
  ];
}
