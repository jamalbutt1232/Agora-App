import 'dart:convert';
import 'dart:async';
import 'package:votingapp/config/api_config.dart';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:provider/provider.dart';

import '../dummy_data.dart';
import 'cityList_screen.dart';
import '../providers/auth.dart';

class ProvinceScreen extends StatefulWidget {
  static const String route = '/ProvinceScreen';

  @override
  _ProvinceScreenState createState() => _ProvinceScreenState();
}

class _ProvinceScreenState extends State<ProvinceScreen> {
  var _isInit = true;
  var _isLoading = false;
  var _countList = <dynamic>[];
  void goToCities(BuildContext ctx, String pId) {
    Navigator.of(ctx).pushNamed(CityScreen.route,
        arguments: {'id': pId, 'countList': _countList});
  }

  Future<void> fetchCount() async {
    var url = '${ApiConfig.baseUrl}/user/questionsInCityCount';
    try {
      final response = await http.post(Uri.parse(url), headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as List;
      var temp;
      for (var i = 0; i < extractedData.length; i++) {
        temp = {
          'cID': extractedData[i]['cityID'],
          'pID': CITY_LIST[extractedData[i]['cityID'] - 1]['pID'],
          'count': extractedData[i]['count'],
        };
        _countList.add(temp);
      }
    } catch (error) {
      print(error);
      throw (error);
    }
  }

  @override
  Future<void> didChangeDependencies() async {
    if (_isInit) {
      setState(() {
        _isLoading = true;
      });
      try {
        await fetchCount();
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
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    var tempCount = 0;
    return Scaffold(
      appBar: AppBar(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(10),
                bottomRight: Radius.circular(10))),
        centerTitle: true,
        elevation: 0.0,
        title: Text(
          'PROVINCE',
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
      ),
      body: SingleChildScrollView(
        child: _isLoading
            ? Container(
                height: mediaQuery.size.height / 2,
                child: Center(
                  child: CircularProgressIndicator(),
                ),
              )
            : Column(
                children: <Widget>[
                  Container(
                    margin: EdgeInsets.only(
                        left: 30, right: 30, top: 30, bottom: 15),
                    child: Text(
                      "Seleziona una provincia",
                      style: TextStyle(
                        fontFamily: 'OpenSans',
                        fontSize: 25,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ),
                  for (var item in PROVINCE_LIST_N)
                    Builder(builder: (context) {
                      int tempCount = 0;
                      for (var e in _countList) {
                        if (e['pID'] == item['pID']) {
                          tempCount += (e['count'] as num).toInt();
                        }
                      }
                      final cardColor = tempCount == 0
                          ? Colors.grey
                          : Theme.of(context).primaryColor;
                      return Container(
                      margin: EdgeInsets.all(10),
                      child: InkWell(
                        onTap: () => goToCities(context, item['pID'] as String),
                        child: Card(
                          shape: RoundedRectangleBorder(
                              borderRadius:
                                  BorderRadius.all(Radius.circular(12))),
                          color: cardColor,
                          elevation: 3,
                          child: Padding(
                            padding: const EdgeInsets.all(8.0),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.center,
                              children: <Widget>[
                                Container(
                                  width: mediaQuery.size.width - 85,
                                  child: Padding(
                                    padding: const EdgeInsets.all(8.0),
                                    child: Text(
                                      '${item["name"]} ($tempCount)',
                                      style: TextStyle(
                                        fontFamily: 'OpenSans',
                                        fontSize: 18,
                                        color: Colors.white,
                                        fontWeight: FontWeight.bold,
                                      ),
                                      softWrap: true,
                                      textAlign: TextAlign.center,
                                      overflow: TextOverflow.fade,
                                    ),
                                  ),
                                ),
                                Icon(
                                  Icons.arrow_forward_ios,
                                  color: Colors.white,
                                  size: 30,
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    );
                    }),
                ],
              ),
      ),
    );
  }
}
