import 'dart:convert';
import 'dart:async';
import 'package:votingapp/config/api_config.dart';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:provider/provider.dart';

import '../providers/auth.dart';
import '../models/personCard.dart';
import '../widgets/personList_item.dart';
import '../screens/requestForm_screen.dart';
import '../dummy_data.dart';

class ExpiringVotes extends StatefulWidget {
  static const String route = '/ExpiringVotes';
  @override
  _ExpiringVotesState createState() => _ExpiringVotesState();
}

class _ExpiringVotesState extends State<ExpiringVotes> {
  var _isInit = true;
  var _isLoading = false;
  var _persons = [];
  var _persons2 = [];

  Future<void> fetchAndSetPersons() async {
    var url = '${ApiConfig.baseUrl}/user/getVotedThisWeekPublicFigure';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'cityID': Provider.of<Auth>(context, listen: false).cityId ?? '',
        'userID': Provider.of<Auth>(context, listen: false).userId ?? '',
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as List;
      setState(() {
        extractedData.forEach((element) {
          _persons.add(PersonCard(
            personID: element['figureID'].toString(),
            name: element['PFname'].toString(),
            type: element['designation'].toString(),
            imageURL: element['picture'].toString(),
            cityID: element['cityID'].toString(),
            cityName: CITY_LIST[element['cityID'] - 1]['name'].toString(),
            provinceName: PROVINCE_LIST_U[
                    int.parse(CITY_LIST[element['cityID'] - 1]['pID'].toString()) -
                        1]['name']
                .toString(),
            isLiked:
                element['isGoldenvote'] == null || element['isGoldenvote'] == 0
                    ? element['isLiked']
                    : false,
            isDisliked:
                element['isGoldenvote'] == null || element['isGoldenvote'] == 0
                    ? element['isDisliked']
                    : false,
            isGoldenvote:
                element['isGoldenvote'] == null || element['isGoldenvote'] == 0
                    ? false
                    : true,
          ));
        });
        _persons.sort((m1, m2) {
          var r = (m1.name.toLowerCase()).compareTo(m2.name.toLowerCase());
          if (r != 0) return r;
          return (m1.name.toLowerCase()).compareTo(m2.name.toLowerCase());
        });
      });
    } catch (error) {
      print(error);
      throw (error);
    }
  }

  Future<void> fetchAndSetPersons2() async {
    var url = '${ApiConfig.baseUrl}/user/getNotvotedThisWeek';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'userID': Provider.of<Auth>(context, listen: false).userId ?? '',
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as List;
      setState(() {
        extractedData.forEach((element) {
          _persons2.add(PersonCard(
            personID: element['figureID'].toString(),
            name: element['PFname'].toString(),
            type: element['designation'].toString(),
            imageURL: element['picture'].toString(),
            cityID: element['cityID'].toString(),
            cityName: CITY_LIST[element['cityID'] - 1]['name'].toString(),
            provinceName: PROVINCE_LIST_U[
                    int.parse(CITY_LIST[element['cityID'] - 1]['pID'].toString()) -
                        1]['name']
                .toString(),
            isLiked: false,
            isDisliked: false,
            isGoldenvote: false,
          ));
        });
        _persons2.sort((m1, m2) {
          var r = (m1.name.toLowerCase()).compareTo(m2.name.toLowerCase());
          if (r != 0) return r;
          return (m1.name.toLowerCase()).compareTo(m2.name.toLowerCase());
        });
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
        await Future.wait([fetchAndSetPersons(), fetchAndSetPersons2()]);
        setState(() {
          _isLoading = false;
        });
      } catch (_) {
        Navigator.of(context).pop();
        _showErrorDialog("Please try again later.");
        setState(() {
          _isLoading = false;
        });
      }
    }
    _isInit = false;
    super.didChangeDependencies();
  }

  @override
  Widget build(BuildContext context) {
    //var routeArguments =
    //  ModalRoute.of(context)!.settings.arguments as Map<String, String>;
    //var type = routeArguments['tittle'];
    final mediaQuery = MediaQuery.of(context);
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          elevation: 0.0,
          centerTitle: true,
          title: Text(
            "AGORApp",
            style: Theme.of(context).appBarTheme.titleTextStyle,
          ),
          shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.only(
                  bottomLeft: Radius.circular(10),
                  bottomRight: Radius.circular(10))),
        ),
        bottomNavigationBar: new TabBar(
          tabs: [
            Tab(
              icon: Icon(Icons.timelapse),
            ),
            Tab(
              icon: Icon(Icons.autorenew),
            ),
          ],
          labelColor: Theme.of(context).primaryColor,
          unselectedLabelColor: Colors.grey,
          indicatorSize: TabBarIndicatorSize.label,
          indicatorPadding: EdgeInsets.all(5.0),
          indicatorColor: Theme.of(context).primaryColor,
        ),
        body: TabBarView(children: [
          Column(
            children: <Widget>[
              if (_isLoading)
                Flexible(
                  child: ListView.builder(
                    itemBuilder: (ctx, i) {
                      return Container(
                        height: mediaQuery.size.height / 2,
                        child: Center(
                          child: CircularProgressIndicator(),
                        ),
                      );
                    },
                    itemCount: 1,
                  ),
                )
              else
                _persons.length == 0
                    ? Flexible(
                        child: ListView.builder(
                        itemBuilder: (ctx, i) {
                          return Column(
                            mainAxisSize: MainAxisSize.min,
                            children: <Widget>[
                              Container(
                                height: mediaQuery.size.height / 5,
                              ),
                              Padding(
                                padding: const EdgeInsets.all(15.0),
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
                                padding: const EdgeInsets.all(15.0),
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
                                    style:
                                        TextStyle(fontWeight: FontWeight.bold),
                                  ),
                                ),
                              ),
                            ],
                          );
                        },
                        itemCount: 1,
                      ))
                    : Flexible(
                        child: ListView.builder(
                          itemBuilder: (ctx, i) {
                            return PersonListItem(
                              _persons[i].personID,
                              _persons[i].name,
                              _persons[i].type,
                              _persons[i].imageURL,
                              _persons[i].cityID,
                              _persons[i].isLiked,
                              _persons[i].isDisliked,
                              _persons[i].isGoldenvote,
                            );
                          },
                          itemCount: _persons.length,
                        ),
                      ),
            ],
          ),
          Column(
            children: <Widget>[
              if (_isLoading)
                Flexible(
                  child: ListView.builder(
                    itemBuilder: (ctx, i) {
                      return Container(
                        height: mediaQuery.size.height / 2,
                        child: Center(
                          child: CircularProgressIndicator(),
                        ),
                      );
                    },
                    itemCount: 1,
                  ),
                )
              else
                _persons2.length == 0
                    ? Flexible(
                        child: ListView.builder(
                        itemBuilder: (ctx, i) {
                          return Column(
                            mainAxisSize: MainAxisSize.min,
                            children: <Widget>[
                              Container(
                                height: mediaQuery.size.height / 5,
                              ),
                              Padding(
                                padding: const EdgeInsets.all(15.0),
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
                                padding: const EdgeInsets.all(15.0),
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
                                    style:
                                        TextStyle(fontWeight: FontWeight.bold),
                                  ),
                                ),
                              ),
                            ],
                          );
                        },
                        itemCount: 1,
                      ))
                    : Flexible(
                        child: ListView.builder(
                          itemBuilder: (ctx, i) {
                            return PersonListItem(
                              _persons2[i].personID,
                              _persons2[i].name,
                              _persons2[i].type,
                              _persons2[i].imageURL,
                              _persons2[i].cityID,
                              _persons2[i].isLiked,
                              _persons2[i].isDisliked,
                              _persons2[i].isGoldenvote,
                            );
                          },
                          itemCount: _persons2.length,
                        ),
                      ),
            ],
          ),
        ]),
      ),
    );
  }
}
