/// Snapshot pembacaan satu perangkat. Struktur meniru respons
/// `GET /api/organic/latest` di `backend/routes/api.php` agar nanti bisa
/// diganti langsung dengan data dari integrasi REST API tanpa mengubah UI.
class DeviceReading {
  const DeviceReading({
    required this.deviceCode,
    required this.weightKg,
    required this.heightCm,
    required this.capacityPercent,
    required this.recordedAt,
  });

  final String deviceCode;
  final double weightKg;
  final double heightCm;
  final double capacityPercent;
  final DateTime recordedAt;
}

/// Status kapasitas, mengikuti ambang di web (DashboardPage.tsx):
/// >=90% penuh, >=65% hampir penuh, 0% kosong, selain itu tersedia.
enum CapacityStatus { kosong, tersedia, hampirPenuh, penuh }

CapacityStatus statusFromPercent(double pct) {
  if (pct >= 90) return CapacityStatus.penuh;
  if (pct >= 65) return CapacityStatus.hampirPenuh;
  if (pct <= 0.5) return CapacityStatus.kosong;
  return CapacityStatus.tersedia;
}

String statusLabel(CapacityStatus s) {
  switch (s) {
    case CapacityStatus.penuh:
      return 'Penuh';
    case CapacityStatus.hampirPenuh:
      return 'Hampir Penuh';
    case CapacityStatus.tersedia:
      return 'Tersedia';
    case CapacityStatus.kosong:
      return 'Kosong';
  }
}
