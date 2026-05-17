import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'edit_profile_screen.dart';
import '../dummy_data.dart';
import '../providers/auth.dart';

class PerrsonProfile extends StatelessWidget {
  static const String route = '/Profile';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
        appBar: AppBar(
          shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.only(
                  bottomLeft: Radius.circular(10),
                  bottomRight: Radius.circular(10))),
          actions: <Widget>[
            IconButton(
              icon: const Icon(
                Icons.edit,
                size: 35,
                color: Colors.white,
              ),
              onPressed: () {
                // show the dialog
                Navigator.pushNamed(context, EditProfile.route);
              },
            ),
          ],
          centerTitle: true,
          elevation: 0.0,
          title: Text(
            'Profilo',
            style: Theme.of(context).appBarTheme.titleTextStyle,
          ),
        ),
        body: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Padding(
                padding: const EdgeInsets.all(8.0),
                child: Card(
                  child: Column(
                    children: <Widget>[
                      Padding(
                        padding: const EdgeInsets.all(8.0),
                        child: Image.asset(
                          'assets/images/logo-icon.png',
                          fit: BoxFit.cover,
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(10.0),
                        child: Center(
                          child: Text(
                            Provider.of<Auth>(context).userName ?? '',
                            style: TextStyle(
                              fontFamily: 'QuickSand',
                              fontWeight: FontWeight.bold,
                              fontSize: 20,
                            ),
                          ),
                        ),
                      ),
                      Row(
                        children: <Widget>[
                          Container(
                            width: 120,
                            child: Padding(
                              padding: const EdgeInsets.all(10.0),
                              child: Text(
                                'Email:',
                                style: TextStyle(
                                    fontFamily: 'QuickSand',
                                    fontSize: 20,
                                    fontWeight: FontWeight.bold),
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Container(
                              width: MediaQuery.of(context).size.width / 2,
                              child: Text(
                                '${Provider.of<Auth>(context).email}',
                                style: TextStyle(
                                  fontFamily: 'QuickSand',
                                  fontSize: 18,
                                ),
                                overflow: TextOverflow.fade,
                                softWrap: true,
                              ),
                            ),
                          ),
                        ],
                      ),
                      Row(
                        children: <Widget>[
                          Container(
                            width: 120,
                            child: Padding(
                              padding: const EdgeInsets.all(10.0),
                              child: Text(
                                'Età:',
                                style: TextStyle(
                                    fontFamily: 'QuickSand',
                                    fontSize: 20,
                                    fontWeight: FontWeight.bold),
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Center(
                              child: Text(
                                '${Provider.of<Auth>(context).userAge}',
                                style: TextStyle(
                                  fontFamily: 'QuickSand',
                                  fontSize: 18,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                      Row(
                        children: <Widget>[
                          Container(
                            width: 120,
                            child: Padding(
                              padding: const EdgeInsets.all(10.0),
                              child: Text(
                                'Genere:',
                                style: TextStyle(
                                    fontFamily: 'QuickSand',
                                    fontSize: 20,
                                    fontWeight: FontWeight.bold),
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Center(
                              child: Text(
                                '${Provider.of<Auth>(context).userGender == 'm' ? 'Maschio' : 'Femmina'}',
                                style: TextStyle(
                                  fontFamily: 'QuickSand',
                                  fontSize: 18,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                      Row(
                        children: <Widget>[
                          Container(
                            width: 120,
                            child: Padding(
                              padding: const EdgeInsets.all(10.0),
                              child: Text(
                                'Provincia:',
                                style: TextStyle(
                                  fontFamily: 'QuickSand',
                                  fontSize: 20,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Container(
                              width: MediaQuery.of(context).size.width / 2,
                              child: Text(
                                '${PROVINCE_LIST.firstWhere((element) => element['pID'] == CITY_LIST[int.parse(Provider.of<Auth>(context).cityId ?? '1') - 1]['pID'])['name']}',
                                style: TextStyle(
                                  fontFamily: 'QuickSand',
                                  fontSize: 18,
                                ),
                                overflow: TextOverflow.fade,
                                softWrap: true,
                              ),
                            ),
                          ),
                        ],
                      ),
                      Row(
                        children: <Widget>[
                          Container(
                            width: 120,
                            child: Padding(
                              padding: const EdgeInsets.all(10.0),
                              child: Text(
                                'Città:',
                                style: TextStyle(
                                  fontFamily: 'QuickSand',
                                  fontSize: 20,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Center(
                              child: Text(
                                '${CITY_LIST[int.parse(Provider.of<Auth>(context).cityId ?? '1') - 1]['name']}',
                                style: TextStyle(
                                  fontFamily: 'QuickSand',
                                  fontSize: 18,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ));
  }
}
