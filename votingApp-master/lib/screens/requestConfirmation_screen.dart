import 'package:flutter/material.dart';

import 'profile.dart';
import '../screens/requestForm_screen.dart';

class FormConfirmation extends StatelessWidget {
  static const String route = '/FormConfirmation';
  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);

    return Scaffold(
      appBar: AppBar(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(10),
                bottomRight: Radius.circular(10))),
        actions: <Widget>[
          IconButton(
            icon: const Icon(
              Icons.person,
              size: 35,
              color: Colors.white,
            ),
            onPressed: () {
              // show the dialog
              Navigator.pushNamed(context, PerrsonProfile.route);
            },
          )
        ],
        centerTitle: true,
        title: Text(
          "AGORApp",
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
      ),
      body: SingleChildScrollView(
        child: Column(
          children: <Widget>[
            Container(
              margin: EdgeInsets.only(
                  top: mediaQuery.size.width < mediaQuery.size.height
                      ? mediaQuery.size.width / 3
                      : mediaQuery.size.height / 3),
              padding: const EdgeInsets.only(left: 15.0, right: 15),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: Text(
                      "Non trovi un politico?",
                      style: TextStyle(
                        fontFamily: 'OpenSans',
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                      ),
                      textAlign: TextAlign.center,
                      overflow: TextOverflow.fade,
                      softWrap: true,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: Text(
                      "Compila il modulo di richiesta. Inseriremo il politico quanto prima, dopo averne accertato l'identità.",
                      style: TextStyle(
                        fontFamily: 'OpenSans',
                        fontSize: 18,
                      ),
                      textAlign: TextAlign.center,
                      overflow: TextOverflow.fade,
                      softWrap: true,
                    ),
                  ),
                  Container(
                    margin: EdgeInsets.only(
                        bottom: 40, top: 20, left: 13, right: 13),
                    child: FloatingActionButton.extended(
                      onPressed: () {
                        Navigator.of(context)
                            .pushNamed(RequestFormScreen.route);
                      },
                      label: Text(
                        "Compila la richiesta",
                        style: TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                ],
              ),
            )
          ],
        ),
      ),
    );
  }
}
