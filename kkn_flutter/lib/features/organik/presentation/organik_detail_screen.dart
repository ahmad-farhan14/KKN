
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../data/organik_data.dart';

class OrganikDetailScreen extends StatefulWidget {
  const OrganikDetailScreen({
    super.key,
    required this.deviceCode,
  });

  final String deviceCode;

  @override
  State<OrganikDetailScreen> createState() =>
      _OrganikDetailScreenState();
}

class _OrganikDetailScreenState extends State<OrganikDetailScreen> {
  String _selectedPeriod = '24 jam';

  static const Color green = Color(0xFF39834B);
  static const Color background = Color(0xFFF8FAF0);

  // Ambil perangkat berdasarkan kode yang dipilih.
  OrganikDevice? get device {
    return OrganikData.findByCode(widget.deviceCode);
  }

  String _formatNumber(double value) {
    return value.toStringAsFixed(1).replaceAll('.', ',');
  }

  String _formatStatus(String status) {
    switch (status) {
      case 'penuh':
        return 'Penuh';
      case 'hampir_penuh':
        return 'Hampir Penuh';
      case 'kosong':
        return 'Kosong';
      default:
        return 'Tersedia';
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'penuh':
        return Colors.red;
      case 'hampir_penuh':
        return Colors.orange;
      case 'kosong':
        return Colors.grey;
      default:
        return green;
    }
  }

  List<double> get _capacityData {
    switch (_selectedPeriod) {
      case '7 hari':
        return [45, 50, 48, 55, 62, 68, 75];
      case '30 hari':
        return [25, 30, 35, 38, 45, 52, 60, 75];
      default:
        return [35, 42, 40, 50, 48, 65, 70, 75];
    }
  }

  List<double> get _weightData {
    switch (_selectedPeriod) {
      case '7 hari':
        return [5, 7, 6, 8, 9, 10, 12.5];
      case '30 hari':
        return [3, 4, 5, 6, 7, 9, 11, 12.5];
      default:
        return [4, 5, 4.5, 7, 8, 9, 11, 12.5];
    }
  }

  @override
  Widget build(BuildContext context) {
    final selectedDevice = device;

    if (selectedDevice == null) {
      return Scaffold(
        backgroundColor: background,
        appBar: AppBar(
          backgroundColor: background,
          title: const Text('Detail Perangkat'),
        ),
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.devices_other,
                size: 50,
                color: Colors.grey,
              ),
              const SizedBox(height: 12),
              const Text('Perangkat tidak ditemukan'),
              const SizedBox(height: 12),
              Text(widget.deviceCode),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => context.pop(),
                child: const Text('Kembali'),
              ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: background,
      appBar: AppBar(
        backgroundColor: background,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
        title: Text(
          selectedDevice.name,
          style: const TextStyle(
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        children: [
          _buildDeviceHeader(selectedDevice),

          const SizedBox(height: 16),

          _buildMainStatus(selectedDevice),

          const SizedBox(height: 20),

          const Text(
            'Rentang Waktu',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),

          const SizedBox(height: 10),

          Row(
            children: ['24 jam', '7 hari', '30 hari'].map((period) {
              final selected = _selectedPeriod == period;

              return Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(right: 7),
                  child: ChoiceChip(
                    label: Center(child: Text(period)),
                    selected: selected,
                    onSelected: (_) {
                      setState(() {
                        _selectedPeriod = period;
                      });
                    },
                    selectedColor: const Color(0xFFD9EBD5),
                    backgroundColor: Colors.white,
                  ),
                ),
              );
            }).toList(),
          ),

          const SizedBox(height: 22),

          _buildChartCard(
            title: 'Grafik Kapasitas (%)',
            child: _LineChart(values: _capacityData),
          ),

          const SizedBox(height: 16),

          _buildChartCard(
            title: 'Grafik Berat (kg)',
            child: _BarChart(values: _weightData),
          ),

          const SizedBox(height: 20),

          const Text(
            'Lokasi Titik',
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.bold,
            ),
          ),

          const SizedBox(height: 10),

          _buildMap(selectedDevice),

          const SizedBox(height: 18),

          OutlinedButton.icon(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text(
                    'Fitur log lengkap belum dihubungkan.',
                  ),
                ),
              );
            },
            icon: const Icon(Icons.receipt_long),
            label: const Text('Lihat log lengkap'),
            style: OutlinedButton.styleFrom(
              foregroundColor: green,
              side: const BorderSide(color: green),
              padding: const EdgeInsets.symmetric(vertical: 15),
            ),
          ),
        ],
      ),
    );
  }

  // HEADER PERANGKAT
  Widget _buildDeviceHeader(OrganikDevice device) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: const Color(0xFFDCE8D7),
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: const Color(0xFFEAF3E7),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(
              Icons.delete_outline,
              color: green,
              size: 28,
            ),
          ),

          const SizedBox(width: 12),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  device.deviceCode,
                  style: const TextStyle(
                    fontSize: 12,
                    color: Colors.grey,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  device.name,
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 16,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  device.locationDetail ?? device.sourceLabel,
                  style: const TextStyle(
                    fontSize: 11,
                    color: Colors.grey,
                  ),
                ),
              ],
            ),
          ),

          Icon(
            Icons.circle,
            size: 10,
            color: device.online ? green : Colors.red,
          ),
        ],
      ),
    );
  }

  // STATUS DAN KAPASITAS
  Widget _buildMainStatus(OrganikDevice device) {
    final capacity = device.capacityPercent / 100;
    final status = device.capacityStatus;
    final statusColor = _statusColor(status);

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: const Color(0xFFDCE8D7),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'STATUS KAPASITAS',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.bold,
              letterSpacing: 0.7,
              color: Colors.grey,
            ),
          ),

          const SizedBox(height: 20),

          Center(
            child: SizedBox(
              width: 155,
              height: 155,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  SizedBox.expand(
                    child: CircularProgressIndicator(
                      value: capacity,
                      strokeWidth: 15,
                      backgroundColor: const Color(0xFFE8EDE6),
                      valueColor: AlwaysStoppedAnimation(
                        statusColor,
                      ),
                    ),
                  ),

                  Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        '${_formatNumber(device.capacityPercent)}%',
                        style: const TextStyle(
                          fontSize: 32,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const Text(
                        'Kapasitas',
                        style: TextStyle(
                          color: Colors.grey,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 22),

          Row(
            children: [
              Expanded(
                child: _infoItem(
                  'Berat',
                  '${_formatNumber(device.weightKg)} kg',
                ),
              ),
              Expanded(
                child: _infoItem(
                  'Ketinggian',
                  '${_formatNumber(device.heightCm)} cm',
                ),
              ),
            ],
          ),

          const Divider(height: 26),

          Row(
            children: [
              Expanded(
                child: _infoItem(
                  'Status',
                  _formatStatus(status),
                  valueColor: statusColor,
                ),
              ),
              Expanded(
                child: _infoItem(
                  'Sumber',
                  device.sourceLabel,
                ),
              ),
            ],
          ),

          const Divider(height: 26),

          Row(
            children: [
              Expanded(
                child: _infoItem(
                  'Suhu Kompos',
                  '${_formatNumber(device.compostTemp)} °C',
                ),
              ),
              Expanded(
                child: _infoItem(
                  'Suhu Lingkungan',
                  device.ambientTemp == null
                      ? '-'
                      : '${_formatNumber(device.ambientTemp!)} °C',
                ),
              ),
            ],
          ),

          const Divider(height: 26),

          Row(
            children: [
              Expanded(
                child: _infoItem(
                  'Kelembapan',
                  '${_formatNumber(device.moisture)}%',
                ),
              ),
              Expanded(
                child: _infoItem(
                  'Gas',
                  '${device.gasPpm.toStringAsFixed(0)} ppm',
                ),
              ),
            ],
          ),

          const Divider(height: 26),

          Row(
            children: [
              Expanded(
                child: _infoItem(
                  'Kipas',
                  device.fanOn ? 'Aktif' : 'Tidak Aktif',
                ),
              ),
              Expanded(
                child: _infoItem(
                  'Pompa',
                  device.pumpOn ? 'Aktif' : 'Tidak Aktif',
                ),
              ),
            ],
          ),

          if (device.batchName != null) ...[
            const Divider(height: 26),
            _infoItem('Batch Kompos', device.batchName!),
            const SizedBox(height: 12),
            _infoItem('Usia Batch', '${device.batchDay} hari'),
          ],

          if (device.lastRecordedBy != null) ...[
            const Divider(height: 26),
            _infoItem(
              'Petugas',
              device.lastRecordedBy!,
            ),
          ],

          if (device.notes != null) ...[
            const SizedBox(height: 12),
            _infoItem('Catatan', device.notes!),
          ],

          const SizedBox(height: 14),

          Row(
            children: [
              Icon(
                Icons.circle,
                size: 9,
                color: device.online ? green : Colors.red,
              ),
              const SizedBox(width: 7),
              Text(
                device.online ? 'Perangkat Online' : 'Perangkat Offline',
                style: const TextStyle(
                  fontSize: 12,
                  color: Colors.grey,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _infoItem(
    String title,
    String value, {
    Color? valueColor,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(
            fontSize: 12,
            color: Colors.grey,
          ),
        ),
        const SizedBox(height: 5),
        Text(
          value,
          style: TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 14,
            color: valueColor,
          ),
        ),
      ],
    );
  }

  // KARTU GRAFIK
  Widget _buildChartCard({
    required String title,
    required Widget child,
  }) {
    return Container(
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: const Color(0xFFDCE8D7),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 18),
          SizedBox(
            height: 175,
            child: child,
          ),
        ],
      ),
    );
  }

  // PETA SESUAI PERANGKAT
  Widget _buildMap(OrganikDevice device) {
    final isPenampungan =
        device.sourceType == 'tempat_penampungan';

    return Container(
      height: 175,
      decoration: BoxDecoration(
        color: const Color(0xFFE5EBDD),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: const Color(0xFFDCE8D7),
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Positioned(
            left: -25,
            top: 65,
            child: Transform.rotate(
              angle: -0.3,
              child: Container(
                width: 420,
                height: 17,
                color: Colors.white,
              ),
            ),
          ),

          Positioned(
            left: 110,
            top: -20,
            child: Transform.rotate(
              angle: 0.7,
              child: Container(
                width: 15,
                height: 250,
                color: Colors.white,
              ),
            ),
          ),

          Positioned(
            left: 35,
            top: 20,
            child: Text(
              isPenampungan
                  ? 'BLOK ${device.bayBlock ?? "-"}'
                  : 'LINGKUNGAN WARGA',
              style: const TextStyle(
                color: Color(0xFF789078),
                fontSize: 11,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),

          Center(
            child: Icon(
              Icons.location_on,
              color: green,
              size: 43,
            ),
          ),

          Positioned(
            left: 8,
            right: 8,
            bottom: 8,
            child: Text(
              device.locationDetail ?? device.deviceCode,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// GRAFIK GARIS
class _LineChart extends StatelessWidget {
  final List<double> values;

  const _LineChart({
    required this.values,
  });

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      painter: _LinePainter(values),
      child: const SizedBox.expand(),
    );
  }
}

class _LinePainter extends CustomPainter {
  final List<double> values;

  _LinePainter(this.values);

  @override
  void paint(Canvas canvas, Size size) {
    final gridPaint = Paint()
      ..color = Colors.grey.shade200
      ..strokeWidth = 1;

    final linePaint = Paint()
      ..color = const Color(0xFF39834B)
      ..strokeWidth = 3
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;

    final dotPaint = Paint()
      ..color = const Color(0xFF39834B);

    const left = 30.0;
    const top = 12.0;
    const bottom = 22.0;

    final width = size.width - left - 8;
    final height = size.height - top - bottom;

    for (int i = 0; i < 5; i++) {
      final y = top + height * i / 4;
      canvas.drawLine(
        Offset(left, y),
        Offset(size.width, y),
        gridPaint,
      );
    }

    if (values.isEmpty) return;

    final path = Path();

    for (int i = 0; i < values.length; i++) {
      final x = values.length == 1
          ? left
          : left + width * i / (values.length - 1);

      final y = top + height * (1 - values[i] / 100);

      if (i == 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
      }
    }

    canvas.drawPath(path, linePaint);

    for (int i = 0; i < values.length; i++) {
      final x = values.length == 1
          ? left
          : left + width * i / (values.length - 1);

      final y = top + height * (1 - values[i] / 100);

      canvas.drawCircle(
        Offset(x, y),
        4,
        dotPaint,
      );
    }

    final textPainter = TextPainter(
      text: const TextSpan(
        text: '100%\n75%\n50%\n25%\n0%',
        style: TextStyle(
          fontSize: 9,
          color: Colors.grey,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();

    textPainter.paint(canvas, const Offset(0, 0));
  }

  @override
  bool shouldRepaint(covariant _LinePainter oldDelegate) {
    return oldDelegate.values != values;
  }
}

// GRAFIK BATANG
class _BarChart extends StatelessWidget {
  final List<double> values;

  const _BarChart({
    required this.values,
  });

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      painter: _BarPainter(values),
      child: const SizedBox.expand(),
    );
  }
}

class _BarPainter extends CustomPainter {
  final List<double> values;

  _BarPainter(this.values);

  @override
  void paint(Canvas canvas, Size size) {
    final gridPaint = Paint()
      ..color = Colors.grey.shade200
      ..strokeWidth = 1;

    final barPaint = Paint()
      ..color = const Color(0xFF72A979);

    const left = 15.0;
    const top = 12.0;
    const bottom = 15.0;

    final chartWidth = size.width - left - 8;
    final chartHeight = size.height - top - bottom;

    if (values.isEmpty) return;

    const gap = 7.0;

    final barWidth =
        (chartWidth - gap * (values.length - 1)) / values.length;

    for (int i = 0; i < 4; i++) {
      final y = top + chartHeight * i / 3;

      canvas.drawLine(
        Offset(left, y),
        Offset(size.width, y),
        gridPaint,
      );
    }

    for (int i = 0; i < values.length; i++) {
      final x = left + i * (barWidth + gap);
      final height = chartHeight * values[i] / 20;

      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(
            x,
            top + chartHeight - height,
            barWidth,
            height,
          ),
          const Radius.circular(4),
        ),
        barPaint,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _BarPainter oldDelegate) {
    return oldDelegate.values != values;
  }
}
