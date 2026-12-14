import 'package:flutter/material.dart';

import '../../../core/widgets/placeholder_screen.dart';

/// Wireframe: 04 - Monitoring Anorganik.
class AnorganikScreen extends StatelessWidget {
  const AnorganikScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const PlaceholderScreen(
      title: 'Monitoring Anorganik',
      wireframe: '04 - Monitoring Anorganik',
      notes: [
        'Label lokasi: Tempat Penampungan / Bank Sampah KKN',
        'Chip pemilih bulan',
        '4 tile: berat hari ini, rata-rata/hari, total bulan, rata-rata/bulan',
        'Grafik batang berat harian',
        'Filter lokasi/kategori + ListView riwayat penimbangan',
      ],
    );
  }
}
