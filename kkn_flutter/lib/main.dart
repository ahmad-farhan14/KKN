import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'app.dart';
import 'providers/monitoring_provider.dart';
import 'services/api_service.dart';

void main() {
  runApp(
    MultiProvider(
      providers: [
        Provider<ApiService>(
          create: (_) => ApiService(),
          dispose: (_, service) => service.dispose(),
        ),
        ChangeNotifierProvider<MonitoringProvider>(
          create: (context) => MonitoringProvider(context.read<ApiService>())
            ..startRealTimeSync(),
        ),
      ],
      child: const KomposterPintarApp(),
    ),
  );
}
