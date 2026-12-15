import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:komposter_pintar/services/api_service.dart';

void main() {
  test('memetakan response GET organic/latest dari envelope devices', () async {
    final service = ApiService(
      baseUrl: 'https://backend.example/api/',
      client: MockClient((request) async {
        expect(request.method, 'GET');
        expect(
          request.url,
          Uri.parse('https://backend.example/api/organic/latest'),
        );
        return http.Response(
          jsonEncode({
            'devices': [
              {
                'device_code': 'TMP-BILIK-02',
                'weight_kg': 42.5,
                'height_cm': 58.0,
                'capacity_percent': 72.5,
                'recorded_at': '2026-12-15T10:00:00Z',
                'extra_data': {'temp_c': 24.5, 'moisture_pct': 60.0},
              },
            ],
          }),
          200,
        );
      }),
    );
    addTearDown(service.dispose);

    final devices = await service.getOrganicMonitoring();

    expect(devices, hasLength(1));
    expect(devices.single.deviceCode, 'TMP-BILIK-02');
    expect(devices.single.weightKg, 42.5);
    expect(devices.single.heightCm, 58.0);
    expect(devices.single.capacityPercent, 72.5);
    expect(devices.single.recordedAt, DateTime.utc(2026, 12, 15, 10));
    expect(devices.single.extraData, {'temp_c': 24.5, 'moisture_pct': 60.0});
  });
}
