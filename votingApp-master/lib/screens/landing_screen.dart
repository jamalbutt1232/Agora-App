import 'package:flutter/material.dart';

import './login_screen.dart';
import './signup_screen.dart';

class LandingScreen extends StatelessWidget {
  static const String route = '/LandingScreen';
  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    return Scaffold(
      body: SingleChildScrollView(
        child: Column(
          children: <Widget>[
            Padding(
              padding: const EdgeInsets.only(
                  top: 50.0, bottom: 50, left: 8, right: 8),
              child: Center(
                child: Container(
                  width:
                      mediaQuery.size.width > 400 ? 400 : mediaQuery.size.width,
                  child: Image.asset(
                    'assets/images/logo-icon.png',
                    fit: BoxFit.cover,
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(15.0),
              child: Text(
                'ANCHE CHI NON URLA PENSA',
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey[700],
                ),
                softWrap: true,
                textAlign: TextAlign.center,
                overflow: TextOverflow.fade,
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(15.0),
              child: Text(
                'AGORApp\'',
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 30,
                  fontWeight: FontWeight.bold,
                  color: Theme.of(context).primaryColor,
                ),
                softWrap: true,
                textAlign: TextAlign.center,
                overflow: TextOverflow.fade,
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(15.0),
              child: Text(
                'ESPRIMI LA TUA OPINIONE',
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey[700],
                ),
                softWrap: true,
                textAlign: TextAlign.center,
                overflow: TextOverflow.fade,
              ),
            ),
            Padding(
              padding: const EdgeInsets.only(
                  left: 15.0, right: 15, bottom: 15, top: 30),
              child: FloatingActionButton.extended(
                heroTag: "loginBtn",
                backgroundColor: Colors.white,
                onPressed: () {
                  Navigator.of(context).pushNamed(LoginScreen.route);
                },
                label: Padding(
                  padding: const EdgeInsets.only(left: 5, right: 5),
                  child: Text(
                    "Login al tuo account",
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      color: Colors.black,
                    ),
                  ),
                ),
                icon: Icon(Icons.exit_to_app,
                    color: Theme.of(context).primaryColor),
              ),
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: <Widget>[
                Container(
                  height: 2,
                  width: mediaQuery.size.width / 3.5 > 200
                      ? 200
                      : mediaQuery.size.width / 3.5,
                  color: Colors.grey[400],
                ),
                Padding(
                  padding: const EdgeInsets.all(8.0),
                  child: Text(
                    "oppure",
                    style: TextStyle(
                      fontFamily: 'OpenSans',
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                      color: Colors.grey[700],
                    ),
                  ),
                ),
                Container(
                  height: 2,
                  width: mediaQuery.size.width / 3.5 > 200
                      ? 200
                      : mediaQuery.size.width / 3.5,
                  color: Colors.grey[400],
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.all(15.0),
              child: FloatingActionButton.extended(
                heroTag: "signupBtn",
                onPressed: () {
                  Navigator.of(context).pushNamed(SignupScreen.route);
                },
                label: Padding(
                  padding: const EdgeInsets.only(left: 20, right: 20),
                  child: Text(
                    "Crea account",
                    style: TextStyle(fontWeight: FontWeight.bold),
                  ),
                ),
                icon: Icon(Icons.add_circle),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
