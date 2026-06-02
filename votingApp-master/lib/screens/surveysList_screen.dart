import 'dart:convert';
import 'dart:async';
import 'package:votingapp/config/api_config.dart';

import 'package:http/http.dart' as http;
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';

import '../providers/auth.dart';
import '../models/surveyCard.dart';
import '../screens/survey_screen.dart';
import '../utils/ballot_display.dart';

class SurveyList extends StatefulWidget {
  static const String route = '/SurveyList';

  @override
  _SurveyListState createState() => _SurveyListState();
}

class _SurveyListState extends State<SurveyList> {
  var _isInit = true;
  var _isLoading = false;
  var _surveys = [];

  void goToSurveypage(BuildContext ctx, dynamic data) {
    Navigator.of(ctx).pushNamed(Survey.route, arguments: {
      'text': data.text,
      'surveyID': data.surveyID,
      'endDate': data.endDate,
      'likes': data.likes,
      'dislikes': data.dislikes,
    });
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

  Future<void> fetchAndSetSurveys() async {
    var url = '${ApiConfig.baseUrl}/user/getSurveys';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'userID': Provider.of<Auth>(context, listen: false).userId
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as List;
      print(extractedData);
      var likes;
      var dislikes;
      setState(() {
        extractedData.forEach((element) {
          likes = 0;
          dislikes = 0;
          if (element["user_has_voted"] != 0) {
            likes = element["count_true"];
            dislikes = element["count_false"];
          }

          _surveys.add(SurveyCard(
            surveyID: element['surveyID'].toString(),
            text: (element['questionText'] ?? element['surveyText'] ?? '')
                .toString(),
            propossed: displayBallotDetails(element['details']?.toString()),
            endDate: DateTime.parse(element['endDate']),
            likes: likes,
            dislikes: dislikes,
          ));
          _surveys.sort((m1, m2) {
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
        await fetchAndSetSurveys();
        setState(() {
          _isLoading = false;
        });
      } catch (error) {
        print(error);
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
                "Sondaggio proposto dall'amministrazione nazionale del tuo paese.",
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
            else if (_surveys.length == 0)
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
                    child:
                        Text("Al momento non ci sono sondaggi nel tuo paese."),
                  ),
                ],
              )
            else
              for (var item in _surveys)
                Container(
                  margin: EdgeInsets.all(10),
                  child: InkWell(
                    onTap: () => goToSurveypage(context, item),
                    child: Card(
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.all(Radius.circular(12))),
                      color: Theme.of(context).primaryColor,
                      elevation: 3,
                      child: Padding(
                        padding: const EdgeInsets.all(8.0),
                        child: Column(
                          children: <Widget>[
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.center,
                              children: <Widget>[
                                Column(
                                  children: [
                                    Container(
                                      width: mediaQuery.size.width - 85,
                                      child: Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          item.text,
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
                                  ],
                                ),
                                Icon(
                                  Icons.arrow_forward,
                                  color: Colors.white,
                                  size: 30,
                                ),
                              ],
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
                            Row(
                              mainAxisAlignment: MainAxisAlignment.start,
                              children: [
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: <Widget>[
                                    Padding(
                                      padding: const EdgeInsets.only(
                                          left: 8.0, right: 8),
                                      child: Text(
                                        "Le votazioni si chiudono il: ",
                                        style: TextStyle(color: Colors.white),
                                        textAlign: TextAlign.left,
                                      ),
                                    ),
                                    Padding(
                                      padding: const EdgeInsets.only(
                                          left: 8.0, right: 8, bottom: 8),
                                      child: Text(
                                        "${replaceMonth(DateFormat.yMMMMd().add_Hms().format(item.endDate).substring(0, DateFormat.yMMMMd().add_Hms().format(item.endDate).length - 3))}",
                                        style: TextStyle(color: Colors.white),
                                        textAlign: TextAlign.left,
                                      ),
                                    )
                                  ],
                                ),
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
