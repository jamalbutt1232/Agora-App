import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

class MonthlyScreen extends StatefulWidget {
  static const String route = '/monthlyScreen';

  @override
  State<MonthlyScreen> createState() => _MonthlyScreenState();
}

class _MonthlyScreenState extends State<MonthlyScreen> {
  late final WebViewController _controller;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..loadRequest(
        Uri.parse('https://buy.stripe.com/28obK34HW8p1fT2145'),
      );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(10),
                bottomRight: Radius.circular(10))),
        centerTitle: true,
        title: Text(
          "Mensile",
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
      ),
      body: WebViewWidget(controller: _controller),
    );
  }
}
