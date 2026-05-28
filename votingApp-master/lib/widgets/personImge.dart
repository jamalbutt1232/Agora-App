import 'package:flutter/material.dart';

class PersonImage extends StatelessWidget {
  final String url;

  PersonImage(this.url);

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);

    return Stack(
      children: <Widget>[
        Container(
          height: mediaQuery.size.height * 0.1,
          decoration: BoxDecoration(
            color: Theme.of(context).primaryColor,
            borderRadius: BorderRadius.only(
              bottomLeft: Radius.circular(10),
              bottomRight: Radius.circular(10),
            ),
          ),
        ),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceAround,
          children: <Widget>[
            Stack(
              children: <Widget>[
                CircleAvatar(
                  radius: mediaQuery.size.height * 0.1 + 4,
                  backgroundColor: Theme.of(context).primaryColor,
                ),
                Container(
                  margin: EdgeInsets.only(left: 4, top: 4),
                  width: mediaQuery.size.height * 0.2,
                  height: mediaQuery.size.height * 0.2,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    image: DecorationImage(
                      fit: BoxFit.cover,
                      image: NetworkImage(url),
                    ),
                  ),
                ),
              ],
            ),
          ],
        )
      ],
    );
  }
}
