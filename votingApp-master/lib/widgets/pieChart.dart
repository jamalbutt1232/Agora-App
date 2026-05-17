import 'package:flutter/material.dart';
//import 'package:flutter_circular_chart/flutter_circular_chart.dart';

class PieChart extends StatelessWidget {
  final int likes;
  final int dislikes;

  PieChart(this.likes, this.dislikes);

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    int perLike = (likes / (likes + dislikes) * 100).round();
    int perDislike = (dislikes / (likes + dislikes) * 100).round();
    return Card(
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceAround,
        children: <Widget>[
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                children: <Widget>[
                  Container(
                    padding: EdgeInsets.all(8),
                    child: Icon(
                      Icons.arrow_circle_up_outlined,
                      color: Theme.of(context).primaryColor,
                      size: 45,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          (likes - 1).toString(),
                          style: TextStyle(
                            fontFamily: 'QuickSand',
                            fontWeight: FontWeight.normal,
                            fontSize: 25,
                          ),
                        ),
                        Text(
                          'Mi piace',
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
                      Icons.arrow_circle_down_outlined,
                      color: Theme.of(context).colorScheme.error,
                      size: 45,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          (dislikes - 1).toString(),
                          style: TextStyle(
                            fontFamily: 'QuickSand',
                            fontWeight: FontWeight.normal,
                            fontSize: 25,
                          ),
                        ),
                        Text(
                          'Non mi piace',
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
          ),
          Stack(
            alignment: Alignment.center,
            children: <Widget>[
              Column(
                children: <Widget>[
                  Row(
                    children: <Widget>[
                      Icon(
                        Icons.radio_button_unchecked,
                        color: Theme.of(context).primaryColor,
                        size: 12,
                      ),
                      Padding(
                        padding: const EdgeInsets.all(8.0),
                        child: Text(
                          '$perLike%',
                          style: TextStyle(
                            fontFamily: 'QuickSand',
                            fontWeight: FontWeight.bold,
                            fontSize: 25,
                            color: Theme.of(context).primaryColor,
                          ),
                        ),
                      ),
                    ],
                  ),
                  Row(
                    children: <Widget>[
                      Icon(
                        Icons.radio_button_unchecked,
                        color: Theme.of(context).colorScheme.error,
                        size: 12,
                      ),
                      Padding(
                        padding: const EdgeInsets.all(8.0),
                        child: Text(
                          '$perDislike%',
                          style: TextStyle(
                              fontFamily: 'QuickSand',
                              fontWeight: FontWeight.bold,
                              fontSize: 25,
                              color: Theme.of(context).colorScheme.error),
                        ),
                      ),
                    ],
                  )
                ],
              )
            ],
          )
        ],
      ),
    );
  }
}
