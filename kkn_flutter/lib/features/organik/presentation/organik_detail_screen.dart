
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../data/organik_data.dart';
import 'package:provider/provider.dart';

import '../../../core/widgets/monitoring_feedback.dart';
import '../../../core/widgets/organic_monitoring_card.dart';
import '../../../models/organic_model.dart';
import '../../../providers/monitoring_provider.dart';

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
