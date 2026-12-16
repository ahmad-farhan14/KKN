import 'package:flutter/material.dart';

enum CapacityStatus { kosong, tersedia, hampirPenuh, penuh }

CapacityStatus statusFromPercent(double percent) {
  if (percent >= 90) return CapacityStatus.penuh;
  if (percent >= 65) return CapacityStatus.hampirPenuh;
  if (percent <= 0.5) return CapacityStatus.kosong;
  return CapacityStatus.tersedia;
}

String statusLabel(CapacityStatus status) {
  switch (status) {
    case CapacityStatus.penuh:
      return 'Penuh';
    case CapacityStatus.hampirPenuh:
      return 'Hampir Penuh';
    case CapacityStatus.tersedia:
      return 'Tersedia';
    case CapacityStatus.kosong:
      return 'Kosong';
  }
}

Color capacityStatusColor(CapacityStatus? status, ColorScheme colors) {
  switch (status) {
    case CapacityStatus.penuh:
      return colors.error;
    case CapacityStatus.hampirPenuh:
      return colors.tertiary;
    case CapacityStatus.tersedia:
      return colors.primary;
    case CapacityStatus.kosong:
      return colors.outline;
    case null:
      return colors.onSurface;
  }
}
