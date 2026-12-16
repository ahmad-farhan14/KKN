import 'package:flutter/material.dart';

import '../data/anorganik_data.dart';
import 'widgets/daily_weight_chart.dart';

/// Wireframe: 04 - Monitoring Anorganik.
class AnorganikScreen extends StatefulWidget {
  const AnorganikScreen({super.key});

  @override
  State<AnorganikScreen> createState() => _AnorganikScreenState();
}

class _AnorganikScreenState extends State<AnorganikScreen> {
  int _selectedMonthIndex = InorganicRepository.months.length - 1;
  String _selectedFilter = InorganicRepository.filterOptions.first;
  String _lastUpdatedLabel = 'Baru saja';

  InorganicMonthData get _currentMonth =>
      InorganicRepository.months[_selectedMonthIndex];

  List<InorganicRecord> get _filteredRecords {
    if (_selectedFilter == 'Semua') {
      return _currentMonth.records;
    }
    return _currentMonth.records
        .where(
          (r) => r.location == _selectedFilter || r.category == _selectedFilter,
        )
        .toList();
  }

  void _handleRefresh() {
    final now = TimeOfDay.now();
    final hh = now.hour.toString().padLeft(2, '0');
    final mm = now.minute.toString().padLeft(2, '0');
    setState(() {
      _lastUpdatedLabel = 'Diperbarui $hh:$mm';
    });
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Data monitoring anorganik diperbarui'),
        duration: Duration(seconds: 2),
      ),
    );
  }

  String _formatDecimal(double value, {int decimals = 1}) {
    if (decimals == 0) {
      return value.toStringAsFixed(0);
    }
    return value.toStringAsFixed(decimals).replaceAll('.', ',');
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final records = _filteredRecords;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Monitoring Anorganik'),
        actions: [
          IconButton(
            tooltip: 'Perbarui data',
            onPressed: _handleRefresh,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          // Location banner + update time
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: theme.colorScheme.surfaceContainerHighest
                  .withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: theme.colorScheme.outlineVariant),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.location_on_outlined,
                  size: 18,
                  color: theme.colorScheme.primary,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Tempat Penampungan / Bank Sampah KKN',
                    style: theme.textTheme.bodyMedium?.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                Text(
                  _lastUpdatedLabel,
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Month selector chips
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: List.generate(
                InorganicRepository.months.length,
                (index) {
                  final month = InorganicRepository.months[index];
                  final isSelected = index == _selectedMonthIndex;
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(month.monthLabel),
                      selected: isSelected,
                      onSelected: (_) {
                        setState(() {
                          _selectedMonthIndex = index;
                        });
                      },
                    ),
                  );
                },
              ),
            ),
          ),
          const SizedBox(height: 14),

          // 4 summary tiles (2x2 grid)
          Row(
            children: [
              Expanded(
                child: _MetricTile(
                  label: 'BERAT HARI INI',
                  value: _formatDecimal(_currentMonth.todayWeightKg),
                  unit: 'kg',
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _MetricTile(
                  label: 'RATA-RATA / HARI',
                  value: _formatDecimal(_currentMonth.dailyAverageKg),
                  unit: 'kg/hari',
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _MetricTile(
                  label: 'TOTAL BULAN INI',
                  value: _formatDecimal(
                    _currentMonth.monthlyTotalKg,
                    decimals: 0,
                  ),
                  unit: 'kg',
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _MetricTile(
                  label: 'RATA-RATA / BULAN',
                  value: _formatDecimal(
                    _currentMonth.monthlyAverageKg,
                    decimals: 0,
                  ),
                  unit: 'kg/bln',
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),

          // Daily weight chart
          Text(
            'Berat Harian (kg)',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 8),
          DailyWeightChart(
            values: _currentMonth.dailyWeights,
            labels: _currentMonth.dailyLabels,
          ),
          const SizedBox(height: 20),

          // Weighing history section
          Text(
            'Riwayat Penimbangan · ${_currentMonth.monthLabel}',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 8),

          // Filter dropdown
          DropdownButtonFormField<String>(
            initialValue: _selectedFilter,
            decoration: InputDecoration(
              prefixIcon: const Icon(Icons.filter_list, size: 20),
              labelText: 'Filter: lokasi / kategori',
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 12,
                vertical: 10,
              ),
            ),
            items: InorganicRepository.filterOptions
                .map(
                  (option) => DropdownMenuItem(
                    value: option,
                    child: Text(option),
                  ),
                )
                .toList(),
            onChanged: (value) {
              if (value != null) {
                setState(() {
                  _selectedFilter = value;
                });
              }
            },
          ),
          const SizedBox(height: 12),

          if (records.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 24),
              child: Center(
                child: Text(
                  'Tidak ada riwayat untuk filter "$_selectedFilter".',
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ),
            )
          else
            ...records.map(
              (record) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _WeighingHistoryCard(
                  record: record,
                  formattedWeight: '${_formatDecimal(record.weightKg)} kg',
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _MetricTile extends StatelessWidget {
  const _MetricTile({
    required this.label,
    required this.value,
    required this.unit,
  });

  final String label;
  final String value;
  final String unit;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: theme.colorScheme.outlineVariant),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: theme.textTheme.labelSmall?.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.4,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            value,
            style: theme.textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          Text(
            unit,
            style: theme.textTheme.bodySmall?.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}

class _WeighingHistoryCard extends StatelessWidget {
  const _WeighingHistoryCard({
    required this.record,
    required this.formattedWeight,
  });

  final InorganicRecord record;
  final String formattedWeight;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: theme.colorScheme.outlineVariant),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  record.timestampLabel,
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  '${record.location} · oleh ${record.officer}',
                  style: theme.textTheme.bodyMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'Kategori: ${record.category} · Ketinggian: ${record.heightCm} cm',
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Text(
            formattedWeight,
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}
