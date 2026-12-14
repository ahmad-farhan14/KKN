import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/router/routes.dart';

/// Wireframe: 01 - Login (opsional).
class LoginScreen extends StatelessWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Icon(Icons.eco, size: 64),
              const SizedBox(height: 8),
              Text('Komposter Pintar',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.headlineSmall),
              const SizedBox(height: 32),
              const TextField(decoration: InputDecoration(labelText: 'Email')),
              const SizedBox(height: 12),
              const TextField(
                obscureText: true,
                decoration: InputDecoration(labelText: 'Kata sandi'),
              ),
              const SizedBox(height: 20),
              FilledButton(
                onPressed: () => context.go(R.organik), // TODO(auth)
                child: const Text('Masuk'),
              ),
              TextButton(
                onPressed: () => context.go(R.organik),
                child: const Text('Lanjut tanpa login'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
