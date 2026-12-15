import 'dart:async';

import 'package:flutter/material.dart';

import '../models/organic_model.dart';
import '../services/api_service.dart';

class MonitoringProvider with ChangeNotifier {
  MonitoringProvider(this._apiService);

  final ApiService _apiService;
  List<OrganicMonitoring> _organicList = [];
  bool _isLoading = false;
  bool _isFetching = false;
  bool _disposed = false;
  String? _errorMessage;
  Timer? _pollingTimer;

  List<OrganicMonitoring> get organicList => _organicList;
  OrganicMonitoring? get latestOrganic {
    if (_organicList.isEmpty) return null;
    return _organicList.reduce(
      (latest, reading) =>
          reading.recordedAt.isAfter(latest.recordedAt) ? reading : latest,
    );
  }

  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  Future<void> fetchAllData({bool silent = false}) async {
    if (_isFetching) return;
    _isFetching = true;

    if (!silent) {
      _isLoading = true;
      _errorMessage = null;
      _notifyListeners();
    }

    try {
      _organicList = await _apiService.getOrganicMonitoring();
      _errorMessage = null;
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
    } finally {
      _isFetching = false;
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
