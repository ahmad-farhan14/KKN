
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/router/routes.dart';
import '../data/organik_data.dart';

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
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAF0),
      appBar: AppBar(
        backgroundColor: const Color(0xFFF8FAF0),
        title: const Text(
          'Monitoring Organik',
          style: TextStyle(fontWeight: FontWeight.w700),
        ),
        actions: [
          IconButton(
            onPressed: () {
              setState(() {});
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Data monitoring diperbarui'),
                ),
              );
            },
            icon: const Icon(Icons.refresh),
            tooltip: 'Perbarui data',
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        children: [
          // RINGKASAN
          Row(
            children: [
              Expanded(
                child: _SummaryCard(
                  title: 'TOTAL BERAT',
                  value: _totalWeight.toStringAsFixed(1),
                  unit: 'kg',
                  icon: Icons.scale_outlined,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _SummaryCard(
                  title: 'RATA-RATA KAPASITAS',
                  value: _averageCapacity.toStringAsFixed(0),
                  unit: '%',
                  icon: Icons.speed_outlined,
                ),
              ),
            ],
          ),

          const SizedBox(height: 10),

          Container(
            padding: const EdgeInsets.all(13),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: Colors.green.shade100),
            ),
            child: const Row(
              children: [
                Icon(
                  Icons.info_outline,
                  color: Colors.green,
                  size: 19,
                ),
                SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Data awal monitoring dari simulator',
                    style: TextStyle(fontSize: 13),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 22),

          // FILTER SUMBER
          const Text(
            'Sumber',
            style: TextStyle(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),

          _buildChips(
            options: ['Semua', 'Penampungan', 'Warga'],
            selected: _selectedSource,
            onSelected: (value) {
              setState(() => _selectedSource = value);
            },
          ),

          const SizedBox(height: 18),

          // FILTER STATUS
          const Text(
            'Status Kapasitas',
            style: TextStyle(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),

          _buildChips(
            options: [
              'Semua',
              'Tersedia',
              'Hampir Penuh',
              'Penuh',
              'Kosong',
            ],
            selected: _selectedStatus,
            onSelected: (value) {
              setState(() => _selectedStatus = value);
            },
          ),

          const SizedBox(height: 18),

          // PENCARIAN
          TextField(
            controller: _searchController,
            onChanged: (value) {
              setState(() => _searchQuery = value);
            },
            decoration: InputDecoration(
              hintText: 'Cari bilik, blok, atau kode perangkat...',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: _searchQuery.isNotEmpty
                  ? IconButton(
                      onPressed: () {
                        _searchController.clear();
                        setState(() => _searchQuery = '');
                      },
                      icon: const Icon(Icons.close),
                    )
                  : null,
              filled: true,
              fillColor: Colors.white,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide:
                    BorderSide(color: Colors.green.shade100),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide:
                    BorderSide(color: Colors.green.shade100),
              ),
            ),
          ),

          const SizedBox(height: 20),

          // DAFTAR MONITORING
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Daftar Monitoring',
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.bold,
                ),
              ),
              Text(
                '${_filteredDevices.length} titik',
                style: TextStyle(color: Colors.grey.shade600),
              ),
            ],
          ),

          const SizedBox(height: 10),

          if (_filteredDevices.isEmpty)
            const Padding(
              padding: EdgeInsets.all(30),
              child: Center(
                child: Text(
                  'Tidak ada data yang sesuai filter.',
                ),
              ),
            )
          else
            ..._filteredDevices.map(
              (device) => _DeviceCard(
                device: device,
                onTap: () {
                  context.go(
                    R.organikDetail(device.deviceCode),
                  );
                },
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildChips({
    required List<String> options,
    required String selected,
    required ValueChanged<String> onSelected,
  }) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: options.map((option) {
          final active = selected == option;

          return Padding(
            padding: const EdgeInsets.only(right: 7),
            child: ChoiceChip(
              label: Text(option),
              selected: active,
              onSelected: (_) => onSelected(option),
              selectedColor: const Color(0xFFD9EBD5),
              backgroundColor: Colors.white,
              side: BorderSide(
                color: active
                    ? Colors.green.shade300
                    : Colors.grey.shade300,
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

// ======================================
// SUMMARY CARD
// ======================================

class _SummaryCard extends StatelessWidget {
  final String title;
  final String value;
  final String unit;
  final IconData icon;

  const _SummaryCard({
    required this.title,
    required this.value,
    required this.unit,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.green.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: Colors.green.shade700),
          const SizedBox(height: 10),
          Text(
            title,
            style: const TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 5),
          Text(
            value,
            style: const TextStyle(
              fontSize: 23,
              fontWeight: FontWeight.bold,
            ),
          ),
          Text(
            unit,
            style: TextStyle(color: Colors.grey.shade600),
          ),
        ],
      ),
    );
  }
}

// ======================================
// DEVICE CARD
// ======================================

class _DeviceCard extends StatelessWidget {
  final OrganikDevice device;
  final VoidCallback onTap;

  const _DeviceCard({
    required this.device,
    required this.onTap,
  });

  Color get _statusColor {
    switch (device.capacityStatus) {
      case 'penuh':
        return Colors.red;
      case 'hampir_penuh':
        return Colors.orange;
      case 'kosong':
        return Colors.grey;
      default:
        return Colors.green;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      color: Colors.white,
      margin: const EdgeInsets.only(bottom: 11),
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(15),
        side: BorderSide(color: Colors.green.shade100),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(15),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment:
                          CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${device.name} · ${device.blockLabel}',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 15,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${device.deviceCode} · ${device.sourceLabel}',
                          style: TextStyle(
                            color: Colors.grey.shade600,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Icon(
                    Icons.chevron_right,
                    color: Colors.grey.shade600,
                  ),
                ],
              ),

              const SizedBox(height: 14),

              Row(
                children: [
                  SizedBox(
                    width: 65,
                    height: 65,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        SizedBox.expand(
                          child: CircularProgressIndicator(
                            value:
                                device.capacityPercent / 100,
                            strokeWidth: 7,
                            backgroundColor:
                                Colors.grey.shade200,
                            valueColor:
                                AlwaysStoppedAnimation<Color>(
                              _statusColor,
                            ),
                          ),
                        ),
                        Text(
                          '${device.capacityPercent.toStringAsFixed(0)}%',
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(width: 18),

                  Expanded(
                    child: Column(
                      crossAxisAlignment:
                          CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Berat: ${device.weightKg.toStringAsFixed(1)} kg',
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Ketinggian: ${device.heightCm.toStringAsFixed(1)} cm',
                        ),
                        const SizedBox(height: 7),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 9,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: _statusColor.withValues(
                              alpha: 0.12,
                            ),
                            borderRadius:
                                BorderRadius.circular(20),
                          ),
                          child: Text(
                            device.statusLabel,
                            style: TextStyle(
                              color: _statusColor,
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 10),

              Row(
                children: [
                  Icon(
                    device.online
                        ? Icons.wifi
                        : Icons.wifi_off,
                    size: 14,
                    color: device.online
                        ? Colors.green
                        : Colors.red,
                  ),
                  const SizedBox(width: 5),
                  Text(
                    device.online ? 'Online' : 'Offline',
                    style: TextStyle(
                      color: Colors.grey.shade600,
                      fontSize: 11,
                    ),
                  ),
                  const Spacer(),
                  const Text(
                    'Lihat detail',
                    style: TextStyle(
                      color: Colors.green,
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
