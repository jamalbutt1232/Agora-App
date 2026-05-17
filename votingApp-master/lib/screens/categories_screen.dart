import 'dart:convert';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:votingapp/config/api_config.dart';

import 'package:http/http.dart' as http;
import 'package:provider/provider.dart';

import 'aboutAgora_screen.dart';
import 'profile.dart';
import '../dummy_data.dart';
import '../screens/surveysList_screen.dart';
import '../providers/auth.dart';
import '../screens/questionsList_screen.dart';
import '../widgets/maindrawer.dart';
import '../widgets/category_item.dart';

class CategoriesScreen extends StatefulWidget {
  static const String route = '/Category';

  @override
  _CategoriesScreenState createState() => _CategoriesScreenState();
}

class _CategoriesScreenState extends State<CategoriesScreen> {
  var _qCount_city = 0;
  var _qCount_all = 0;
  var _dailyVotes = 0;
  var _pfCount = 0;
  var _isInit = true;
  var _isLoading = false;

  Future<void> fetchAndSetCounts() async {
    var url = '${ApiConfig.baseUrl}/user/getDBstats';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'cityID': Provider.of<Auth>(context, listen: false).cityId ?? '',
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as Map;
      print(extractedData);
      setState(() {
        _qCount_city = extractedData['qCount_city'];
        _qCount_all = extractedData['qCount_all'];
        _dailyVotes = extractedData['dailyVotes'];
        _pfCount = extractedData['pfCount'];
      });
    } catch (error) {
      print(error);
      throw (error);
    }
  }

  void _showErrorDialog(String message) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Si è verificato un errore!'),
        content: Text(message),
        actions: <Widget>[
          TextButton(
            child: Text('Okay'),
            onPressed: () {
              Navigator.of(ctx).pop();
            },
          )
        ],
      ),
    );
  }

  @override
  Future<void> didChangeDependencies() async {
    if (_isInit) {
      setState(() {
        _isLoading = true;
      });
      try {
        await fetchAndSetCounts();
        setState(() {
          _isLoading = false;
        });
      } catch (_) {
        _showErrorDialog("Please try again later.");
        setState(() {
          _isLoading = false;
        });
      }
    }
    _isInit = false;
    super.didChangeDependencies();
  }

  void goToAboutpage(BuildContext ctx) {
    Navigator.of(ctx).pushNamed(AboutAgora.route, arguments: {});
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
      drawer: MainDrawer(),
      body: SingleChildScrollView(
        child: _isLoading
            ? Container(
                height: mediaQuery.size.height / 2,
                child: Center(
                  child: CircularProgressIndicator(),
                ),
              )
            : Column(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: <Widget>[
                  Padding(
                    padding: const EdgeInsets.only(top: 20),
                    child: Text(
                      'Categorie',
                      style: TextStyle(
                        fontFamily: 'QuickSand',
                        fontSize: 20,
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(left: 20.0, right: 20),
                    child: Row(
                      children: <Widget>[
                        Column(
                          children: DUMMY_CATEGORIES_LEFT
                              .map(
                                (catData) => CategoryItem(
                                  catData.categorID,
                                  catData.title,
                                  catData.image,
                                ),
                              )
                              .toList(),
                        ),
                        Column(
                          children: [
                            InkWell(
                              onTap: () => {
                                Navigator.of(context)
                                    .pushNamed(QuestionList.route)
                              },
                              splashColor: Theme.of(context).primaryColor,
                              borderRadius: BorderRadius.circular(10),
                              child: Container(
                                width: mediaQuery.size.width / 2 - 23,
                                height: mediaQuery.size.width / 3,
                                padding: const EdgeInsets.all(5),
                                child: Card(
                                    elevation: 2,
                                    child: Padding(
                                      padding: const EdgeInsets.all(10.0),
                                      child: Column(
                                        mainAxisAlignment:
                                            MainAxisAlignment.spaceAround,
                                        children: <Widget>[
                                          Image.asset(
                                            "assets/images/CONSULTAZIONI.jpg",
                                            fit: BoxFit.cover,
                                            width: mediaQuery.size.width / 8.5,
                                          ),
                                          Padding(
                                            padding: const EdgeInsets.all(8.0),
                                            child: FittedBox(
                                              child: Text(
                                                "CONSULTAZIONI",
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .displayLarge,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    )),
                                decoration: BoxDecoration(
                                  borderRadius: BorderRadius.circular(10),
                                ),
                              ),
                            )
                          ],
                        )
                      ],
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(left: 20.0, right: 20),
                    child: Row(
                      children: <Widget>[
                        Column(
                          children: [
                            InkWell(
                              onTap: () => {
                                Navigator.of(context)
                                    .pushNamed(SurveyList.route)
                              },
                              splashColor: Theme.of(context).primaryColor,
                              borderRadius: BorderRadius.circular(10),
                              child: Container(
                                width: mediaQuery.size.width - 46,
                                height: mediaQuery.size.width / 3,
                                padding: const EdgeInsets.all(5),
                                child: Card(
                                    elevation: 2,
                                    child: Padding(
                                      padding: const EdgeInsets.all(10.0),
                                      child: Row(
                                        mainAxisAlignment:
                                            MainAxisAlignment.spaceAround,
                                        children: <Widget>[
                                          Icon(
                                            Icons.poll_outlined,
                                            color:
                                                Theme.of(context).primaryColor,
                                            size: mediaQuery.size.width / 6,
                                          ),
                                          Padding(
                                            padding: const EdgeInsets.all(8.0),
                                            child: FittedBox(
                                              child: Text(
                                                "SONDAGGI",
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .displayLarge,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    )),
                                decoration: BoxDecoration(
                                  borderRadius: BorderRadius.circular(10),
                                ),
                              ),
                            )
                          ],
                        )
                      ],
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: Card(
                      child: Column(
                        children: <Widget>[
                          Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Text(
                              "Preferenze espresse in data odierna: $_dailyVotes",
                              style: TextStyle(
                                fontFamily: 'QuickSand',
                                fontWeight: FontWeight.bold,
                                fontSize: 20,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Text(
                              "Numero politici presenti in banca dati: $_pfCount",
                              style: TextStyle(
                                fontFamily: 'QuickSand',
                                fontWeight: FontWeight.bold,
                                fontSize: 20,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Text(
                              "Consultazioni totali: $_qCount_all",
                              style: TextStyle(
                                fontFamily: 'QuickSand',
                                fontWeight: FontWeight.bold,
                                fontSize: 20,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Text(
                              "Numero di consultazioni nella tua città: $_qCount_city",
                              style: TextStyle(
                                fontFamily: 'QuickSand',
                                fontWeight: FontWeight.bold,
                                fontSize: 20,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          )
                        ],
                      ),
                    ),
                  ),
                  Container(
                    margin: EdgeInsets.only(bottom: 40, top: 20),
                    child: FloatingActionButton.extended(
                      onPressed: () => goToAboutpage(context),
                      icon: Padding(
                        padding: const EdgeInsets.only(left: 8.0, right: 8.0),
                        child: Icon(Icons.info_outline),
                      ),
                      label: Padding(
                        padding: const EdgeInsets.only(left: 8.0, right: 8.0),
                        child: Text("Riguardo Agorà"),
                      ),
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}
