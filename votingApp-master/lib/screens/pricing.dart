import 'package:http/http.dart' as http;
import 'dart:convert';
import 'dart:async';
import 'package:provider/provider.dart';
import 'package:flutter/material.dart';
import 'annually_screen.dart';
import 'biannually_screen.dart';
import 'monthly_screen.dart';
import 'package:votingapp/config/api_config.dart';

import '../providers/auth.dart';

class Pricing extends StatefulWidget {
  static const String route = '/pricing';

  @override
  State<Pricing> createState() => _PricingState();
}

class _PricingState extends State<Pricing> {
  var _isInit = true;
  var _isLoading = false;
  var _isMonthly = false;
  var _isBiAnnually = false;
  var _isAnnually = false;
  var _isLoadingC = false;
  var _subscriptionID = '';

  Future<void> fetchStatus() async {
    var url = '${ApiConfig.baseUrl}/user/getSubscriptions';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'userID': Provider.of<Auth>(context, listen: false).userId ?? '',
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as Map;
      print(extractedData);
      try {
        setState(() {
          if (extractedData["plan"] == "price_1Jg4ZkJdKcC0qUEWmJTgdhQ2")
            _isMonthly = true;
          else if (extractedData["plan"] == "price_1Jg4cJJdKcC0qUEWsGAyEB1E")
            _isBiAnnually = true;
          else if (extractedData["plan"] == "price_1Jg4ccJdKcC0qUEW5EEHR468")
            _isAnnually = true;
          _subscriptionID = extractedData["subscriptionID"];
        });
      } catch (err) {}
    } catch (error) {
      print(error);
      throw (error);
    }
  }

  void _showSuccessDialog(String message) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Successo!'),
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

  Future<void> cancelSub() async {
    setState(() {
      _isLoadingC = true;
    });
    var url = '${ApiConfig.baseUrl}/user/cancelSubscription';

    try {
      final response = await http.post(Uri.parse(url), body: {
        'userID': Provider.of<Auth>(context, listen: false).userId ?? '',
        'subscriptionID': _subscriptionID,
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body);
      try {
        print(extractedData['message']);
        print(extractedData);
        if (extractedData['message'] == "Deleted subscription") {
          Navigator.of(context).pop();
          _showSuccessDialog("Subscription cencelled successfully.");
        } else {
          setState(() {
            _isLoadingC = false;
          });
        }
      } catch (er) {
        print(er);
      }
    } catch (error) {
      print(error);
      setState(() {
        _isLoadingC = false;
      });
    }
  }

  @override
  Future<void> didChangeDependencies() async {
    if (_isInit) {
      setState(() {
        _isLoading = true;
      });
      try {
        await fetchStatus();
        setState(() {
          _isLoading = false;
        });
      } catch (_) {
        Navigator.of(context).pop();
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
    final mediaQuery = MediaQuery.of(context);
    return Scaffold(
      appBar: AppBar(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(10),
                bottomRight: Radius.circular(10))),
        centerTitle: true,
        title: Text(
          "AGORApp",
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
      ),
      body: SingleChildScrollView(
          child: Column(
        children: [
          Container(
            margin: EdgeInsets.only(left: 30, right: 30, top: 30, bottom: 15),
            child: Text(
              "La versione premium di AGORApp ti permetterà di avere un totale di 30 voti giornalieri invece di 5. Ottieni il tuo premio oggi, la tua opinione conta!",
              style: TextStyle(
                fontFamily: 'OpenSans',
                fontSize: 15,
                color: Theme.of(context).primaryColor,
              ),
            ),
          ),
          Container(
            margin: EdgeInsets.only(left: 30, right: 30, top: 15, bottom: 15),
            child: Text(
              "Assicurati di inserire l'e-mail corretta. Puoi anche regalare l'abbonamento ai tuoi amici.",
              style: TextStyle(
                fontFamily: 'OpenSans',
                fontSize: 15,
                fontWeight: FontWeight.bold,
                color: Theme.of(context).primaryColor,
              ),
            ),
          ),
          _isLoading
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    CircularProgressIndicator(),
                  ],
                )
              : _isAnnually || _isMonthly || _isBiAnnually
                  ? Column(
                      children: [
                        Padding(
                          padding: const EdgeInsets.all(10.0),
                          child: Card(
                            child: Container(
                              width: mediaQuery.size.width - 50,
                              padding: const EdgeInsets.all(10.0),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          "Mensile",
                                          style: TextStyle(
                                              fontFamily: 'QuickSand',
                                              fontWeight: FontWeight.bold,
                                              fontSize: 25,
                                              color: Theme.of(context)
                                                  .primaryColor),
                                        ),
                                      ),
                                      Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          "€ 2.50",
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontWeight: FontWeight.bold,
                                            fontSize: 18,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  (_isAnnually || _isBiAnnually)
                                      ? SizedBox(
                                          height: 50,
                                          width: 70,
                                        )
                                      : _isMonthly
                                          ? Padding(
                                              padding:
                                                  const EdgeInsets.all(10.0),
                                              child: _isLoadingC
                                                  ? CircularProgressIndicator()
                                                  : FloatingActionButton
                                                      .extended(
                                                      onPressed: () {
                                                        cancelSub();
                                                      },
                                                      label: Padding(
                                                        padding:
                                                            const EdgeInsets
                                                                    .only(
                                                                left: 8.0,
                                                                right: 8.0),
                                                        child: Text("Cencel"),
                                                      ),
                                                    ),
                                            )
                                          : Padding(
                                              padding:
                                                  const EdgeInsets.all(10.0),
                                              child: FloatingActionButton(
                                                heroTag: "btn1",
                                                onPressed: () {
                                                  Navigator.of(context)
                                                      .pushReplacementNamed(
                                                          MonthlyScreen.route);
                                                },
                                                child: Padding(
                                                  padding: const EdgeInsets.all(
                                                      10.0),
                                                  child: Text("Get"),
                                                ),
                                              ),
                                            )
                                ],
                              ),
                            ),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.all(10.0),
                          child: Card(
                            child: Container(
                              width: mediaQuery.size.width - 50,
                              padding: const EdgeInsets.all(10.0),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          "Semestralmente",
                                          style: TextStyle(
                                              fontFamily: 'QuickSand',
                                              fontWeight: FontWeight.bold,
                                              fontSize: 25,
                                              color: Theme.of(context)
                                                  .primaryColor),
                                        ),
                                      ),
                                      Padding(
                                        padding: const EdgeInsets.all(10.0),
                                        child: Text(
                                          "€ 10",
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontWeight: FontWeight.bold,
                                            fontSize: 18,
                                          ),
                                        ),
                                      ),
                                      Container(
                                        width: mediaQuery.size.width / 2 - 20,
                                        padding: const EdgeInsets.all(10.0),
                                        child: Text(
                                          "Risparmia il 33% sul mensile ottenendo il piano semestrale.",
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontSize: 14,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  (_isAnnually || _isMonthly)
                                      ? SizedBox(
                                          height: 50,
                                          width: 70,
                                        )
                                      : _isBiAnnually
                                          ? Padding(
                                              padding:
                                                  const EdgeInsets.all(10.0),
                                              child:
                                                  FloatingActionButton.extended(
                                                onPressed: () {},
                                                label: Padding(
                                                  padding:
                                                      const EdgeInsets.only(
                                                          left: 8.0,
                                                          right: 8.0),
                                                  child: Text("Cencel"),
                                                ),
                                              ),
                                            )
                                          : Padding(
                                              padding:
                                                  const EdgeInsets.all(10.0),
                                              child: FloatingActionButton(
                                                heroTag: "btn2",
                                                onPressed: () {
                                                  Navigator.of(context)
                                                      .pushReplacementNamed(
                                                          Biannually.route);
                                                },
                                                child: Padding(
                                                  padding:
                                                      const EdgeInsets.all(8.0),
                                                  child: Text("Get"),
                                                ),
                                              ),
                                            ),
                                ],
                              ),
                            ),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.all(10.0),
                          child: Card(
                            child: Container(
                              width: mediaQuery.size.width - 50,
                              padding: const EdgeInsets.all(10.0),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          "Annuale",
                                          style: TextStyle(
                                              fontFamily: 'QuickSand',
                                              fontWeight: FontWeight.bold,
                                              fontSize: 25,
                                              color: Theme.of(context)
                                                  .primaryColor),
                                        ),
                                      ),
                                      Padding(
                                        padding: const EdgeInsets.all(10.0),
                                        child: Text(
                                          "€ 15",
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontWeight: FontWeight.bold,
                                            fontSize: 18,
                                          ),
                                        ),
                                      ),
                                      Container(
                                        width: mediaQuery.size.width / 2 - 20,
                                        padding: const EdgeInsets.all(10.0),
                                        child: Text(
                                          "Risparmia il 50% sul mensile ottenendo il piano annuale.",
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontSize: 14,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  (_isBiAnnually || _isMonthly)
                                      ? SizedBox(
                                          height: 50,
                                          width: 70,
                                        )
                                      : _isAnnually
                                          ? Padding(
                                              padding:
                                                  const EdgeInsets.all(10.0),
                                              child:
                                                  FloatingActionButton.extended(
                                                onPressed: () {},
                                                label: Padding(
                                                  padding:
                                                      const EdgeInsets.only(
                                                          left: 8.0,
                                                          right: 8.0),
                                                  child: Text("Cencel"),
                                                ),
                                              ),
                                            )
                                          : Padding(
                                              padding:
                                                  const EdgeInsets.all(10.0),
                                              child: FloatingActionButton(
                                                heroTag: "btn3",
                                                onPressed: () {
                                                  Navigator.of(context)
                                                      .pushReplacementNamed(
                                                          Annually.route);
                                                },
                                                child: Padding(
                                                  padding:
                                                      const EdgeInsets.all(8.0),
                                                  child: Text("Get"),
                                                ),
                                              ),
                                            )
                                ],
                              ),
                            ),
                          ),
                        ),
                      ],
                    )
                  : Column(
                      children: [
                        Padding(
                          padding: const EdgeInsets.all(10.0),
                          child: Card(
                            child: Container(
                              width: mediaQuery.size.width - 50,
                              padding: const EdgeInsets.all(10.0),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          "Mensile",
                                          style: TextStyle(
                                              fontFamily: 'QuickSand',
                                              fontWeight: FontWeight.bold,
                                              fontSize: 25,
                                              color: Theme.of(context)
                                                  .primaryColor),
                                        ),
                                      ),
                                      Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          "€ 2.50",
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontWeight: FontWeight.bold,
                                            fontSize: 18,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.all(10.0),
                                    child: FloatingActionButton(
                                      heroTag: "btn1",
                                      onPressed: () {
                                        Navigator.of(context)
                                            .pushReplacementNamed(
                                                MonthlyScreen.route);
                                      },
                                      child: Padding(
                                        padding: const EdgeInsets.all(10.0),
                                        child: Text("Get"),
                                      ),
                                    ),
                                  )
                                ],
                              ),
                            ),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.all(10.0),
                          child: Card(
                            child: Container(
                              width: mediaQuery.size.width - 50,
                              padding: const EdgeInsets.all(10.0),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          "Semestralmente",
                                          style: TextStyle(
                                              fontFamily: 'QuickSand',
                                              fontWeight: FontWeight.bold,
                                              fontSize: 25,
                                              color: Theme.of(context)
                                                  .primaryColor),
                                        ),
                                      ),
                                      Padding(
                                        padding: const EdgeInsets.all(10.0),
                                        child: Text(
                                          "€ 10",
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontWeight: FontWeight.bold,
                                            fontSize: 18,
                                          ),
                                        ),
                                      ),
                                      Container(
                                        width: mediaQuery.size.width / 2 - 20,
                                        padding: const EdgeInsets.all(10.0),
                                        child: Text(
                                          "Risparmia il 33% sul mensile ottenendo il piano semestrale.",
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontSize: 14,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.all(10.0),
                                    child: FloatingActionButton(
                                      heroTag: "btn2",
                                      onPressed: () {
                                        Navigator.of(context)
                                            .pushReplacementNamed(
                                                Biannually.route);
                                      },
                                      child: Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text("Get"),
                                      ),
                                    ),
                                  )
                                ],
                              ),
                            ),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.all(10.0),
                          child: Card(
                            child: Container(
                              width: mediaQuery.size.width - 50,
                              padding: const EdgeInsets.all(10.0),
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          "Annuale",
                                          style: TextStyle(
                                              fontFamily: 'QuickSand',
                                              fontWeight: FontWeight.bold,
                                              fontSize: 25,
                                              color: Theme.of(context)
                                                  .primaryColor),
                                        ),
                                      ),
                                      Padding(
                                        padding: const EdgeInsets.all(10.0),
                                        child: Text(
                                          "€ 15",
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontWeight: FontWeight.bold,
                                            fontSize: 18,
                                          ),
                                        ),
                                      ),
                                      Container(
                                        width: mediaQuery.size.width / 2 - 20,
                                        padding: const EdgeInsets.all(10.0),
                                        child: Text(
                                          "Risparmia il 50% sul mensile ottenendo il piano annuale.",
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontSize: 14,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.all(10.0),
                                    child: FloatingActionButton(
                                      heroTag: "btn3",
                                      onPressed: () {
                                        Navigator.of(context)
                                            .pushReplacementNamed(
                                                Annually.route);
                                      },
                                      child: Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text("Get"),
                                      ),
                                    ),
                                  )
                                ],
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
          SizedBox(
            height: 50,
          ),
        ],
      )),
    );
  }
}
