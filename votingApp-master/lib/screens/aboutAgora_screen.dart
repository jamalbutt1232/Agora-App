import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../dummy_data.dart';

class AboutAgora extends StatelessWidget {
  static const String route = '/aboutAgora';

  Future<void> _launchEmail() async {
    final uri = Uri(
      scheme: 'mailto',
      path: 'agorapp.info@gmail.com',
      queryParameters: {'subject': 'Agora Info'},
    );
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    return Scaffold(
      appBar: AppBar(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(10),
                bottomRight: Radius.circular(10))),
        centerTitle: true,
        title: Text(
          "Su AGORApp",
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
      ),
      body: SingleChildScrollView(
        child: Column(
          children: <Widget>[
            Container(
              margin: EdgeInsets.only(left: 30, right: 30, top: 30, bottom: 15),
              child: Text(
                "In Italia circa 130.000 persone si occupano di politica, di queste fanno parte dal Presidente della Repubblica al Consigliere Comunale di un piccolo borgo.\nUn tempo i politici si esprimevano nelle piazze esponendosi direttamente al consenso o dissenso popolare: non vi era alcun distacco fra uomo politico e comune cittadino. Nella Agorà, ovvero la piazza, il cittadino greco prendeva parte alla vita politica della propria città, qui si tenevano i comizi ed i processi nei quali i cittadini formavano la giuria. Oggi invece il politico si mostra in televisione o sui social; trincerato dietro a uno schermo la distanza cittadino politico si è fatta incolmabile.\nAgorà si propone di far partecipare attivamente alla vita politica il comune cittadino in forma civile ed educata in due modi:",
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 15,
                  color: Theme.of(context).primaryColor,
                ),
              ),
            ),
            for (var item in infoStrings)
              Padding(
                padding: const EdgeInsets.all(10.0),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Container(
                      margin: EdgeInsets.only(top: 11),
                      height: 20,
                      width: 20,
                      child: Image.asset(
                        'assets/images/diamond.png',
                        fit: BoxFit.cover,
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: Container(
                        width: mediaQuery.size.width - 80,
                        child: Text(
                          item,
                          style: TextStyle(
                            fontFamily: 'OpenSans',
                            fontSize: 15,
                          ),
                          softWrap: true,
                          overflow: TextOverflow.fade,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            Padding(
              padding: const EdgeInsets.all(10.0),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Container(
                    margin: EdgeInsets.only(top: 11),
                    height: 20,
                    width: 20,
                    child: Image.asset(
                      'assets/images/diamond.png',
                      fit: BoxFit.cover,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: Container(
                      width: mediaQuery.size.width - 80,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            "Per informazioni contattare",
                            style: TextStyle(
                              fontFamily: 'OpenSans',
                              fontSize: 15,
                            ),
                            softWrap: true,
                            overflow: TextOverflow.fade,
                          ),
                          InkWell(
                            onTap: () async {
                              await _launchEmail();
                            },
                            child: Text(
                              "agorapp.info@gmail.com",
                              style: TextStyle(
                                fontFamily: 'OpenSans',
                                fontSize: 15,
                                color: Colors.blue,
                              ),
                              softWrap: true,
                              overflow: TextOverflow.fade,
                            ),
                          ),
                        ],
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
