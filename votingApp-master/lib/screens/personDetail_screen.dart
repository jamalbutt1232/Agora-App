import 'dart:convert';
import 'dart:async';
import 'package:votingapp/config/api_config.dart';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:provider/provider.dart';
import 'package:fl_animated_linechart/fl_animated_linechart.dart';

import '../providers/auth.dart';

import '../widgets/vote_card.dart';
import '../widgets/pieChart.dart';
import '../widgets/personImge.dart';
import '../widgets/new_report.dart';
import '../dummy_data.dart';
import '../FakeChartSeries.dart';

class PersonDetail extends StatefulWidget {
  static const String route = '/PersonDetail';

  @override
  _PersonDetailState createState() => _PersonDetailState();
}

class _PersonDetailState extends State<PersonDetail> with FakeChartSeries {
  var _isInit = true;
  var _isLoading = false;
  var _isLoading2 = false;
  var _isLoading3 = false;
  var _likes = 0;
  var _likeRank;
  var _dislikeRank;
  var _dislikes = 0;
  var _figureID = "0";
  late LineChart _chart;

  @override
  void initState() {
    super.initState();
    _chart = LineChart.fromDateTimeMaps(
      [createLine([]), createLine([])],
      [Colors.grey, Colors.grey],
      ['Voti', 'Voti'],
    );
  }
  Future<void> fetchPersonDetail(String id) async {
    var url = '${ApiConfig.baseUrl}/user/getPublicFigureVotes';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'figureID': id,
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as List;
      extractedData.forEach((element) {
        if (element['answer'].toString() == '1')
          setState(() {
            _likes = element['frequency'];
          });
        if (element['answer'].toString() == '0')
          setState(() {
            _dislikes = element['frequency'];
          });
      });
    } catch (error) {
      print(error);
      throw (error);
    }
  }

  Future<void> fetchPersonRanking(String id) async {
    var url = '${ApiConfig.baseUrl}/user/likesDislikesRanking';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'pfID': id,
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as List;
      _likeRank = extractedData[0];
      _dislikeRank = extractedData[1];
      print(_likeRank);
      print(_dislikeRank);
    } catch (error) {
      print(error);
      throw (error);
    }
  }

  Future<void> fetchPersonGraph(String id) async {
    var url = '${ApiConfig.baseUrl}/user/getPublicFigureTrend';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'figureID': id,
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as List;
      var likes = [];
      var disLikes = [];
      extractedData.forEach((element) {
        if (element['answer'].toString() == '1') likes.add(element);
        if (element['answer'].toString() == '0') disLikes.add(element);
      });
      print(likes);
      print(disLikes);
      Map<DateTime, double> line1 = createLine(likes);
      Map<DateTime, double> line2 = createLine(disLikes);

      setState(() {
        _chart = LineChart.fromDateTimeMaps([
          line1,
          line2
        ], [
          Theme.of(context).primaryColor,
          Theme.of(context).colorScheme.error
        ], [
          'Voti',
          'Voti'
        ], tapTextFontWeight: FontWeight.w400);
      });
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

  Future<void> _submitReort(String message) async {
    var url = '${ApiConfig.baseUrl}/user/addComplaint';

    try {
      final response = await http.post(Uri.parse(url), body: {
        'figureID': _figureID,
        'userID': Provider.of<Auth>(context, listen: false).userId ?? '',
        'cText': message,
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body);
      print(extractedData['message']);
      print(extractedData);
      if (extractedData['message'] == "inserted") {
        Navigator.of(context).pop();
        _showSuccessDialog("Report submitted successfully.");
      } else {
        _showErrorDialog("Something went wrong! Please try again later.");
      }
    } catch (error) {
      print(error);
      _showErrorDialog("Something went wrong! Please try again later.");
    }
  }

  void _startAddNewReport(BuildContext ctx) {
    showModalBottomSheet(
      context: ctx,
      isScrollControlled: true,
      builder: (_) {
        return GestureDetector(
          onTap: () {},
          child: NewReport(_submitReort),
          behavior: HitTestBehavior.opaque,
        );
      },
    );
  }

  Future<void> _addFav() async {
    var url = '${ApiConfig.baseUrl}/user/addFavouritePublicFigure';

    try {
      final response = await http.post(Uri.parse(url), body: {
        'pfID': _figureID,
        'userID': Provider.of<Auth>(context, listen: false).userId ?? '',
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body);
      print(extractedData['message']);
      print(extractedData);
      if (extractedData['message'] == "inserted") {
        ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Added to favourites successfully.')));
      } else {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content: Text('Already added to favourites successfully.')));
      }
    } catch (error) {
      print(error);
      _showErrorDialog("Something went wrong! Please try again later.");
    }
  }

  Future<void> _removeFav() async {
    var url = '${ApiConfig.baseUrl}/user/removeFavouritePublicFigure';

    try {
      final response = await http.post(Uri.parse(url), body: {
        'pfID': _figureID,
        'userID': Provider.of<Auth>(context, listen: false).userId ?? '',
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body);
      print(extractedData['message']);
      print(extractedData);
      if (extractedData['message'] == "inserted") {
        ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Removed from favourites successfully.')));
      } else {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content: Text('Already removed from favourites successfully.')));
      }
    } catch (error) {
      print(error);
      _showErrorDialog("Something went wrong! Please try again later.");
    }
  }

  void handleClick(String value) {
    switch (value) {
      case 'Segnala un errore':
        _startAddNewReport(context);
        break;
      case 'Aggiungi ai preferiti':
        _addFav();
        break;
      case 'Rimuovi dai favoriti':
        _removeFav();
        break;
    }
  }

  @override
  Future<void> didChangeDependencies() async {
    if (_isInit) {
      setState(() {
        _isLoading = true;
        _isLoading2 = true;
        _isLoading3 = true;
      });
      try {
        var data = ModalRoute.of(context)!.settings.arguments
            as Map<String, dynamic>;
        _figureID = data['id'].toString();
        await Future.wait([
          fetchPersonDetail(data['id']),
          fetchPersonGraph(data['id']),
          fetchPersonRanking(data['id'])
        ]);
        setState(() {
          _isLoading = false;
          _isLoading2 = false;
          _isLoading3 = false;
        });
      } catch (_) {
        Navigator.of(context).pop();
        _showErrorDialog("Please try again later.");
        setState(() {
          _isLoading = false;
          _isLoading2 = false;
          _isLoading3 = false;
        });
      }
    }
    _isInit = false;
    super.didChangeDependencies();
  }

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    final personData =
        ModalRoute.of(context)!.settings.arguments as Map<String, dynamic>;

    return Scaffold(
      appBar: AppBar(
        elevation: 0.0,
        centerTitle: true,
        title: Text(
          "AGORApp",
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
        actions: <Widget>[
          PopupMenuButton<String>(
            onSelected: handleClick,
            itemBuilder: (BuildContext context) {
              return {
                {
                  'name': personData['path'] == '/Favourites'
                      ? 'Rimuovi dai favoriti'
                      : 'Aggiungi ai preferiti',
                  'icon': personData['path'] == '/Favourites'
                      ? Icons.highlight_remove
                      : Icons.add
                },
                {'name': 'Segnala un errore', 'icon': Icons.report_problem},
              }.map((Map choice) {
                return PopupMenuItem<String>(
                  value: choice['name'],
                  child: Row(
                    children: <Widget>[
                      Padding(
                        padding: const EdgeInsets.all(8.0),
                        child: Icon(
                          choice['icon'],
                          color: Theme.of(context).primaryColor,
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(8.0),
                        child: Text(choice['name']),
                      ),
                    ],
                  ),
                );
              }).toList();
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          children: <Widget>[
            PersonImage(personData['url']),
            Padding(
              padding: const EdgeInsets.all(8.0),
              child: Card(
                child: Column(
                  children: <Widget>[
                    Padding(
                      padding: const EdgeInsets.all(10.0),
                      child: Center(
                        child: Text(
                          personData['name'],
                          style: TextStyle(
                            fontFamily: 'QuickSand',
                            fontWeight: FontWeight.bold,
                            fontSize: 20,
                          ),
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(5.0),
                      child: Center(
                        child: Text(
                          personData['type'],
                          style: TextStyle(
                            fontFamily: 'QuickSand',
                            fontSize: 15,
                          ),
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(5.0),
                      child: Center(
                        child: Text(
                          "Provincia: ${PROVINCE_LIST.firstWhere((element) => element['pID'] == CITY_LIST[int.parse(personData['cityID']) - 1]['pID'])['name']}",
                          style: TextStyle(
                            fontFamily: 'QuickSand',
                            fontSize: 15,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            VoteCard(
              personData['id'],
              personData['name'],
              personData['type'],
              personData['url'],
              personData['cityID'],
              personData['liked'],
              personData['disliked'],
              personData['isGoldenvote'],
            ),
            if (_isLoading && _isLoading2 && _isLoading3)
              Center(
                child: CircularProgressIndicator(),
              )
            else if (_likes == 0 && _dislikes == 0)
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
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: PieChart(_likes, _dislikes),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: Card(
                      child: Column(
                        children: <Widget>[
                          Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Center(
                              child: Text(
                                "Classifica",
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
                            children: [
                              Row(
                                children: <Widget>[
                                  Container(
                                    padding: EdgeInsets.all(8),
                                    child: Icon(
                                      Icons.person,
                                      color: Theme.of(context).primaryColor,
                                      size: 50,
                                    ),
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.all(8.0),
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: <Widget>[
                                        Text(
                                          _likeRank[0]['ranking'].toString(),
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontWeight: FontWeight.normal,
                                            fontSize: 25,
                                          ),
                                        ),
                                        Text(
                                          'Posizione',
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontSize: 15,
                                          ),
                                        ),
                                      ],
                                    ),
                                  )
                                ],
                              ),
                              Row(
                                children: <Widget>[
                                  Container(
                                    padding: EdgeInsets.all(8),
                                    child: Icon(
                                      Icons.person,
                                      color: Theme.of(context).colorScheme.error,
                                      size: 50,
                                    ),
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.all(8.0),
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: <Widget>[
                                        Text(
                                          _dislikeRank[0]['ranking'].toString(),
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontWeight: FontWeight.normal,
                                            fontSize: 25,
                                          ),
                                        ),
                                        Text(
                                          'Posizione',
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontSize: 15,
                                          ),
                                        ),
                                      ],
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
                  Container(
                    height: mediaQuery.size.width,
                    width: mediaQuery.size.width - 25,
                    child: Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: AnimatedLineChart(
                        _chart,
                        key: UniqueKey(),
                        gridColor: Colors.black54,
                        toolTipColor: Colors.white,
                      ), //Unique key to force animations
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
