import 'package:flutter/material.dart';

import '../utils/capacity_status.dart';
import '../../models/organic_model.dart';

class OrganicMonitoringCard extends StatelessWidget {
  const OrganicMonitoringCard({
    super.key,
    required this.device,
    this.onTap,
  });

  final OrganicMonitoring device;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final status = statusFromPercent(device.capacityPercent);
    final statusColor = capacityStatusColor(status, colors);
    final capacity = (device.capacityPercent / 100).clamp(0.0, 1.0);

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      device.deviceCode,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                  ),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: statusColor.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      statusLabel(status),
                      style: Theme.of(context).textTheme.labelMedium?.copyWith(
                            color: statusColor,
                            fontWeight: FontWeight.w600,
                          ),
                    ),
                  ),
                  if (onTap != null) ...[
                    const SizedBox(width: 4),
                    const Icon(Icons.chevron_right),
                  ],
                ],
              ),
              const SizedBox(height: 12),
              LinearProgressIndicator(
                value: capacity,
                color: statusColor,
                minHeight: 8,
                borderRadius: BorderRadius.circular(8),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 20,
                runSpacing: 8,
                children: [
                  _Metric(label: 'Kapasitas', value: '${device.capacityPercent.round()}%'),
                  _Metric(label: 'Berat', value: '${_format(device.weightKg)} kg'),
                  _Metric(label: 'Tinggi', value: '${_format(device.heightCm)} cm'),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                'Diperbarui ${_relativeTime(device.recordedAt)}',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: colors.onSurfaceVariant,
                    ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static String _format(double value) =>
      value.toStringAsFixed(1).replaceAll('.', ',');

  static String _relativeTime(DateTime time) {
    final difference = DateTime.now().difference(time);
    if (difference.isNegative || difference.inSeconds < 60) {
      return 'baru saja';
    }
    if (difference.inMinutes < 60) {
      return '${difference.inMinutes} menit lalu';
    }
    if (difference.inHours < 24) {
      return '${difference.inHours} jam lalu';
    }
    return '${difference.inDays} hari lalu';
  }
}

class _Metric extends StatelessWidget {
  const _Metric({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Text.rich(
      TextSpan(
        children: [
          TextSpan(
            text: '$label ',
            style: Theme.of(context).textTheme.bodySmall,
          ),
          TextSpan(
            text: value,
            style: Theme.of(context)
                .textTheme
                .bodyMedium
                ?.copyWith(fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}
