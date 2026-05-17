import 'package:flutter/material.dart';

import '../dummy_data.dart';
import '../screens/allQuestion_screen.dart';

class CityScreen extends StatelessWidget {
  static const String route = '/CityScreen';

  void goToQuestions(BuildContext ctx, dynamic item) {
    Navigator.of(ctx).pushNamed(AllQuestionScreen.route, arguments: item);
  }

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    var args =
        ModalRoute.of(context)!.settings.arguments as Map<String, dynamic>;
    var tempCount = 0;
    var cityID = "";
    return Scaffold(
      appBar: AppBar(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(10),
                bottomRight: Radius.circular(10))),
        centerTitle: true,
        elevation: 0.0,
        title: Text(
          'Cities',
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
      ),
      body: SingleChildScrollView(
        child: Column(
          children: <Widget>[
            Container(
              margin: EdgeInsets.only(left: 30, right: 30, top: 30, bottom: 15),
              child: Text(
                'Seleziona un Comune.',
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 25,
                ),
                textAlign: TextAlign.center,
              ),
            ),
            for (var item in CITY_LIST)
              if (item['pID'] == args['id'])
                Container(
                  margin: EdgeInsets.all(10),
                  child: InkWell(
                    onTap: () => goToQuestions(context, item),
                    child: Card(
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.all(Radius.circular(12))),
                      color: [
                                tempCount = 0,
                                cityID = item["cID"]?.toString() ?? '',
                                for (var e in args['countList'])
                                  if (e["cID"].toString() == cityID)
                                    {e, tempCount = e["count"]}
                              ].length ==
                              2
                          ? Colors.grey
                          : Theme.of(context).primaryColor,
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
                )
          ],
        ),
      ),
    );
  }
}
