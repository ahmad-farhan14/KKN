import 'package:flutter/material.dart';

/// Kerangka layar sementara. Ganti isi `body` dengan UI sebenarnya
/// mengikuti wireframe di Figma.
class PlaceholderScreen extends StatelessWidget {
  const PlaceholderScreen({
    super.key,
    required this.title,
    required this.wireframe,
    this.notes = const [],
    this.actions,
    this.extra,
  });

  final String title;

  /// Nama frame di Figma, mis. "02 - Monitoring Organik".
  final String wireframe;

  /// Daftar komponen yang harus dibangun di layar ini.
  final List<String> notes;
  final List<Widget>? actions;
  final Widget? extra;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(title: Text(title), actions: actions),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('Wireframe: $wireframe', style: t.labelLarge),
          const SizedBox(height: 12),
          for (final n in notes)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Text('• $n'),
            ),
          if (extra != null) ...[const SizedBox(height: 16), extra!],
        ],
      ),
    );
  }
}
