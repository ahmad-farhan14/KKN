import 'package:flutter/widgets.dart';

/// Breakpoint helpers untuk layout responsif lintas ukuran layar smartphone
/// (sampai tablet kecil). Nilai mengikuti Material 3 window size classes,
/// disederhanakan: compact (HP biasa), medium (HP besar / tablet kecil),
/// expanded (tablet).
enum ScreenSize { compact, medium, expanded }

ScreenSize screenSizeOf(BuildContext context) {
  final w = MediaQuery.sizeOf(context).width;
  if (w < 600) return ScreenSize.compact;
  if (w < 840) return ScreenSize.medium;
  return ScreenSize.expanded;
}

/// Padding horizontal standar per ukuran layar.
double hPaddingOf(BuildContext context) {
  switch (screenSizeOf(context)) {
    case ScreenSize.compact:
      return 16;
    case ScreenSize.medium:
      return 20;
    case ScreenSize.expanded:
      return 28;
  }
}

/// Lebar maksimum "card" (mis. bottom sheet konten) agar tidak terlalu
/// lebar di tablet.
double maxContentWidthOf(BuildContext context) {
  switch (screenSizeOf(context)) {
    case ScreenSize.compact:
      return double.infinity;
    case ScreenSize.medium:
      return 560;
    case ScreenSize.expanded:
      return 680;
  }
}
