/// Data model for an inorganic waste weighing record.
class InorganicRecord {
  const InorganicRecord({
    required this.id,
    required this.timestampLabel,
    required this.location,
    required this.category,
    required this.officer,
    required this.weightKg,
    required this.heightCm,
  });

  final String id;
  final String timestampLabel;
  final String location;
  final String category;
  final String officer;
  final double weightKg;
  final int heightCm;
}

/// Monthly summary and daily chart data for inorganic monitoring.
class InorganicMonthData {
  const InorganicMonthData({
    required this.monthLabel,
    required this.todayWeightKg,
    required this.dailyAverageKg,
    required this.monthlyTotalKg,
    required this.monthlyAverageKg,
    required this.dailyWeights,
    required this.dailyLabels,
    required this.records,
  });

  final String monthLabel;
  final double todayWeightKg;
  final double dailyAverageKg;
  final double monthlyTotalKg;
  final double monthlyAverageKg;
  final List<double> dailyWeights;
  final List<String> dailyLabels;
  final List<InorganicRecord> records;
}

/// Sample dataset for Monitoring Anorganik (wireframe 04).
class InorganicRepository {
  InorganicRepository._();

  static const List<String> filterOptions = [
    'Semua',
    'Bank Sampah KKN',
    'Tempat Penampungan',
    'Plastik',
    'Kertas',
    'Logam',
  ];

  static final List<InorganicMonthData> months = [
    const InorganicMonthData(
      monthLabel: 'Okt 2026',
      todayWeightKg: 8.4,
      dailyAverageKg: 7.9,
      monthlyTotalKg: 174,
      monthlyAverageKg: 195,
      dailyWeights: [5.2, 8.0, 6.4, 9.1, 7.5, 10.2, 6.8, 8.9, 7.2, 9.5],
      dailyLabels: ['1', '4', '7', '10', '13', '16', '19', '22', '25', '28'],
      records: [
        InorganicRecord(
          id: 'okt-1',
          timestampLabel: '28 Okt 2026 · 09:15',
          location: 'Bank Sampah KKN',
          category: 'Plastik',
          officer: 'Petugas B',
          weightKg: 8.4,
          heightCm: 48,
        ),
        InorganicRecord(
          id: 'okt-2',
          timestampLabel: '25 Okt 2026 · 14:20',
          location: 'Tempat Penampungan',
          category: 'Kertas',
          officer: 'Petugas A',
          weightKg: 7.2,
          heightCm: 41,
        ),
        InorganicRecord(
          id: 'okt-3',
          timestampLabel: '22 Okt 2026 · 10:05',
          location: 'Bank Sampah KKN',
          category: 'Logam',
          officer: 'Petugas C',
          weightKg: 8.9,
          heightCm: 52,
        ),
      ],
    ),
    const InorganicMonthData(
      monthLabel: 'Nov 2026',
      todayWeightKg: 10.2,
      dailyAverageKg: 8.6,
      monthlyTotalKg: 188,
      monthlyAverageKg: 202,
      dailyWeights: [6.0, 9.4, 7.8, 11.0, 8.5, 9.8, 7.1, 10.4, 8.8, 10.2],
      dailyLabels: ['1', '4', '7', '10', '13', '16', '19', '22', '25', '28'],
      records: [
        InorganicRecord(
          id: 'nov-1',
          timestampLabel: '28 Nov 2026 · 08:45',
          location: 'Bank Sampah KKN',
          category: 'Plastik',
          officer: 'Petugas A',
          weightKg: 10.2,
          heightCm: 58,
        ),
        InorganicRecord(
          id: 'nov-2',
          timestampLabel: '25 Nov 2026 · 13:10',
          location: 'Tempat Penampungan',
          category: 'Kertas',
          officer: 'Petugas B',
          weightKg: 8.8,
          heightCm: 49,
        ),
        InorganicRecord(
          id: 'nov-3',
          timestampLabel: '22 Nov 2026 · 09:30',
          location: 'Bank Sampah KKN',
          category: 'Logam',
          officer: 'Petugas A',
          weightKg: 10.4,
          heightCm: 60,
        ),
      ],
    ),
    const InorganicMonthData(
      monthLabel: 'Des 2026',
      todayWeightKg: 12.5,
      dailyAverageKg: 9.8,
      monthlyTotalKg: 196,
      monthlyAverageKg: 210,
      dailyWeights: [4.2, 9.6, 7.5, 5.4, 11.8, 10.0, 7.2, 5.0, 11.2, 12.5],
      dailyLabels: ['2', '4', '6', '8', '10', '12', '14', '16', '18', '20'],
      records: [
        InorganicRecord(
          id: 'des-1',
          timestampLabel: '14 Des 2026 · 08:30',
          location: 'Bank Sampah KKN',
          category: 'Plastik',
          officer: 'Petugas A',
          weightKg: 12.5,
          heightCm: 68,
        ),
        InorganicRecord(
          id: 'des-2',
          timestampLabel: '13 Des 2026 · 15:45',
          location: 'Tempat Penampungan',
          category: 'Kertas',
          officer: 'Petugas B',
          weightKg: 11.2,
          heightCm: 62,
        ),
        InorganicRecord(
          id: 'des-3',
          timestampLabel: '12 Des 2026 · 09:10',
          location: 'Bank Sampah KKN',
          category: 'Logam',
          officer: 'Petugas A',
          weightKg: 10.0,
          heightCm: 55,
        ),
        InorganicRecord(
          id: 'des-4',
          timestampLabel: '10 Des 2026 · 11:20',
          location: 'Tempat Penampungan',
          category: 'Plastik',
          officer: 'Petugas C',
          weightKg: 11.8,
          heightCm: 64,
        ),
      ],
    ),
  ];
}
