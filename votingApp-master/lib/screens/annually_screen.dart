import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

class Annually extends StatefulWidget {
  static const String route = '/Annually';

  @override
  State<Annually> createState() => _AnnuallyState();
}

class _AnnuallyState extends State<Annually> {
  late final WebViewController _controller;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..loadRequest(
        Uri.parse('https://buy.stripe.com/7sI15pdes20D9uE9AC'),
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
          "Annuale",
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
      ),
      body: WebViewWidget(controller: _controller),
    );
  }
}
