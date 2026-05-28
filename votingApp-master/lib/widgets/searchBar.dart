import 'package:flutter/material.dart';

class AgoraSearchBar extends StatelessWidget {
  final Function _engine;
  final bool enabled;
  AgoraSearchBar(this._engine, this.enabled);
  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);

    return Stack(
      children: <Widget>[
        Column(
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
            Container(
              height: 30,
              width: 1,
            ),
          ],
        ),
        Positioned(
          left: mediaQuery.size.width * 0.15,
          top: mediaQuery.size.height * 0.1 - 30,
          child: Container(
              width: mediaQuery.size.width * 0.7,
              height: 60,
              child: Card(
                elevation: 5,
                child: Padding(
                  padding: const EdgeInsets.all(8.0),
                  child: Row(
                    children: <Widget>[
                      Icon(Icons.public),
                      Flexible(
                        child: TextFormField(
                          enabled: enabled,
                          textAlign: TextAlign.center,
                          cursorColor: Colors.black,
                          keyboardType: TextInputType.text,
                          textInputAction: TextInputAction.done,
                          decoration: new InputDecoration(
                              hintStyle: Theme.of(context).textTheme.displayLarge,
                              border: InputBorder.none,
                              focusedBorder: InputBorder.none,
                              enabledBorder: InputBorder.none,
                              errorBorder: InputBorder.none,
                              disabledBorder: InputBorder.none,
                              contentPadding: EdgeInsets.only(
                                  left: 15, bottom: 11, top: 11, right: 15),
                              hintText: 'Cerca un politico'),
                          onChanged: (value) {
                            _engine(value);
                          },
                        ),
                      ),
                      Icon(
                        Icons.search,
                        color: Theme.of(context).primaryColor,
                      ),
                    ],
                  ),
                ),
              )),
        ),
      ],
    );
  }
}
