import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/router/routes.dart';
import '../../../core/widgets/placeholder_screen.dart';

/// Wireframe: 07 - Akun / Pengaturan.
class AkunScreen extends StatelessWidget {
  const AkunScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return PlaceholderScreen(
      title: 'Akun',
      wireframe: '07 - Akun / Pengaturan',
      notes: const [
        'Avatar + nama + email + peran',
        'Menu: mode tampilan, interval auto-refresh, notifikasi, tentang',
      ],
      extra: OutlinedButton(
        onPressed: () => context.go(R.login), // TODO(auth): hapus sesi
        child: const Text('Keluar'),
      ),
    );
  }
}
