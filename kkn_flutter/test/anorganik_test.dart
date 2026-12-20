import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:komposter_pintar/features/anorganik/data/anorganik_data.dart';
import 'package:komposter_pintar/features/anorganik/presentation/anorganik_screen.dart';
import 'package:komposter_pintar/providers/monitoring_provider.dart';
import 'package:komposter_pintar/services/api_service.dart';
import 'package:provider/provider.dart';

void main() {
  group('InorganicMonthData filtering logic tests', () {
    final monthData = InorganicRepository.months.last; // Des 2026

    test('filterRecords by location returns matching records', () {
      final bankSampahRecords = monthData.filterRecords(
        selectedLocation: 'Bank Sampah KKN',
        selectedCategory: 'Semua Kategori',
      );

      expect(bankSampahRecords, isNotEmpty);
      expect(
        bankSampahRecords.every((r) => r.location == 'Bank Sampah KKN'),
        isTrue,
      );
    });

    test('filterRecords by category returns matching records', () {
      final plastikRecords = monthData.filterRecords(
        selectedLocation: 'Semua Lokasi',
        selectedCategory: 'Plastik',
      );

      expect(plastikRecords, isNotEmpty);
      expect(
        plastikRecords.every((r) => r.category == 'Plastik'),
        isTrue,
      );
    });

    test('filterRecords combined location and category', () {
      final combinedRecords = monthData.filterRecords(
        selectedLocation: 'Tempat Penampungan',
        selectedCategory: 'Kertas',
      );

      expect(
        combinedRecords.every(
          (r) => r.location == 'Tempat Penampungan' && r.category == 'Kertas',
        ),
        isTrue,
      );
    });

    test('filterRecords search query matches officer name or notes', () {
      final searchResults = monthData.filterRecords(
        selectedLocation: 'Semua Lokasi',
        selectedCategory: 'Semua Kategori',
        searchQuery: 'Petugas A',
      );

      expect(searchResults, isNotEmpty);
      expect(
        searchResults.every((r) => r.officer.contains('Petugas A')),
        isTrue,
      );
    });
  });

  group('AnorganikScreen widget tests', () {
    testWidgets('renders title, summary metrics, and history list',
        (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: AnorganikScreen(),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Monitoring Anorganik'), findsOneWidget);
      expect(find.text('BERAT HARI INI'), findsOneWidget);
      expect(find.text('TOTAL BULAN INI'), findsOneWidget);

      await tester.drag(find.byType(ListView), const Offset(0, -400));
      await tester.pumpAndSettle();

      expect(find.text('Riwayat Penimbangan'), findsOneWidget);
    });

    testWidgets('filtering by category chip updates list', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: AnorganikScreen(),
        ),
      );
      await tester.pumpAndSettle();

      await tester.drag(find.byType(ListView), const Offset(0, -500));
      await tester.pumpAndSettle();

      final logamChip = find.widgetWithText(FilterChip, 'Logam');
      expect(logamChip, findsOneWidget);

      await tester.tap(logamChip);
      await tester.pumpAndSettle();

      expect(find.text('Logam'), findsWidgets);
    });

    testWidgets('search field filters list', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: AnorganikScreen(),
        ),
      );
      await tester.pumpAndSettle();

      await tester.drag(find.byType(ListView), const Offset(0, -400));
      await tester.pumpAndSettle();

      final searchField = find.byType(TextField);
      expect(searchField, findsOneWidget);

      await tester.enterText(searchField, 'Petugas B');
      await tester.pumpAndSettle();

      expect(find.textContaining('Petugas B'), findsWidgets);
    });

    testWidgets('loads inorganic history from the API', (tester) async {
      late Uri requestedUri;
      final service = ApiService(
        client: MockClient((request) async {
          requestedUri = request.url;
          return http.Response(
            '[{"id":"api-1","created_at":"2026-12-14T08:30:00Z",'
            '"location":"Bank Sampah KKN","category":"Plastik",'
            '"officer":"Petugas API","weight_kg":21.5,"height_cm":68}]',
            200,
          );
        }),
      );
      final provider = MonitoringProvider(service);
      addTearDown(provider.dispose);
      addTearDown(service.dispose);

      await tester.pumpWidget(
        ChangeNotifierProvider.value(
          value: provider,
          child: const MaterialApp(home: AnorganikScreen()),
        ),
      );
      await tester.pumpAndSettle();

      expect(requestedUri.path, endsWith('/inorganic'));
      expect(requestedUri.queryParameters['start_date'], '2026-12-01');
      expect(requestedUri.queryParameters['end_date'], '2026-12-31');

      await tester.drag(find.byType(ListView), const Offset(0, -1200));
      await tester.pumpAndSettle();
      expect(find.text('Petugas API'), findsOneWidget);
      expect(find.text('21,5 kg'), findsOneWidget);
    });

    testWidgets('shows a loading indicator while the API request is pending', (
      tester,
    ) async {
      final response = Completer<http.Response>();
      final service = ApiService(
        client: MockClient((_) => response.future),
      );
      final provider = MonitoringProvider(service);
      addTearDown(provider.dispose);
      addTearDown(service.dispose);

      await tester.pumpWidget(
        ChangeNotifierProvider.value(
          value: provider,
          child: const MaterialApp(home: AnorganikScreen()),
        ),
      );
      await tester.pump();

      expect(find.byType(LinearProgressIndicator), findsOneWidget);

      response.complete(http.Response('[]', 200));
      await tester.pumpAndSettle();
      expect(find.byType(LinearProgressIndicator), findsNothing);
    });

    testWidgets('shows an API error while keeping fallback history', (
      tester,
    ) async {
      final service = ApiService(
        client: MockClient(
          (_) async => http.Response('unavailable', 503),
        ),
      );
      final provider = MonitoringProvider(service);
      addTearDown(provider.dispose);
      addTearDown(service.dispose);

      await tester.pumpWidget(
        ChangeNotifierProvider.value(
          value: provider,
          child: const MaterialApp(home: AnorganikScreen()),
        ),
      );
      await tester.pumpAndSettle();

      expect(
        find.textContaining('Gagal memuat data anorganik: Server error (503)'),
        findsOneWidget,
      );
      expect(find.text('Monitoring Anorganik'), findsOneWidget);
    });
  });
}
