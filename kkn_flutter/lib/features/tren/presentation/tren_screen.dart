import 'package:flutter/material.dart';

/// Wireframe: 06 - Tren & Grafik.
/// Sub-tab memakai TabBar lokal (bukan route terpisah).
class TrenScreen extends StatelessWidget {
  const TrenScreen({super.key});

  static const _tabs = ['Organik', 'Anorganik', 'RT/RW'];

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: _tabs.length,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Tren'),
          bottom: TabBar(tabs: [for (final t in _tabs) Tab(text: t)]),
        ),
        body: const TabBarView(
          children: [
            _TrenPanel('Organik', [
              'Chip sumber + dropdown pilih titik',
              'Grafik garis tren kapasitas',
              'Grafik batang berat',
              'Tile ringkasan + kartu temuan',
            ]),
            _TrenPanel('Anorganik', [
              'Chip bulan',
              'Grafik berat harian',
            ]),
            _TrenPanel('RT/RW', [
              'Filter bulan / RW / jenis pengukuran',
              'Tile ringkasan, grafik timeline, peringkat RW',
              'Tabel per RW',
            ]),
          ],
        ),
      ),
    );
  }
}

class _TrenPanel extends StatelessWidget {
  const _TrenPanel(this.name, this.notes);

  final String name;
  final List<String> notes;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Wireframe: 06 - Tren & Grafik ($name)'),
        const SizedBox(height: 12),
        for (final n in notes) Text('• $n'),
      ],
    );
  }
}
