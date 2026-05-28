import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

class Biannually extends StatefulWidget {
  static const String route = '/Biannually';

  @override
  State<Biannually> createState() => _BiannuallyState();
}

class _BiannuallyState extends State<Biannually> {
  late final WebViewController _controller;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..loadRequest(
        Uri.parse('https://buy.stripe.com/00g9BVcao7kXgX6144'),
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
          "Semestralmente",
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
      ),
      body: WebViewWidget(controller: _controller),
    );
  }
}
