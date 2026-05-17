import 'dart:convert';
import 'dart:async';
import 'package:votingapp/config/api_config.dart';

import 'package:http/http.dart' as http;
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'personDetail_screen.dart';
import '../providers/auth.dart';

class TrendScreen extends StatefulWidget {
  static const String route = '/Trend';

  @override
  _TrendScreenState createState() => _TrendScreenState();
}

class _TrendScreenState extends State<TrendScreen> {
  var _isInit = true;
  var _isLoading = false;
  var _likeList = [];
  var _dislikeList = [];

  void goToDetailpage(BuildContext ctx, id, name, type, image, cityId) {
    Navigator.of(ctx).pushNamed(PersonDetail.route, arguments: {
      'id': id.toString(),
      'name': name,
      'type': type,
      'url': image,
      'cityID': cityId.toString(),
      'path': ModalRoute.of(context)!.settings.name,
    });
  }

  void _showLodingDialog() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            SizedBox(
              width: 35,
              height: 35,
              child: CircularProgressIndicator(),
            ),
          ],
        ),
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

  Future<void> fetchAndSetDetail(id) async {
    _showLodingDialog();
    var url = '${ApiConfig.baseUrl}/user/getPublicFigureDetail';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'pfID': id.toString(),
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as List;
      print(extractedData);
      Navigator.of(context).pop();
      goToDetailpage(
          context,
          extractedData[0]['figureID'],
          extractedData[0]['PFname'],
          extractedData[0]['designation'],
          extractedData[0]['picture'],
          extractedData[0]['cityID']);
    } catch (error) {
      throw (error);
    }
  }

  Future<void> fetchAndSetTrend() async {
    var url = '${ApiConfig.baseUrl}/user/mostLikedDisliked';
    try {
      final response = await http.post(Uri.parse(url), body: {
        'limit': "30",
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body) as List;
      print(extractedData);
      extractedData[0].forEach((item) {
        _likeList.add(item);
      });
      extractedData[1].forEach((item) {
        _dislikeList.add(item);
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
        await fetchAndSetTrend();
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
        child: _isLoading
            ? Container(
                height: mediaQuery.size.height / 2,
                child: Center(
                  child: CircularProgressIndicator(),
                ),
              )
            : Column(crossAxisAlignment: CrossAxisAlignment.start, children: <
                Widget>[
                Padding(
                  padding: const EdgeInsets.all(20),
                  child: Text(
                    'Classifica:',
                    style: TextStyle(
                        fontFamily: 'QuickSand',
                        fontSize: 22,
                        fontWeight: FontWeight.bold),
                    textAlign: TextAlign.left,
                  ),
                ),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Padding(
                          padding: const EdgeInsets.all(10),
                          child: Text(
                            'Piace',
                            style: TextStyle(
                                fontFamily: 'QuickSand',
                                fontSize: 18,
                                fontWeight: FontWeight.bold),
                            textAlign: TextAlign.left,
                          ),
                        ),
                        for (var i = 0; i < _likeList.length; i++)
                          Padding(
                            padding: const EdgeInsets.all(8.0),
                            child: InkWell(
                              onTap: () =>
                                  fetchAndSetDetail(_likeList[i]['figureID']),
                              child: Card(
                                elevation: 3,
                                shape: RoundedRectangleBorder(
                                  borderRadius:
                                      BorderRadius.all(Radius.circular(15)),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.center,
                                  children: [
                                    Padding(
                                      padding: const EdgeInsets.all(10.0),
                                      child: Stack(
                                        children: <Widget>[
                                          CircleAvatar(
                                            radius: mediaQuery.size.width / 6,
                                            backgroundColor:
                                                Theme.of(context).primaryColor,
                                          ),
                                          Container(
                                            margin: EdgeInsets.only(
                                                left: 3, top: 3),
                                            width:
                                                (mediaQuery.size.width / 3) - 6,
                                            height:
                                                (mediaQuery.size.width / 3) - 6,
                                            decoration: BoxDecoration(
                                              shape: BoxShape.circle,
                                              image: DecorationImage(
                                                fit: BoxFit.cover,
                                                image: NetworkImage(
                                                    _likeList[i]['picture']),
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    Text(
                                      "Piace: ${_likeList[i]['likes']}",
                                      style: TextStyle(
                                        fontFamily: 'QuickSand',
                                        fontSize: 14,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                    Container(
                                      width: mediaQuery.size.width / 3,
                                      child: Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          _likeList[i]['PFname'],
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontSize: 16,
                                            fontWeight: FontWeight.bold,
                                          ),
                                          softWrap: false,
                                          maxLines: 2,
                                          overflow: TextOverflow.fade,
                                          textAlign: TextAlign.center,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          )
                      ],
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Padding(
                          padding: const EdgeInsets.all(10),
                          child: Text(
                            'Non piace',
                            style: TextStyle(
                                fontFamily: 'QuickSand',
                                fontSize: 18,
                                fontWeight: FontWeight.bold),
                            textAlign: TextAlign.left,
                          ),
                        ),
                        for (var i = 0; i < _dislikeList.length; i++)
                          Padding(
                            padding: const EdgeInsets.all(8.0),
                            child: InkWell(
                              onTap: () => fetchAndSetDetail(
                                  _dislikeList[i]['figureID']),
                              child: Card(
                                elevation: 3,
                                shape: RoundedRectangleBorder(
                                  borderRadius:
                                      BorderRadius.all(Radius.circular(15)),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.center,
                                  children: [
                                    Padding(
                                      padding: const EdgeInsets.all(10.0),
                                      child: Stack(
                                        children: <Widget>[
                                          CircleAvatar(
                                            radius: mediaQuery.size.width / 6,
                                            backgroundColor:
                                                Theme.of(context).primaryColor,
                                          ),
                                          Container(
                                            margin: EdgeInsets.only(
                                                left: 3, top: 3),
                                            width:
                                                (mediaQuery.size.width / 3) - 6,
                                            height:
                                                (mediaQuery.size.width / 3) - 6,
                                            decoration: BoxDecoration(
                                              shape: BoxShape.circle,
                                              image: DecorationImage(
                                                fit: BoxFit.cover,
                                                image: NetworkImage(
                                                    _dislikeList[i]['picture']),
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    Text(
                                      "Non mi piace: ${_dislikeList[i]['dislikes']}",
                                      style: TextStyle(
                                        fontFamily: 'QuickSand',
                                        fontSize: 14,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                    Container(
                                      width: mediaQuery.size.width / 3,
                                      child: Padding(
                                        padding: const EdgeInsets.all(8.0),
                                        child: Text(
                                          _dislikeList[i]['PFname'],
                                          style: TextStyle(
                                            fontFamily: 'QuickSand',
                                            fontSize: 16,
                                            fontWeight: FontWeight.bold,
                                          ),
                                          softWrap: false,
                                          maxLines: 2,
                                          overflow: TextOverflow.fade,
                                          textAlign: TextAlign.center,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          )
                      ],
                    ),
                  ],
                )
              ]),
      ),
    );
  }
}
