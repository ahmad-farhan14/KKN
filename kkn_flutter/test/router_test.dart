import 'package:flutter_test/flutter_test.dart';
import 'package:komposter_pintar/app.dart';

void main() {
  testWidgets('bottom navigation berpindah antar tab', (tester) async {
    await tester.pumpWidget(const KomposterPintarApp());
    await tester.pumpAndSettle();

    expect(find.text('Monitoring Organik'), findsWidgets);

    await tester.tap(find.text('Anorganik').last);
    await tester.pumpAndSettle();
    expect(find.text('Monitoring Anorganik'), findsWidgets);

    await tester.tap(find.text('Peta').last);
    await tester.pumpAndSettle();
    expect(find.text('Peta Lokasi'), findsWidgets);
  });
}
