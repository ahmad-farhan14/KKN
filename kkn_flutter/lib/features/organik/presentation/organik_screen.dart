
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../../core/router/routes.dart';
import '../data/organik_data.dart';
import '../../../core/widgets/monitoring_feedback.dart';
import '../../../core/widgets/organic_monitoring_card.dart';
import '../../../providers/monitoring_provider.dart';

class OrganikScreen extends StatefulWidget {
  const OrganikScreen({super.key});

  @override
  State<OrganikScreen> createState() => _OrganikScreenState();
}

class _OrganikScreenState extends State<OrganikScreen> {
  String _selectedSource = 'Semua';
  String _selectedStatus = 'Semua';
  String _searchQuery = '';

  final TextEditingController _searchController =
      TextEditingController();

  List<OrganikDevice> get _devices =>
      OrganikData.initialDevices;

  List<OrganikDevice> get _filteredDevices {
    return _devices.where((device) {
      final sourceMatch = _selectedSource == 'Semua' ||
          device.sourceLabel == _selectedSource;

      final statusMatch = _selectedStatus == 'Semua' ||
          device.statusLabel == _selectedStatus;

      final query = _searchQuery.toLowerCase();

      final searchMatch =
          device.name.toLowerCase().contains(query) ||
          device.deviceCode.toLowerCase().contains(query) ||
          device.blockLabel.toLowerCase().contains(query) ||
          (device.locationDetail ?? '').toLowerCase().contains(query);

      return sourceMatch && statusMatch && searchMatch;
    }).toList();
  }

  double get _totalWeight => OrganikData.totalWeight;

  double get _averageCapacity => OrganikData.averageCapacity;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<MonitoringProvider>();
    final devices = provider.organicDevices;
    final latest = provider.latestOrganic;
    final averageCapacity = devices.isEmpty
        ? 0.0
        : devices.fold<double>(
              0,
              (total, device) => total + device.capacityPercent,
            ) /
            devices.length;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Monitoring Organik'),
        actions: [
          IconButton(
            tooltip: 'Perbarui data',
            icon: const Icon(Icons.refresh),
            onPressed: provider.isLoading ? null : () => provider.fetchAllData(),
          ),
        ],
      ),
      body: RefreshIndicator(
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
              _Overview(
                totalDevices: devices.length,
                averageCapacity: averageCapacity,
                latestUpdate: latest?.recordedAt,
              ),
              const SizedBox(height: 20),
              Text(
                'Perangkat organik',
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
      ),
    );
  }
}

class _Overview extends StatelessWidget {
  const _Overview({
    required this.totalDevices,
    required this.averageCapacity,
    required this.latestUpdate,
  });

  final int totalDevices;
  final double averageCapacity;
  final DateTime? latestUpdate;

  @override
  Widget build(BuildContext context) {
    final style = Theme.of(context).textTheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Ringkasan', style: style.titleMedium),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: _OverviewValue(
                    label: 'Perangkat',
                    value: '$totalDevices',
                  ),
                ),
                Expanded(
                  child: _OverviewValue(
                    label: 'Rata-rata kapasitas',
                    value: '${averageCapacity.round()}%',
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              latestUpdate == null
                  ? 'Belum ada pembaruan'
                  : 'Pembaruan terbaru ${_relativeTime(latestUpdate!)}',
              style: style.bodySmall?.copyWith(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ),
      ),
    );
  }

  static String _relativeTime(DateTime time) {
    final difference = DateTime.now().difference(time);
    if (difference.isNegative || difference.inSeconds < 60) {
      return 'baru saja';
    }
    if (difference.inMinutes < 60) return '${difference.inMinutes} menit lalu';
    if (difference.inHours < 24) return '${difference.inHours} jam lalu';
    return '${difference.inDays} hari lalu';
  }
}

class _OverviewValue extends StatelessWidget {
  const _OverviewValue({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(value, style: Theme.of(context).textTheme.headlineSmall),
        Text(label, style: Theme.of(context).textTheme.bodySmall),
      ],
    );
  }
}
