import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:komposter_pintar/providers/monitoring_provider.dart';
import 'package:komposter_pintar/services/api_service.dart';

void main() {
  test('loads organic devices and refreshes them from the API', () async {
    var requestCount = 0;
    final service = ApiService(
      client: MockClient((_) async {
        requestCount++;
        return http.Response(
          jsonEncode({
            'devices': [
              {
                'device_code': 'TMP-BILIK-02',
                'weight_kg': requestCount == 1 ? 42.5 : 45.0,
                'height_cm': 58.0,
                'capacity_percent': 72.5,
                'recorded_at': '2026-12-15T10:00:00Z',
                'extra_data': null,
              },
            ],
          }),
          200,
        );
      }),
    );
    final provider = MonitoringProvider(service);
    addTearDown(provider.dispose);
    addTearDown(service.dispose);

    final initialFetch = provider.fetchAllData();
    expect(provider.isLoading, isTrue);
    await initialFetch;
    expect(provider.organicDevices.single.weightKg, 42.5);
    expect(provider.errorMessage, isNull);

    await provider.fetchAllData();
    expect(provider.organicDevices.single.weightKg, 45);
    expect(requestCount, 2);
  });

  test('exposes API failures and clears loading state', () async {
    final service = ApiService(
      client: MockClient(
        (_) async => http.Response('unavailable', 503),
      ),
    );
    final provider = MonitoringProvider(service);
    addTearDown(provider.dispose);
    addTearDown(service.dispose);

    await provider.fetchAllData();

    expect(provider.organicDevices, isEmpty);
    expect(provider.isLoading, isFalse);
    expect(provider.errorMessage, contains('503'));
  });
}
