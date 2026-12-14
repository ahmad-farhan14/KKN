import 'package:flutter/material.dart';

import '../../../core/widgets/placeholder_screen.dart';

/// Wireframe: 03 - Detail Titik Organik.
class OrganikDetailScreen extends StatelessWidget {
  const OrganikDetailScreen({super.key, required this.deviceCode});

  final String deviceCode;

  @override
  Widget build(BuildContext context) {
    return PlaceholderScreen(
      title: deviceCode,
      wireframe: '03 - Detail Titik Organik',
      notes: const [
        'Kartu status utama: gauge besar, berat, ketinggian, status, sumber',
        'Chip rentang waktu: 24 jam / 7 hari / 30 hari',
        'Grafik garis kapasitas + grafik batang berat',
        'Mini peta lokasi titik',
        'Link "Lihat log lengkap"',
      ],
    );
  }
}
