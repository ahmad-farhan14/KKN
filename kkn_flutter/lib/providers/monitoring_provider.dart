import 'dart:async';

import 'package:flutter/material.dart';

import '../features/anorganik/data/anorganik_data.dart';
import '../models/organic_model.dart';
import '../services/api_service.dart';

class MonitoringProvider with ChangeNotifier {
  MonitoringProvider(this._apiService);

  final ApiService _apiService;
  List<OrganicMonitoring> _organicList = [];
  List<InorganicRecord> _inorganicList = [];
  bool _isLoading = false;
  bool _disposed = false;
  String? _errorMessage;
  String? _inorganicErrorMessage;
  Timer? _pollingTimer;
  Future<void>? _activeFetch;

  List<OrganicMonitoring> get organicDevices => _organicList;
  List<OrganicMonitoring> get organicList => organicDevices;
  List<InorganicRecord> get inorganicRecords => _inorganicList;

  OrganicMonitoring? get latestOrganic {
    if (_organicList.isEmpty) return null;
    return _organicList.reduce(
      (latest, reading) =>
          reading.recordedAt.isAfter(latest.recordedAt) ? reading : latest,
    );
  }

  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  String? get inorganicErrorMessage => _inorganicErrorMessage;

  Future<void> fetchAllData({bool silent = false}) {
    final activeFetch = _activeFetch;
    if (activeFetch != null) {
      if (!silent && !_isLoading) {
        _isLoading = true;
        _errorMessage = null;
        _notifyListeners();
      }
      return activeFetch;
    }

    if (!silent) {
      _isLoading = true;
      _errorMessage = null;
      _inorganicErrorMessage = null;
      _notifyListeners();
    }

    final fetch = _fetchAllData();
    _activeFetch = fetch;
    return fetch.whenComplete(() {
      if (identical(_activeFetch, fetch)) {
        _activeFetch = null;
      }
    });
  }

  Future<void> _fetchAllData() async {
    try {
      final results = await Future.wait([
        _apiService.getOrganicMonitoring().then<Object?>(
              (data) => data,
              onError: (e) => e,
            ),
        _apiService.getInorganicRecords().then<Object?>(
              (data) => data,
              onError: (e) => e,
            ),
      ]);

      final organicResult = results[0];
      if (organicResult is List<OrganicMonitoring>) {
        _organicList = organicResult;
        _errorMessage = null;
      } else {
        _errorMessage =
            organicResult.toString().replaceFirst('Exception: ', '');
      }

      final inorganicResult = results[1];
      if (inorganicResult is List<InorganicRecord>) {
        _inorganicList = inorganicResult;
        _inorganicErrorMessage = null;
      } else {
        _inorganicErrorMessage =
            inorganicResult.toString().replaceFirst('Exception: ', '');
      }
    } finally {
      _isLoading = false;
      _notifyListeners();
    }
  }

  /// Fetch khusus data anorganik saat user mengubah filter kategori/tanggal.
  Future<void> fetchInorganicRecords({
    String? category,
    String? startDate,
    String? endDate,
  }) async {
    _isLoading = true;
    _inorganicErrorMessage = null;
    _notifyListeners();

    try {
      _inorganicList = await _apiService.getInorganicRecords(
        category: category,
        startDate: startDate,
        endDate: endDate,
      );
    } catch (e) {
      _inorganicErrorMessage = e.toString().replaceFirst('Exception: ', '');
    } finally {
      _isLoading = false;
      _notifyListeners();
    }
  }

  void startRealTimeSync({Duration interval = const Duration(seconds: 5)}) {
    fetchAllData();
    _pollingTimer?.cancel();
    _pollingTimer = Timer.periodic(interval, (_) => fetchAllData(silent: true));
  }

  void stopRealTimeSync() {
    _pollingTimer?.cancel();
  }

  @override
  void dispose() {
    _disposed = true;
    _pollingTimer?.cancel();
    super.dispose();
  }

  void _notifyListeners() {
    if (!_disposed) notifyListeners();
  }
}
