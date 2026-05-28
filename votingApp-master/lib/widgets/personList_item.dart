import 'dart:convert';
import 'dart:async';
import 'package:votingapp/config/api_config.dart';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:provider/provider.dart';

import '../providers/auth.dart';
import '../screens/personDetail_screen.dart';
import '../dummy_data.dart';

class PersonListItem extends StatefulWidget {
  final String id;
  final String name;
  final String type;
  final String image;
  final String cityID;
  bool liked;
  bool disliked;
  bool isGoldenvote;

  PersonListItem(this.id, this.name, this.type, this.image, this.cityID,
      this.liked, this.disliked, this.isGoldenvote);

  @override
  _PersonListItemState createState() => _PersonListItemState();
}

class _PersonListItemState extends State<PersonListItem> {
  void goToDetailpage(BuildContext ctx) {
    Navigator.of(ctx).pushNamed(PersonDetail.route, arguments: {
      'id': widget.id,
      'name': widget.name,
      'type': widget.type,
      'url': widget.image,
      'cityID': widget.cityID,
      'path': ModalRoute.of(context)!.settings.name,
      'liked': widget.liked,
      'disliked': widget.disliked,
      'isGoldenvote': widget.isGoldenvote,
    });
  }

  Future<bool> vote(vote, goldenVote) async {
    var url = '${ApiConfig.baseUrl}/user/voteOnPublicFigure';

    try {
      final response = await http.post(Uri.parse(url), body: {
        'figureID': widget.id,
        'userID': Provider.of<Auth>(context, listen: false).userId ?? '',
        'goldenVote': goldenVote,
        'vote': vote,
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body);
      print(extractedData);
      if (extractedData['error'] != null) {
        if (extractedData['error']
            .toString()
            .contains('user out of daily votes')) {
          ScaffoldMessenger.of(context).clearSnackBars();
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content:
                Text("Hai usato tutte le preferenze giornaliere disponibili"),
            duration: Duration(seconds: 2),
          ));
          return false;
        } else if (extractedData['error']
            .toString()
            .contains('vote already exists')) {
          ScaffoldMessenger.of(context).clearSnackBars();
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content:
                Text("Hai già espresso la tua preferenza per questo politico"),
            duration: Duration(seconds: 2),
          ));
          return false;
        } else if (extractedData['error']
            .toString()
            .contains('Golden vote already casted')) {
          ScaffoldMessenger.of(context).clearSnackBars();
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content: Text("Hai già utilizzato il tuo golden like settimanale"),
            duration: Duration(seconds: 2),
          ));
          return false;
        }
        return false;
      } else {
        ScaffoldMessenger.of(context).clearSnackBars();
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(
              "Vote received successfully. Remaing votes for today: ${extractedData['votes remaining'].toString()}"),
          duration: Duration(seconds: 2),
        ));
        return true;
      }
    } catch (error) {
      print(error);
      ScaffoldMessenger.of(context).clearSnackBars();
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text("Something went wrong! Please try again later."),
        duration: Duration(seconds: 2),
      ));
      return false;
    }
  }

  Future<void> onLikeButtonTapped() async {
    if (widget.liked == true ||
        widget.disliked == true ||
        widget.isGoldenvote == true) {
      ScaffoldMessenger.of(context).clearSnackBars();
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text("Hai già espresso un parere per questo politico"),
        duration: Duration(seconds: 2),
      ));
      return;
    }
    setState(() {
      widget.liked = true;
      widget.disliked = false;
      widget.isGoldenvote = false;
    });

    /// send your request here
    // final bool success= await sendRequest();
    var result = await vote('1', '0');
    if (!result)
      setState(() {
        widget.liked = false;
        widget.isGoldenvote = false;
        widget.disliked = false;
      });
  }

  void onGoldenButtonTapped() async {
    if (widget.liked == true ||
        widget.disliked == true ||
        widget.isGoldenvote == true) {
      ScaffoldMessenger.of(context).clearSnackBars();
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text("Hai già espresso un parere per questo politico"),
        duration: Duration(seconds: 2),
      ));
      return;
    }
    setState(() {
      widget.liked = false;
      widget.isGoldenvote = true;
      widget.disliked = false;
    });

    /// send your request here
    // final bool success= await sendRequest();
    var result = await vote('1', '1');
    if (!result)
      setState(() {
        widget.liked = false;
        widget.isGoldenvote = false;
        widget.disliked = false;
      });
  }

  void onDislikeButtonTapped() async {
    if (widget.liked == true ||
        widget.disliked == true ||
        widget.isGoldenvote == true) {
      ScaffoldMessenger.of(context).clearSnackBars();
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text("Hai già espresso un parere per questo politico"),
        duration: Duration(seconds: 2),
      ));
      return;
    }
    setState(() {
      widget.liked = false;
      widget.isGoldenvote = false;
      widget.disliked = true;
    });

    /// send your request here
    // final bool success= await sendRequest();
    var result = await vote('0', '0');
    if (!result)
      setState(() {
        widget.liked = false;
        widget.disliked = false;
        widget.isGoldenvote = false;
      });
  }

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);

    return Container(
      width: mediaQuery.size.width,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: <Widget>[
          InkWell(
            onTap: () => goToDetailpage(context),
            child: Card(
              elevation: 3,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.only(
                  topLeft: Radius.circular(15),
                  topRight: Radius.circular(15),
                ),
              ),
              margin: EdgeInsets.only(top: 20, left: 10, right: 10),
              child: Row(
                children: <Widget>[
                  Padding(
                    padding: const EdgeInsets.all(10.0),
                    child: Stack(
                      children: <Widget>[
                        CircleAvatar(
                          radius: 53,
                          backgroundColor: Theme.of(context).primaryColor,
                        ),
                        Container(
                          margin: EdgeInsets.only(left: 3, top: 3),
                          width: 100.0,
                          height: 100.0,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            image: DecorationImage(
                              fit: BoxFit.cover,
                              image: NetworkImage(widget.image),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(10.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Container(
                          width: mediaQuery.size.width - 200,
                          child: Text(
                            widget.name,
                            style: TextStyle(
                              fontFamily: 'QuickSand',
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                            ),
                            softWrap: false,
                            overflow: TextOverflow.fade,
                          ),
                        ),
                        Container(
                          width: mediaQuery.size.width - 200,
                          padding: const EdgeInsets.only(top: 8.0),
                          child: Text(
                            widget.type,
                            style: TextStyle(fontFamily: 'OpenSans'),
                            softWrap: false,
                            overflow: TextOverflow.fade,
                          ),
                        ),
                        Container(
                          width: mediaQuery.size.width - 200,
                          padding: const EdgeInsets.only(top: 8.0),
                          child: Text(
                            "Provincia: ${PROVINCE_LIST.firstWhere((element) => element['pID'] == CITY_LIST[int.parse(widget.cityID) - 1]['pID'])['name']}",
                            style: TextStyle(fontFamily: 'OpenSans'),
                            softWrap: false,
                            overflow: TextOverflow.fade,
                          ),
                        ),
                      ],
                    ),
                  )
                ],
              ),
            ),
          ),
          Container(
            height: 1,
            width: 1,
            color: Colors.grey,
          ),
          Card(
            elevation: 3,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(15),
                bottomRight: Radius.circular(15),
              ),
            ),
            margin: EdgeInsets.only(bottom: 20, left: 10, right: 10),
            child: Padding(
              padding: const EdgeInsets.only(top: 10.0, bottom: 10),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: <Widget>[
                  Padding(
                    padding: const EdgeInsets.only(left: 15),
                    child: InkWell(
                      onTap: onLikeButtonTapped,
                      child: Row(
                        children: <Widget>[
                          Icon(
                            Icons.thumb_up,
                            color: widget.liked
                                ? Theme.of(context).primaryColor
                                : Colors.grey,
                            size: 30,
                          ),
                          Padding(
                            padding: const EdgeInsets.all(8.0),
                            child: Text(
                              "Mi piace",
                              style: TextStyle(
                                fontSize: 15,
                                color: widget.liked
                                    ? Theme.of(context).primaryColor
                                    : Colors.grey,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  Container(
                    width: 1,
                    height: 40,
                    color: Colors.grey,
                  ),
                  InkWell(
                    onTap: onGoldenButtonTapped,
                    child: Padding(
                      padding: const EdgeInsets.only(top: 8.0),
                      child: Icon(
                        Icons.star,
                        color: widget.isGoldenvote
                            ? Colors.yellowAccent[700]
                            : Colors.grey,
                        size: 30,
                      ),
                    ),
                  ),
                  Container(
                    width: 1,
                    height: 40,
                    color: Colors.grey,
                  ),
                  InkWell(
                    onTap: onDislikeButtonTapped,
                    child: Row(
                      children: <Widget>[
                        Padding(
                          padding: const EdgeInsets.only(top: 8.0),
                          child: Icon(
                            Icons.thumb_down,
                            color: widget.disliked
                                ? Theme.of(context).colorScheme.error
                                : Colors.grey,
                            size: 30,
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.all(8.0),
                          child: Text(
                            "Non mi piace",
                            style: TextStyle(
                              fontSize: 15,
                              color: widget.disliked
                                  ? Theme.of(context).colorScheme.error
                                  : Colors.grey,
                            ),
                          ),
                        ),
                      ],
                    ),
                  )
                ],
              ),
            ),
          )
        ],
      ),
    );
  }
}
