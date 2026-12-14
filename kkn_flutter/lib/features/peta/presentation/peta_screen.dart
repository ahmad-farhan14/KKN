import 'package:flutter/material.dart';

import '../../../core/widgets/placeholder_screen.dart';

/// Wireframe: 05 - Peta Lokasi.
///
/// TODO(peta): pilih paket peta (google_maps_flutter / flutter_map) pada task
/// integrasi peta. Koordinat perangkat belum tersedia di backend web.
class PetaScreen extends StatelessWidget {
  const PetaScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const PlaceholderScreen(
      title: 'Peta Lokasi',
      wireframe: '05 - Peta Lokasi',
      notes: [
        'MapView penuh layar + tombol zoom / my-location',
        'Chip filter: Semua / Penampungan / Warga / Bank Sampah',
        'Pin tiap titik (#1..#12, W1..W3, BS)',
        'Bottom sheet info titik -> tombol "Lihat Detail" '
            '(context.push(R.organikDetail(code)))',
      ],
    );
  }
}
