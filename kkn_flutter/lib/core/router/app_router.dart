
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../features/akun/presentation/akun_screen.dart';
import '../../features/anorganik/presentation/anorganik_screen.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/organik/presentation/organik_detail_screen.dart'
    as organik_detail;
import '../../features/organik/presentation/organik_screen.dart'
    as organik;
import '../../features/peta/presentation/peta_screen.dart';
import '../../features/tren/presentation/tren_screen.dart';
import '../../shell/main_shell.dart';
import 'routes.dart';

final GoRouter appRouter = GoRouter(
  initialLocation: R.organik,
  routes: [
    // LOGIN
    GoRoute(
      path: R.login,
      name: 'login',
      builder: (context, state) => const LoginScreen(),
    ),

    // MAIN SHELL
    StatefulShellRoute.indexedStack(
      builder: (context, state, shell) {
        return MainShell(shell: shell);
      },
      branches: [
        // TAB 1 - ORGANIK
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: R.organik,
              name: 'organik',
              builder: (context, state) {
                return const organik.OrganikScreen();
              },
              routes: [
                GoRoute(
                  path: ':deviceCode',
                  name: 'organik-detail',
                  builder: (context, state) {
                    return organik_detail.OrganikDetailScreen(
                      deviceCode: state.pathParameters['deviceCode']!,
                    );
                  },
                ),
              ],
            ),
          ],
        ),

        // TAB 2 - ANORGANIK
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: R.anorganik,
              name: 'anorganik',
              builder: (context, state) => const AnorganikScreen(),
            ),
          ],
        ),

        // TAB 3 - PETA
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: R.peta,
              name: 'peta',
              builder: (context, state) => const PetaScreen(),
            ),
          ],
        ),

        // TAB 4 - TREN
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: R.tren,
              name: 'tren',
              builder: (context, state) => const TrenScreen(),
            ),
          ],
        ),

        // TAB 5 - AKUN
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: R.akun,
              name: 'akun',
              builder: (context, state) => const AkunScreen(),
            ),
          ],
        ),
      ],
    ),
  ],
);
