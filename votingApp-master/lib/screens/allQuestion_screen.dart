import 'dart:convert';
import 'dart:async';
import 'package:votingapp/config/api_config.dart';

import 'package:http/http.dart' as http;
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';

import '../providers/auth.dart';
import '../models/questionCard.dart';
import '../utils/ballot_display.dart';

class AllQuestionScreen extends StatefulWidget {
  static const String route = '/AllQuestionScreen';

  @override
  _AllQuestionScreenState createState() => _AllQuestionScreenState();
}

class _AllQuestionScreenState extends State<AllQuestionScreen> {
  var _isInit = true;
  var _isLoading = false;
  var _questions = [];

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

  void _showDialog(String message) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Message'),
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

  String replaceMonth(String raw) {
    String formated = raw;
    formated = formated.replaceAll("January", "Gennaio");
    formated = formated.replaceAll("February", "Febbraio");
    formated = formated.replaceAll("March", "Marzo");
    formated = formated.replaceAll("April", "Aprile");
    formated = formated.replaceAll("May", "Maggio");
    formated = formated.replaceAll("June", "Giugno");
    formated = formated.replaceAll("July", "Luglio");
    formated = formated.replaceAll("August", "Agosto");
    formated = formated.replaceAll("September", "Settembre");
    formated = formated.replaceAll("October", "Ottobre");
    formated = formated.replaceAll("November", "Novembre");
    formated = formated.replaceAll("December", "Dicembre");
    return formated;
  }

  Future<void> fetchAndSetQuestions(id) async {
    var url = '${ApiConfig.baseUrl}/user/getQuestionByCity';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'cityID': id,
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as List;
      setState(() {
        extractedData.forEach((element) {
          _questions.add(QuestionCard(
            questionID: element['questionPollID'].toString(),
            text: element['QuestionText'],
            propossed: displayBallotDetails(element['details']?.toString()),
            endDate: DateTime.parse(element['endDate']),
          ));
          _questions.sort((m1, m2) {
            return m1.endDate.compareTo(m2.endDate);
          });
        });
      });
    } catch (error) {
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
        final data =
            ModalRoute.of(context)!.settings.arguments as Map<String, String>;
        await fetchAndSetQuestions(data['cID']);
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
    var data = ModalRoute.of(context)!.settings.arguments as Map<String, String>;
    final mediaQuery = MediaQuery.of(context);
    return Scaffold(
      appBar: AppBar(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(10),
                bottomRight: Radius.circular(10))),
        centerTitle: true,
        elevation: 0.0,
        title: Text(
          "AGORApp",
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
      ),
      body: SingleChildScrollView(
        child: Column(
          children: <Widget>[
            Container(
              margin: EdgeInsets.only(left: 30, right: 30, top: 30, bottom: 15),
              child: Text(
                'Consultazione proposta dall di ${data['name']}',
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 25,
                ),
                textAlign: TextAlign.center,
              ),
            ),
            if (_isLoading)
              Container(
                height: mediaQuery.size.height / 2,
                child: Center(
                  child: CircularProgressIndicator(),
                ),
              )
            else if (_questions.length == 0)
              Column(
                children: <Widget>[
                  Container(
                    height: mediaQuery.size.height / 4,
                  ),
                  Center(
                    child: Icon(
                      Icons.hourglass_empty,
                      size: 30,
                      color: Theme.of(context).primaryColor,
                    ),
                  ),
                  Center(
                    child: Text("No questions in your city to display."),
                  ),
                ],
              )
            else
              for (var item in _questions)
                Container(
                  margin: EdgeInsets.all(10),
                  child: InkWell(
                    onTap: () => _showDialog(
                        "Solo gli utenti residenti in questo comune/provincia, possono votare per questa consultazione."),
                    child: Card(
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.all(Radius.circular(12))),
                      color: Theme.of(context).primaryColor,
                      elevation: 3,
                      child: Padding(
                        padding: const EdgeInsets.all(8.0),
                        child: Column(
                          children: <Widget>[
                            Container(
                              width: mediaQuery.size.width - 50,
                              child: Padding(
                                padding: const EdgeInsets.all(8.0),
                                child: Text(
                                  item.text,
                                  style: TextStyle(
                                      fontFamily: 'OpenSans',
                                      fontSize: 18,
                                      color: Colors.white,
                                      fontWeight: FontWeight.bold),
                                  softWrap: true,
                                  textAlign: TextAlign.center,
                                  overflow: TextOverflow.fade,
                                ),
                              ),
                            ),
                            if (item.propossed.isNotEmpty)
                              Row(
                                mainAxisAlignment: MainAxisAlignment.start,
                                children: <Widget>[
                                  Container(
                                    width: mediaQuery.size.width - 85,
                                    child: Padding(
                                      padding: const EdgeInsets.only(
                                          left: 8.0, right: 8, top: 8),
                                      child: Text(
                                        item.propossed,
                                        style: TextStyle(
                                          fontFamily: 'OpenSans',
                                          fontSize: 18,
                                          color: Colors.white,
                                        ),
                                        softWrap: true,
                                        overflow: TextOverflow.fade,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: <Widget>[
                                Padding(
                                  padding: const EdgeInsets.only(
                                      left: 8.0, right: 8, bottom: 8),
                                  child: Text(
                                    "Le votazioni si chiudono il: ",
                                    style: TextStyle(color: Colors.white),
                                  ),
                                ),
                                Padding(
                                  padding: const EdgeInsets.only(
                                      left: 8.0, right: 8, bottom: 8),
                                  child: Text(
                                    "${replaceMonth(DateFormat.yMMMMd().add_Hms().format(item.endDate).substring(0, DateFormat.yMMMMd().add_Hms().format(item.endDate).length - 3))}",
                                    style: TextStyle(color: Colors.white),
                                  ),
                                )
                              ],
                            )
                          ],
                        ),
                      ),
                    ),
                  ),
                )
          ],
        ),
      ),
    );
  }
}
