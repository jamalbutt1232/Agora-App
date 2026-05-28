import 'package:flutter/material.dart';


class SplashScreen extends StatefulWidget {
  static const String route = '/SplashScreen';

  @override
  _SplashScreenState createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
//    new Future.delayed(const Duration(seconds: 2), () {
    //    Navigator.pushReplacementNamed(context, LandingScreen.route);
    //});
    super.initState();
  }

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    return Scaffold(
      body: Center(
        child: Container(
          width: mediaQuery.size.width > 400 ? 400 : mediaQuery.size.width,
          height: mediaQuery.size.width > 400 ? 400 : mediaQuery.size.width,
          child: Image.asset(
            'assets/images/logo12.png',
            fit: BoxFit.cover,
          ),
        ),
      ),
    );
  }
}
