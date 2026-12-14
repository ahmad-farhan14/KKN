import 'package:go_router/go_router.dart';

import '../../features/akun/presentation/akun_screen.dart';
import '../../features/anorganik/presentation/anorganik_screen.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/organik/presentation/organik_detail_screen.dart';
import '../../features/organik/presentation/organik_screen.dart';
import '../../features/peta/presentation/peta_screen.dart';
import '../../features/tren/presentation/tren_screen.dart';
import '../../shell/main_shell.dart';
import 'routes.dart';

/// Router utama.
///
/// - `/login` berada di luar shell (tanpa bottom navigation).
/// - 5 tab berada di dalam [StatefulShellRoute.indexedStack] sehingga state
///   tiap tab (scroll, filter, sub-tab) tetap tersimpan saat pindah tab.
///
/// TODO(auth): login bersifat opsional. Jika nanti wajib, tambahkan
/// `redirect:` yang membaca status autentikasi.
final GoRouter appRouter = GoRouter(
  initialLocation: R.organik,
  routes: [
    GoRoute(
      path: R.login,
      name: 'login',
      builder: (context, state) => const LoginScreen(),
    ),
    StatefulShellRoute.indexedStack(
      builder: (context, state, shell) => MainShell(shell: shell),
      branches: [
        // Tab 1 - Organik (+ detail titik)
        StatefulShellBranch(routes: [
          GoRoute(
            path: R.organik,
            name: 'organik',
            builder: (context, state) => const OrganikScreen(),
            routes: [
              GoRoute(
                path: ':deviceCode',
                name: 'organik-detail',
                builder: (context, state) => OrganikDetailScreen(
                  deviceCode: state.pathParameters['deviceCode']!,
                ),
              ),
            ],
          ),
        ]),
        // Tab 2 - Anorganik
        StatefulShellBranch(routes: [
          GoRoute(
            path: R.anorganik,
            name: 'anorganik',
            builder: (context, state) => const AnorganikScreen(),
          ),
        ]),
        // Tab 3 - Peta
        StatefulShellBranch(routes: [
          GoRoute(
            path: R.peta,
            name: 'peta',
            builder: (context, state) => const PetaScreen(),
          ),
        ]),
        // Tab 4 - Tren (Organik / Anorganik / RT-RW pakai TabBar lokal)
        StatefulShellBranch(routes: [
          GoRoute(
            path: R.tren,
            name: 'tren',
            builder: (context, state) => const TrenScreen(),
          ),
        ]),
        // Tab 5 - Akun
        StatefulShellBranch(routes: [
          GoRoute(
            path: R.akun,
            name: 'akun',
            builder: (context, state) => const AkunScreen(),
          ),
        ]),
      ],
    ),
  ],
);
