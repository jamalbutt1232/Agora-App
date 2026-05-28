import 'package:flutter/material.dart';

import '../screens/personList_screen.dart';

class CategoryItem extends StatelessWidget {
  final String id;
  final String tittle;
  final String image;

  CategoryItem(this.id, this.tittle, this.image);

  void goToList(BuildContext ctx) {
    Navigator.of(ctx).pushNamed(PersonListScreen.route, arguments: {
      'id': id,
      'tittle': tittle,
    });
  }

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);

    return InkWell(
      onTap: () => goToList(context),
      splashColor: Theme.of(context).primaryColor,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        width: mediaQuery.size.width / 2 - 23,
        height: mediaQuery.size.width / 3,
        padding: const EdgeInsets.all(5),
        child: Card(
            elevation: 2,
            child: Padding(
              padding: const EdgeInsets.all(10.0),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: <Widget>[
                  Container(
                    child: Image.asset(
                      image,
                      fit: BoxFit.cover,
                      width: mediaQuery.size.width / 8.5,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(8.0),
                    child: FittedBox(
                      child: Text(tittle,
                          style: Theme.of(context).textTheme.displayLarge),
                    ),
                  ),
                ],
              ),
            )),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(10),
        ),
      ),
    );
  }
}
