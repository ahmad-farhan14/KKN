import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/anorganik_data.dart';
import '../../../providers/monitoring_provider.dart';
import 'widgets/daily_weight_chart.dart';

/// Wireframe: 04 - Monitoring Anorganik.
/// Features location & category filters, search, metrics, and weighing history records.
class AnorganikScreen extends StatefulWidget {
  const AnorganikScreen({super.key});

  @override
  State<AnorganikScreen> createState() => _AnorganikScreenState();
}

class _AnorganikScreenState extends State<AnorganikScreen> {
  int _selectedMonthIndex = InorganicRepository.months.length - 1;

  String _selectedLocation = InorganicRepository.locationOptions.first;
  String _selectedCategory = InorganicRepository.categoryOptions.first;
  String _searchQuery = '';

  final TextEditingController _searchController = TextEditingController();
  String _lastUpdatedLabel = 'Baru saja';
  bool _initialFetchScheduled = false;
  bool _hasLoadedApiData = false;

  InorganicMonthData get _currentMonth =>
      InorganicRepository.months[_selectedMonthIndex];

  List<InorganicRecord> _filterRecords(List<InorganicRecord> records) {
    final query = _searchQuery.trim().toLowerCase();
    return records.where((record) {
      final matchesLocation = _selectedLocation == 'Semua Lokasi' ||
          record.location.toLowerCase() == _selectedLocation.toLowerCase();
      final matchesCategory = _selectedCategory == 'Semua Kategori' ||
          record.category.toLowerCase() == _selectedCategory.toLowerCase();
      final matchesSearch = query.isEmpty ||
          record.location.toLowerCase().contains(query) ||
          record.category.toLowerCase().contains(query) ||
          record.officer.toLowerCase().contains(query) ||
          record.id.toLowerCase().contains(query) ||
          (record.notes?.toLowerCase().contains(query) ?? false);

      return matchesLocation && matchesCategory && matchesSearch;
    }).toList();
  }

  double _totalFilteredWeight(List<InorganicRecord> records) {
    return records.fold(0.0, (sum, record) => sum + record.weightKg);
  }

  bool get _isFilterActive {
    return _selectedLocation != InorganicRepository.locationOptions.first ||
        _selectedCategory != InorganicRepository.categoryOptions.first ||
        _searchQuery.isNotEmpty;
  }

  void _resetFilters() {
    setState(() {
      _selectedLocation = InorganicRepository.locationOptions.first;
      _selectedCategory = InorganicRepository.categoryOptions.first;
      _searchQuery = '';
      _searchController.clear();
    });
    _fetchRecords();
  }

  void _handleRefresh() {
    final now = TimeOfDay.now();
    final hh = now.hour.toString().padLeft(2, '0');
    final mm = now.minute.toString().padLeft(2, '0');
    setState(() {
      _lastUpdatedLabel = 'Diperbarui $hh:$mm';
    });
    _fetchRecords();
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Data monitoring anorganik diperbarui'),
        duration: Duration(seconds: 2),
      ),
    );
  }

  DateTime get _selectedMonthDate {
    final parts = _currentMonth.monthLabel.split(' ');
    const monthNumbers = {
      'Jan': 1,
      'Feb': 2,
      'Mar': 3,
      'Apr': 4,
      'Mei': 5,
      'Jun': 6,
      'Jul': 7,
      'Agu': 8,
      'Sep': 9,
      'Okt': 10,
      'Nov': 11,
      'Des': 12,
    };
    final month = parts.isEmpty ? null : monthNumbers[parts.first];
    final year = parts.length < 2 ? null : int.tryParse(parts[1]);
    if (month == null || year == null) {
      throw FormatException(
          'Label bulan tidak valid: ${_currentMonth.monthLabel}');
    }
    return DateTime(year, month);
  }

  Future<void> _fetchRecords() async {
    final provider = Provider.of<MonitoringProvider?>(context, listen: false);
    if (provider == null) return;

    final month = _selectedMonthDate;
    final endOfMonth = DateTime(month.year, month.month + 1, 0);
    String formatDate(DateTime date) =>
        '${date.year.toString().padLeft(4, '0')}-'
        '${date.month.toString().padLeft(2, '0')}-'
        '${date.day.toString().padLeft(2, '0')}';

    await provider.fetchInorganicRecords(
      category: _selectedCategory,
      startDate: formatDate(month),
      endDate: formatDate(endOfMonth),
    );
    if (mounted) {
      setState(() => _hasLoadedApiData = true);
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialFetchScheduled) return;
    _initialFetchScheduled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _fetchRecords();
    });
  }

  String _formatDecimal(double value, {int decimals = 1}) {
    if (decimals == 0) {
      return value.toStringAsFixed(0);
    }
    return value.toStringAsFixed(decimals).replaceAll('.', ',');
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final provider = context.watch<MonitoringProvider?>();
    final useFallbackRecords = provider == null ||
        (!_hasLoadedApiData &&
            provider.inorganicRecords.isEmpty &&
            provider.inorganicErrorMessage == null) ||
        (provider.inorganicRecords.isEmpty &&
            provider.inorganicErrorMessage != null);
    final sourceRecords =
        useFallbackRecords ? _currentMonth.records : provider.inorganicRecords;
    final records = _filterRecords(sourceRecords);
    final totalFilteredWeight = _totalFilteredWeight(records);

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

          if (provider?.isLoading ?? false) ...[
            const LinearProgressIndicator(),
            const SizedBox(height: 12),
          ],
          if (provider?.inorganicErrorMessage case final error?) ...[
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: theme.colorScheme.errorContainer,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  Icon(Icons.error_outline, color: theme.colorScheme.error),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Gagal memuat data anorganik: $error',
                      style:
                          TextStyle(color: theme.colorScheme.onErrorContainer),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Coba lagi',
                    onPressed: provider!.isLoading ? null : _handleRefresh,
                    icon: const Icon(Icons.refresh),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
          ],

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
                        _fetchRecords();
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
          const SizedBox(height: 24),

          // --- RIWAYAT MONITORING & FILTER ---
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Riwayat Penimbangan',
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              Text(
                _currentMonth.monthLabel,
                style: theme.textTheme.labelMedium?.copyWith(
                  color: theme.colorScheme.primary,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Search Bar
          TextField(
            controller: _searchController,
            decoration: InputDecoration(
              hintText: 'Cari lokasi, petugas, atau catatan...',
              prefixIcon: const Icon(Icons.search, size: 20),
              suffixIcon: _searchQuery.isNotEmpty
                  ? IconButton(
                      icon: const Icon(Icons.clear, size: 18),
                      onPressed: () {
                        setState(() {
                          _searchController.clear();
                          _searchQuery = '';
                        });
                      },
                    )
                  : null,
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 14,
                vertical: 10,
              ),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            onChanged: (val) {
              setState(() {
                _searchQuery = val;
              });
            },
          ),
          const SizedBox(height: 12),

          // Filter Dropdowns Row (Lokasi & Kategori)
          Row(
            children: [
              // Filter Lokasi
              Expanded(
                child: DropdownButtonFormField<String>(
                  key: const Key('locationFilterDropdown'),
                  initialValue: _selectedLocation,
                  isExpanded: true,
                  decoration: InputDecoration(
                    labelText: 'Lokasi',
                    prefixIcon: const Icon(Icons.location_on, size: 18),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 8,
                    ),
                  ),
                  items: InorganicRepository.locationOptions
                      .map(
                        (opt) => DropdownMenuItem(
                          value: opt,
                          child: Text(
                            opt,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 13),
                          ),
                        ),
                      )
                      .toList(),
                  onChanged: (val) {
                    if (val != null) {
                      setState(() {
                        _selectedLocation = val;
                      });
                    }
                  },
                ),
              ),
              const SizedBox(width: 8),

              // Filter Kategori
              Expanded(
                child: DropdownButtonFormField<String>(
                  key: const Key('categoryFilterDropdown'),
                  initialValue: _selectedCategory,
                  isExpanded: true,
                  decoration: InputDecoration(
                    labelText: 'Kategori',
                    prefixIcon: const Icon(Icons.category, size: 18),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 8,
                    ),
                  ),
                  items: InorganicRepository.categoryOptions
                      .map(
                        (opt) => DropdownMenuItem(
                          value: opt,
                          child: Text(
                            opt,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 13),
                          ),
                        ),
                      )
                      .toList(),
                  onChanged: (val) {
                    if (val != null) {
                      setState(() {
                        _selectedCategory = val;
                      });
                      _fetchRecords();
                    }
                  },
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Filter Chips (Kategori Cepat)
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: InorganicRepository.categoryOptions.map((category) {
                final isSelected = _selectedCategory == category;
                return Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: FilterChip(
                    label: Text(category),
                    selected: isSelected,
                    onSelected: (selected) {
                      setState(() {
                        _selectedCategory = selected
                            ? category
                            : InorganicRepository.categoryOptions.first;
                      });
                      _fetchRecords();
                    },
                    visualDensity: VisualDensity.compact,
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 12),

          // Header ringkasan filter (Jumlah data & total berat)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: theme.colorScheme.primaryContainer.withValues(alpha: 0.3),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '${records.length} riwayat ditemukan',
                  style: theme.textTheme.labelMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                    color: theme.colorScheme.onSurface,
                  ),
                ),
                Text(
                  'Total: ${_formatDecimal(totalFilteredWeight)} kg',
                  style: theme.textTheme.labelMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: theme.colorScheme.primary,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Daftar Riwayat / Empty state
          if (records.isEmpty)
            Container(
              padding: const EdgeInsets.symmetric(vertical: 32, horizontal: 16),
              decoration: BoxDecoration(
                color: theme.colorScheme.surface,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: theme.colorScheme.outlineVariant),
              ),
              child: Column(
                children: [
                  Icon(
                    Icons.find_in_page_outlined,
                    size: 44,
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Riwayat Tidak Ditemukan',
                    style: theme.textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Tidak ada data penimbangan anorganik yang sesuai dengan filter lokasi/kategori.',
                    textAlign: TextAlign.center,
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                  if (_isFilterActive) ...[
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: _resetFilters,
                      icon: const Icon(Icons.filter_alt_off, size: 16),
                      label: const Text('Reset Filter'),
                    ),
                  ],
                ],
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

  Color _getCategoryColor(String category) {
    switch (category.toLowerCase()) {
      case 'plastik':
        return Colors.blue;
      case 'kertas':
        return Colors.orange;
      case 'logam':
        return Colors.blueGrey;
      case 'kaca':
        return Colors.teal;
      default:
        return Colors.purple;
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final categoryColor = _getCategoryColor(record.category);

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
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          Icons.access_time,
                          size: 14,
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          record.timestampLabel,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Icon(
                          Icons.location_on,
                          size: 16,
                          color: theme.colorScheme.primary,
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            record.location,
                            style: theme.textTheme.bodyMedium?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: theme.colorScheme.primaryContainer,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  formattedWeight,
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: theme.colorScheme.onPrimaryContainer,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          const Divider(height: 1),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              // Category Chip
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 8,
                  vertical: 3,
                ),
                decoration: BoxDecoration(
                  color: categoryColor.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(
                    color: categoryColor.withValues(alpha: 0.4),
                  ),
                ),
                child: Text(
                  record.category,
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: categoryColor,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              Row(
                children: [
                  Icon(
                    Icons.person_outline,
                    size: 14,
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    record.officer,
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Icon(
                    Icons.height,
                    size: 14,
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 2),
                  Text(
                    '${record.heightCm} cm',
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ],
          ),
          if (record.notes != null && record.notes!.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(
              'Catatan: ${record.notes}',
              style: theme.textTheme.bodySmall?.copyWith(
                fontStyle: FontStyle.italic,
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ],
      ),
    );
  }
}
