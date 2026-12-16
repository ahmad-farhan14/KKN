import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:komposter_pintar/features/anorganik/data/anorganik_data.dart';
import 'package:komposter_pintar/features/anorganik/presentation/anorganik_screen.dart';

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
    testWidgets('renders title, summary metrics, and history list', (tester) async {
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
  });
}
