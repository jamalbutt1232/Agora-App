import 'dart:convert';
import 'dart:async';
import 'package:votingapp/config/api_config.dart';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:http/http.dart' as http;
import 'package:votingapp/providers/auth.dart';
import 'package:votingapp/widgets/pieChart.dart';
import 'package:intl/intl.dart';

class Survey extends StatefulWidget {
  static const String route = '/Survey';

  @override
  _SurveyState createState() => _SurveyState();
}

class _SurveyState extends State<Survey> {
  var _isLoadingL = false;
  var _isInit = true;
  var _likes = 0;
  var _dislikes = 0;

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

  Future<void> vote(id, vote) async {
    var url = '${ApiConfig.baseUrl}/user/voteOnSurvey';
    setState(() {
      _isLoadingL = true;
    });
    try {
      final response = await http.post(Uri.parse(url), body: {
        'sID': id,
        'userID': Provider.of<Auth>(context, listen: false).userId ?? '',
        'vote': vote,
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body);
      print(extractedData);
      if (extractedData['error'] != null) {
        if (extractedData['error'].toString().contains('vote already exists'))
          _showErrorDialog("You have already voted on this survey.");
        else if (extractedData['error']
            .toString()
            .contains('quiz expired or not active'))
          _showErrorDialog("The survey is not live.");
      } else {
        _showSuccessDialog("Vote submitted succesfully");
        setState(() {
          if (vote == "1")
            _likes = _likes + 1;
          else
            _dislikes = _dislikes + 1;
        });
      }
      setState(() {
        _isLoadingL = false;
      });
    } catch (error) {
      print(error);
      _showErrorDialog("Something went wrong! Please try again later.");
      setState(() {
        _isLoadingL = false;
      });
    }
  }

  @override
  Future<void> didChangeDependencies() async {
    if (_isInit) {
      var data =
          ModalRoute.of(context)!.settings.arguments as Map<String, dynamic>;
      this.setState(() {
        _likes = data["likes"];
        _dislikes = data["dislikes"];
      });
    }
    _isInit = false;
    super.didChangeDependencies();
  }

  @override
  Widget build(BuildContext context) {
    var data = ModalRoute.of(context)!.settings.arguments as Map;
    String date = DateFormat.yMMMMd()
        .add_Hms()
        .format(data['endDate'])
        .substring(0,
            DateFormat.yMMMMd().add_Hms().format(data['endDate']).length - 3);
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
              margin: EdgeInsets.only(top: 40),
              width: 220,
              child: Row(
                children: <Widget>[
                  Padding(
                    padding: const EdgeInsets.only(
                        left: 8.0, right: 8, bottom: 8, top: 28),
                    child: Icon(
                      Icons.help,
                      size: 40,
                      color: Theme.of(context).primaryColor,
                    ),
                  ),
                  Container(
                    margin: EdgeInsets.only(top: 30, bottom: 15),
                    width: 150,
                    child: Text(
                      'Quesito proposta dal consiglio comunale.',
                      style: TextStyle(
                        fontFamily: 'OpenSans',
                        fontSize: 15,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Container(
              margin: EdgeInsets.only(left: 30, right: 30, top: 40, bottom: 15),
              child: Text(
                data['text'],
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 22,
                  fontWeight: FontWeight.normal,
                ),
                softWrap: true,
                overflow: TextOverflow.fade,
              ),
            ),
            Container(
              margin: EdgeInsets.only(top: 20),
              child: _isLoadingL == true
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(15.0),
                        child: CircularProgressIndicator(),
                      ),
                    )
                  : Row(
                      mainAxisAlignment: MainAxisAlignment.spaceAround,
                      children: <Widget>[
                        InkWell(
                          onTap: () {
                            vote(data['surveyID'], '1');
                          },
                          child: Column(
                            children: <Widget>[
                              CircleAvatar(
                                backgroundColor: Theme.of(context).primaryColor,
                                child: Icon(
                                  Icons.thumb_up,
                                  color: Colors.white,
                                  size: 35,
                                ),
                                radius: 40,
                              ),
                              Padding(
                                padding: const EdgeInsets.all(8.0),
                                child: Text(
                                  'SÌ',
                                  style: TextStyle(
                                    fontFamily: 'OpenSans',
                                    fontSize: 22,
                                    fontWeight: FontWeight.bold,
                                  ),
                                  softWrap: true,
                                  overflow: TextOverflow.fade,
                                ),
                              ),
                            ],
                          ),
                        ),
                        InkWell(
                          onTap: () {
                            vote(data['surveyID'], '0');
                          },
                          child: Column(
                            children: <Widget>[
                              CircleAvatar(
                                backgroundColor: Theme.of(context).colorScheme.error,
                                child: Icon(
                                  Icons.thumb_down,
                                  color: Colors.white,
                                  size: 35,
                                ),
                                radius: 40,
                              ),
                              Padding(
                                padding: const EdgeInsets.all(8.0),
                                child: Text(
                                  'NO',
                                  style: TextStyle(
                                    fontFamily: 'OpenSans',
                                    fontSize: 22,
                                    fontWeight: FontWeight.bold,
                                  ),
                                  softWrap: true,
                                  overflow: TextOverflow.fade,
                                ),
                              ),
                            ],
                          ),
                        )
                      ],
                    ),
            ),
            Container(
              margin: EdgeInsets.only(top: 70),
              child: Text(
                'Le votazioni termineranno il',
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 15,
                ),
                textAlign: TextAlign.center,
              ),
            ),
            Container(
              margin: EdgeInsets.only(top: 10, bottom: 30),
              child: Text(
                replaceMonth(date),
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
                textAlign: TextAlign.center,
              ),
            ),
            if (_likes == 0 &&
                _dislikes == 0 &&
                data['endDate'].compareTo(DateTime.now()) >= 0)
              Card(
                child: Column(
                  children: <Widget>[
                    Padding(
                      padding: const EdgeInsets.all(10.0),
                      child: Center(
                          child: Icon(
                        Icons.hourglass_empty,
                        color: Theme.of(context).primaryColor,
                      )),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(5.0),
                      child: Center(
                          child: Text(
                        'No votes yet',
                        style: TextStyle(
                          fontFamily: 'QuickSand',
                          fontSize: 15,
                        ),
                      )),
                    ),
                  ],
                ),
              )
            else
              Column(
                children: [
                  if (data['endDate'].compareTo(DateTime.now()) < 0)
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: PieChart(_likes + 1, _dislikes + 1),
                    )
                  else
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: Card(
                        child: Column(
                          children: <Widget>[
                            Padding(
                              padding: const EdgeInsets.all(10.0),
                              child: Center(
                                child: Text(
                                  "Votes",
                                  style: TextStyle(
                                    fontFamily: 'QuickSand',
                                    fontWeight: FontWeight.bold,
                                    fontSize: 20,
                                  ),
                                ),
                              ),
                            ),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceAround,
                              children: <Widget>[
                                Container(
                                  padding: EdgeInsets.all(8),
                                  child: Icon(
                                    Icons.how_to_vote_rounded,
                                    color: Theme.of(context).primaryColor,
                                    size: 50,
                                  ),
                                ),
                                Padding(
                                  padding: const EdgeInsets.all(8.0),
                                  child: Text(
                                    (_likes + _dislikes).toString(),
                                    style: TextStyle(
                                      fontFamily: 'QuickSand',
                                      fontWeight: FontWeight.normal,
                                      fontSize: 27,
                                    ),
                                  ),
                                )
                              ],
                            )
                          ],
                        ),
                      ),
                    ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}
