import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../../core/router/routes.dart';
import '../../../core/widgets/monitoring_feedback.dart';
import '../../../core/widgets/organic_monitoring_card.dart';
import '../../../providers/monitoring_provider.dart';

/// Wireframe: 06 - Tren & Grafik.
/// Sub-tab memakai TabBar lokal (bukan route terpisah).
class TrenScreen extends StatelessWidget {
  const TrenScreen({super.key});

  static const _tabs = ['Organik', 'Anorganik', 'RT/RW'];

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<MonitoringProvider>();
    return DefaultTabController(
      length: _tabs.length,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Tren'),
          bottom: TabBar(tabs: [for (final t in _tabs) Tab(text: t)]),
          actions: [
            IconButton(
              tooltip: 'Perbarui data',
              icon: const Icon(Icons.refresh),
              onPressed:
                  provider.isLoading ? null : () => provider.fetchAllData(),
            ),
          ],
        ),
        body: const TabBarView(
          children: [
            _OrganicTrendPanel(),
            _TrenPanel('Anorganik', [
              'Chip bulan',
              'Grafik berat harian',
            ]),
            _TrenPanel('RT/RW', [
              'Filter bulan / RW / jenis pengukuran',
              'Tile ringkasan, grafik timeline, peringkat RW',
              'Tabel per RW',
            ]),
          ],
        ),
      ),
    );
  }
}

class _OrganicTrendPanel extends StatelessWidget {
  const _OrganicTrendPanel();

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<MonitoringProvider>();
    final devices = provider.organicDevices;

    return RefreshIndicator(
      onRefresh: () => provider.fetchAllData(),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        children: [
          if (provider.isLoading && devices.isNotEmpty)
            const LinearProgressIndicator(),
          if (provider.errorMessage != null) ...[
            MonitoringErrorCard(
              message: provider.errorMessage!,
              onRetry: () => provider.fetchAllData(),
            ),
            const SizedBox(height: 12),
          ],
          if (provider.isLoading && devices.isEmpty)
            const MonitoringLoadingState()
          else if (devices.isEmpty)
            const MonitoringEmptyState()
          else ...[
            Text(
              'Pembacaan terbaru per perangkat',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            for (final device in devices)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: OrganicMonitoringCard(
                  device: device,
                  onTap: () => context.push(R.organikDetail(device.deviceCode)),
                ),
              ),
          ],
        ],
      ),
    );
  }
}

class _TrenPanel extends StatelessWidget {
  const _TrenPanel(this.name, this.notes);

  final String name;
  final List<String> notes;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Wireframe: 06 - Tren & Grafik ($name)'),
        const SizedBox(height: 12),
        for (final n in notes) Text('• $n'),
      ],
    );
  }
}
