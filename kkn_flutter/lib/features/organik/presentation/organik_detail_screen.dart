import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../core/widgets/monitoring_feedback.dart';
import '../../../core/widgets/organic_monitoring_card.dart';
import '../../../models/organic_model.dart';
import '../../../providers/monitoring_provider.dart';

/// Wireframe: 03 - Detail Titik Organik.
class OrganikDetailScreen extends StatelessWidget {
  const OrganikDetailScreen({super.key, required this.deviceCode});

  final String deviceCode;

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<MonitoringProvider>();
    final device = _findDevice(provider.organicDevices);

    return Scaffold(
      appBar: AppBar(
        title: Text(deviceCode),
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
            if (provider.isLoading && provider.organicDevices.isNotEmpty)
              const LinearProgressIndicator(),
            if (provider.errorMessage != null) ...[
              MonitoringErrorCard(
                message: provider.errorMessage!,
                onRetry: () => provider.fetchAllData(),
              ),
              const SizedBox(height: 12),
            ],
            if (provider.isLoading && device == null)
              const MonitoringLoadingState()
            else if (device == null)
              MonitoringEmptyState(
                message: 'Data untuk $deviceCode belum tersedia.',
              )
            else ...[
              Text(
                'Pembacaan terbaru',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 8),
              OrganicMonitoringCard(device: device),
              const SizedBox(height: 16),
              _ExtraDataCard(device: device),
            ],
          ],
        ),
      ),
    );
  }

  OrganicMonitoring? _findDevice(List<OrganicMonitoring> devices) {
    for (final device in devices) {
      if (device.deviceCode == deviceCode) return device;
    }
    return null;
  }
}

class _ExtraDataCard extends StatelessWidget {
  const _ExtraDataCard({required this.device});

  final OrganicMonitoring device;

  @override
  Widget build(BuildContext context) {
    final values = device.extraData;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Sensor tambahan',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 12),
            if (values == null || values.isEmpty)
              const Text('Tidak ada pembacaan sensor tambahan.')
            else
              Wrap(
                spacing: 20,
                runSpacing: 12,
                children: [
                  if (values['temp_c'] case final value?)
                    _SensorValue(label: 'Suhu', value: '$value °C'),
                  if (values['moisture_pct'] case final value?)
                    _SensorValue(label: 'Kelembapan', value: '$value%'),
                  if (values['gas_ppm'] case final value?)
                    _SensorValue(label: 'Gas', value: '$value ppm'),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

class _SensorValue extends StatelessWidget {
  const _SensorValue({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(value, style: Theme.of(context).textTheme.titleMedium),
        Text(label, style: Theme.of(context).textTheme.bodySmall),
      ],
    );
  }
}
