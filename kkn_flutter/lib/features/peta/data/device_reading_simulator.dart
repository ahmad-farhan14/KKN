import 'dart:async';
import 'dart:math';

import 'package:flutter/foundation.dart';

import 'device_location.dart';
import 'device_reading.dart';

/// Simulator pembacaan perangkat SEMENTARA, meniru pola web
/// (`src/services/iotSimulator.ts` + `telemetryContext.tsx`): setiap beberapa
/// detik berat/tinggi tiap perangkat bergeser sedikit secara pseudo-random.
///
/// TODO(farhan): ganti dengan pembaca state hasil integrasi REST API
/// (`GET /api/organic/latest`) — hanya file ini dan tipe [DeviceReading] yang
/// perlu diganti; UI PetaScreen sudah memakai `ValueListenable<Map>` jadi
/// cukup tukar sumber data.
class DeviceReadingSimulator extends ValueNotifier<Map<String, DeviceReading>> {
  DeviceReadingSimulator({
    required List<DeviceLocation> devices,
    Duration tick = const Duration(seconds: 3),
    int? seed,
  })  : _rng = Random(seed),
        _devices = devices,
        super(const {}) {
    value = {for (final d in devices) d.deviceCode: _seedReading(d)};
    _timer = Timer.periodic(tick, (_) => _step());
  }

  final Random _rng;
  final List<DeviceLocation> _devices;
  late final Timer _timer;

  DeviceReading _seedReading(DeviceLocation d) {
    // Mulai dari ~30-70% kapasitas supaya setiap titik terasa "hidup".
    final pct = 30 + _rng.nextDouble() * 40;
    final height = d.maxHeightCm * pct / 100;
    final weight = d.maxWeightKg * (pct / 100) * (0.8 + _rng.nextDouble() * 0.3);
    return DeviceReading(
      deviceCode: d.deviceCode,
      weightKg: _round(weight.clamp(0, d.maxWeightKg)),
      heightCm: _round(height.clamp(0, d.maxHeightCm)),
      capacityPercent: _round(pct),
      recordedAt: DateTime.now(),
    );
  }

  void _step() {
    final next = <String, DeviceReading>{};
    for (final d in _devices) {
      final prev = value[d.deviceCode]!;
      // Drift kecil: ±1.5 cm, ±1.0 kg per tick.
      final newHeight = (prev.heightCm + (_rng.nextDouble() - 0.4) * 1.5)
          .clamp(0.0, d.maxHeightCm);
      final newWeight = (prev.weightKg + (_rng.nextDouble() - 0.4) * 1.0)
          .clamp(0.0, d.maxWeightKg);
      final pct = (newHeight / d.maxHeightCm * 100).clamp(0.0, 100.0);
      next[d.deviceCode] = DeviceReading(
        deviceCode: d.deviceCode,
        weightKg: _round(newWeight),
        heightCm: _round(newHeight),
        capacityPercent: _round(pct),
        recordedAt: DateTime.now(),
      );
    }
    value = next;
  }

  static double _round(double v) => (v * 10).round() / 10;

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }
}
