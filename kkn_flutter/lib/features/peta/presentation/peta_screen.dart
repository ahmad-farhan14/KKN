import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../../core/router/routes.dart';
import '../../../core/utils/breakpoints.dart';
import '../../../core/utils/capacity_status.dart';
import '../../../core/widgets/monitoring_feedback.dart';
import '../../../models/organic_model.dart';
import '../../../providers/monitoring_provider.dart';
import '../data/device_location.dart';
import '../data/device_reading.dart';

/// Wireframe: 05 - Peta Lokasi.
///
/// Peta titik lokasi perangkat (12 bilik komposter + 3 titik warga + bank sampah),
/// search, filter chip (Semua / Penampungan / Warga / Bank Sampah), bottom sheet
/// detail dengan tombol "Lihat Detail" yang menuju halaman detail organik.
///
/// Pembacaan berasal dari API; [DeviceLocationRegistry] hanya menyediakan
/// koordinat demo sampai backend mengirimkan latitude/longitude.
class PetaScreen extends StatefulWidget {
  const PetaScreen({super.key});

  @override
  State<PetaScreen> createState() => _PetaScreenState();
}

class _PetaScreenState extends State<PetaScreen> {
  final _mapController = MapController();
  final _searchController = TextEditingController();
  final _tileProvider = NetworkTileProvider();

  DeviceCategory? _filter; // null = "Semua"
  String _query = '';
  DeviceLocation? _selected;

  @override
  void dispose() {
    _mapController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  List<DeviceLocation> _visible(List<OrganicMonitoring> readings) {
    final q = _query.trim().toLowerCase();
    final locationsByCode = {
      for (final location in DeviceLocationRegistry.all)
        location.deviceCode: location,
    };
    return readings
        .map((reading) => locationsByCode[reading.deviceCode])
        .whereType<DeviceLocation>()
        .where((d) {
      final matchFilter = _filter == null || d.category == _filter;
      final matchQuery = q.isEmpty ||
          d.name.toLowerCase().contains(q) ||
          d.deviceCode.toLowerCase().contains(q) ||
          d.shortLabel.toLowerCase().contains(q);
      return matchFilter && matchQuery;
    }).toList();
  }

  void _recenterMap() {
    _mapController.move(
      DeviceLocationRegistry.defaultCenter,
      DeviceLocationRegistry.defaultZoom,
    );
  }

  void _focusDevice(DeviceLocation d) {
    setState(() => _selected = d);
    _mapController.move(d.position, 18);
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<MonitoringProvider>();
    final readings = {
      for (final device in provider.organicDevices)
        device.deviceCode: DeviceReading.fromOrganicMonitoring(device),
    };
    final visible = _visible(provider.organicDevices);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Peta Lokasi'),
        actions: [
          IconButton(
            tooltip: 'Perbarui data',
            icon: const Icon(Icons.refresh),
            onPressed:
                provider.isLoading ? null : () => provider.fetchAllData(),
          ),
          IconButton(
            tooltip: 'Pusatkan peta',
            icon: const Icon(Icons.center_focus_strong),
            onPressed: _recenterMap,
          ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: Stack(
          children: [
            Positioned.fill(child: _buildMap(visible, readings)),
            // Search + filter chips melayang di atas peta.
            Positioned(
              top: 8,
              left: 0,
              right: 0,
              child: _SearchAndFilters(
                controller: _searchController,
                selected: _filter,
                onQueryChanged: (v) => setState(() => _query = v),
                onFilterChanged: (c) => setState(() => _filter = c),
              ),
            ),
            if (provider.errorMessage != null)
              Positioned(
                top: 116,
                left: hPaddingOf(context),
                right: hPaddingOf(context),
                child: MonitoringErrorCard(
                  message: provider.errorMessage!,
                  onRetry: () => provider.fetchAllData(),
                ),
              )
            else if (provider.isLoading)
              Positioned(
                top: 116,
                left: hPaddingOf(context),
                right: hPaddingOf(context),
                child: const LinearProgressIndicator(),
              )
            else if (provider.organicDevices.isEmpty)
              Positioned(
                top: 116,
                left: hPaddingOf(context),
                right: hPaddingOf(context),
                child: const MonitoringEmptyState(),
              ),
            if (_selected != null)
              Positioned(
                left: 0,
                right: 0,
                bottom: 0,
                child: _DeviceSheet(
                  device: _selected!,
                  reading: readings[_selected!.deviceCode],
                  onClose: () => setState(() => _selected = null),
                  onDetail: () =>
                      context.push(R.organikDetail(_selected!.deviceCode)),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildMap(
    List<DeviceLocation> visible,
    Map<String, DeviceReading> readings,
  ) {
    return FlutterMap(
      mapController: _mapController,
      options: MapOptions(
        initialCenter: DeviceLocationRegistry.defaultCenter,
        initialZoom: DeviceLocationRegistry.defaultZoom,
        minZoom: 3,
        maxZoom: 19,
        onTap: (_, __) => setState(() => _selected = null),
      ),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'id.kkn.komposter_pintar',
          maxZoom: 19,
          tileProvider: _tileProvider,
        ),
        MarkerLayer(
          markers: [
            for (final d in visible)
              Marker(
                point: d.position,
                width: 56,
                height: 56,
                alignment: Alignment.topCenter,
                child: _PinMarker(
                  device: d,
                  reading: readings[d.deviceCode],
                  selected: _selected?.deviceCode == d.deviceCode,
                  onTap: () => _focusDevice(d),
                ),
              ),
          ],
        ),
        const RichAttributionWidget(
          alignment: AttributionAlignment.bottomLeft,
          attributions: [
            TextSourceAttribution('© OpenStreetMap contributors'),
          ],
        ),
      ],
    );
  }
}

class _SearchAndFilters extends StatelessWidget {
  const _SearchAndFilters({
    required this.controller,
    required this.selected,
    required this.onQueryChanged,
    required this.onFilterChanged,
  });

  final TextEditingController controller;
  final DeviceCategory? selected;
  final ValueChanged<String> onQueryChanged;
  final ValueChanged<DeviceCategory?> onFilterChanged;

  @override
  Widget build(BuildContext context) {
    final hPad = hPaddingOf(context);
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: hPad),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Material(
            elevation: 2,
            borderRadius: BorderRadius.circular(28),
            color: Theme.of(context).colorScheme.surface,
            child: TextField(
              controller: controller,
              onChanged: onQueryChanged,
              textInputAction: TextInputAction.search,
              decoration: InputDecoration(
                hintText: 'Cari titik...',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: controller.text.isEmpty
                    ? null
                    : IconButton(
                        icon: const Icon(Icons.close),
                        onPressed: () {
                          controller.clear();
                          onQueryChanged('');
                        },
                      ),
                border: InputBorder.none,
                enabledBorder: InputBorder.none,
                focusedBorder: InputBorder.none,
                contentPadding:
                    const EdgeInsets.symmetric(horizontal: 4, vertical: 14),
              ),
            ),
          ),
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _FilterChip(
                  label: 'Semua',
                  selected: selected == null,
                  onTap: () => onFilterChanged(null),
                ),
                for (final c in DeviceCategory.values) ...[
                  const SizedBox(width: 8),
                  _FilterChip(
                    label: categoryLabel(c),
                    selected: selected == c,
                    onTap: () => onFilterChanged(c),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Material(
      elevation: selected ? 2 : 1,
      color: selected ? cs.onSurface : cs.surface,
      shape: StadiumBorder(
        side: BorderSide(
          color: selected ? cs.onSurface : cs.outlineVariant,
        ),
      ),
      child: InkWell(
        customBorder: const StadiumBorder(),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          child: Text(
            label,
            style: TextStyle(
              color: selected ? cs.surface : cs.onSurface,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ),
    );
  }
}

class _PinMarker extends StatelessWidget {
  const _PinMarker({
    required this.device,
    required this.reading,
    required this.selected,
    required this.onTap,
  });

  final DeviceLocation device;
  final DeviceReading? reading;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final status =
        reading != null ? statusFromPercent(reading!.capacityPercent) : null;
    final dotColor = capacityStatusColor(status, cs);
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: selected ? 22 : 18,
            height: selected ? 22 : 18,
            decoration: BoxDecoration(
              color: dotColor,
              shape: BoxShape.circle,
              border: Border.all(
                color: selected ? cs.primary : cs.surface,
                width: selected ? 3 : 2,
              ),
              boxShadow: const [
                BoxShadow(
                  color: Colors.black26,
                  blurRadius: 4,
                  offset: Offset(0, 1),
                ),
              ],
            ),
          ),
          const SizedBox(height: 2),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
            decoration: BoxDecoration(
              color: cs.surface.withValues(alpha: 0.85),
              borderRadius: BorderRadius.circular(4),
            ),
            child: Text(
              device.shortLabel,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: cs.onSurface,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Bottom sheet detail titik dengan pembacaan terbaru dari API.
class _DeviceSheet extends StatelessWidget {
  const _DeviceSheet({
    required this.device,
    required this.reading,
    required this.onClose,
    required this.onDetail,
  });

  final DeviceLocation device;
  final DeviceReading? reading;
  final VoidCallback onClose;
  final VoidCallback onDetail;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final cs = Theme.of(context).colorScheme;
    final maxW = maxContentWidthOf(context);
    final status =
        reading != null ? statusFromPercent(reading!.capacityPercent) : null;

    return SafeArea(
      top: false,
      child: Center(
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: maxW),
          child: Card(
            margin: const EdgeInsets.fromLTRB(12, 8, 12, 12),
            elevation: 6,
            shape: const RoundedRectangleBorder(
              borderRadius: BorderRadius.all(Radius.circular(16)),
            ),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 16),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Grabber bar.
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      margin: const EdgeInsets.only(bottom: 10),
                      decoration: BoxDecoration(
                        color: cs.outlineVariant,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          device.name,
                          style: t.titleMedium
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                      ),
                      _StatusPill(
                        label: status != null
                            ? statusLabel(status)
                            : 'Belum ada data',
                        color: capacityStatusColor(status, cs),
                      ),
                      IconButton(
                        tooltip: 'Tutup',
                        icon: const Icon(Icons.close),
                        onPressed: onClose,
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Wrap(
                    spacing: 12,
                    runSpacing: 4,
                    children: [
                      _Stat(
                        label: 'Berat',
                        value: reading != null
                            ? '${_fmt(reading!.weightKg)} kg'
                            : '— kg',
                      ),
                      const _VSep(),
                      _Stat(
                        label: 'Kapasitas',
                        value: reading != null
                            ? '${reading!.capacityPercent.round()} %'
                            : '— %',
                      ),
                      const _VSep(),
                      _Stat(
                        label: 'Tinggi',
                        value: reading != null
                            ? '${_fmt(reading!.heightCm)} cm'
                            : '— cm',
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    reading != null
                        ? 'Diperbarui ${_relativeTime(reading!.recordedAt)}'
                        : 'Belum ada data terbaru',
                    style: t.bodySmall?.copyWith(color: cs.onSurfaceVariant),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                      onPressed: onDetail,
                      child: const Text('Lihat Detail ›'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  String _fmt(double v) => v.toStringAsFixed(1).replaceAll('.', ',');

  String _relativeTime(DateTime t) {
    final diff = DateTime.now().difference(t);
    if (diff.inSeconds < 60) return '${diff.inSeconds} detik lalu';
    if (diff.inMinutes < 60) return '${diff.inMinutes} menit lalu';
    return '${diff.inHours} jam lalu';
  }
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.label, required this.color});
  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        border: Border.all(color: color),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(color: color),
      ),
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Text.rich(
      TextSpan(
        children: [
          TextSpan(text: '$label ', style: t.bodySmall),
          TextSpan(
            text: value,
            style: t.bodyMedium?.copyWith(fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}

class _VSep extends StatelessWidget {
  const _VSep();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 2),
      child: Text(
        '|',
        style: TextStyle(color: Theme.of(context).colorScheme.outlineVariant),
      ),
    );
  }
}
