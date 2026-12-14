import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/router/routes.dart';
import '../../../core/widgets/placeholder_screen.dart';

/// Wireframe: 02 - Monitoring Organik (Beranda).
class OrganikScreen extends StatelessWidget {
  const OrganikScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return PlaceholderScreen(
      title: 'Monitoring Organik',
      wireframe: '02 - Monitoring Organik (Beranda)',
      notes: const [
        'Kartu ringkasan: total berat, rata-rata kapasitas, update terakhir',
        'Chip filter sumber: Semua / Penampungan / Warga',
        'Chip filter status: Semua / Tersedia / Hampir Penuh / Penuh / Kosong',
        'Search bar (bilik, blok, RT)',
        'ListView kartu monitoring (gauge kapasitas, berat, ketinggian, waktu)',
      ],
      extra: Card(
        child: ListTile(
          title: const Text('Bilik #2 · Blok A (contoh kartu)'),
          subtitle: const Text('Tap untuk membuka detail'),
          trailing: const Icon(Icons.chevron_right),
          onTap: () => context.go(R.organikDetail('TMP-BILIK-02')),
        ),
      ),
    );
  }
}
