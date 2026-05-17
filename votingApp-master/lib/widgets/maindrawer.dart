import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../screens/expiringVotes_screen.dart';
import '../screens/pricing.dart';
import '../screens/trend_screen.dart';
import '../screens/favourites_screen.dart';
import '../screens/requestConfirmation_screen.dart';
import '../screens/provinceList_screen.dart';
import '../providers/auth.dart';

class MainDrawer extends StatelessWidget {
  Widget buildListTile(
      BuildContext ctx, String title, String image, String route) {
    return ListTile(
      leading: Padding(
        padding: const EdgeInsets.only(top: 5.0),
        child: Image.asset(
          image,
          fit: BoxFit.cover,
          width: 30,
        ),
      ),
      title: Text(
        title,
        style: TextStyle(
          fontFamily: 'QuickSand',
          fontSize: 20,
          fontWeight: FontWeight.bold,
        ),
      ),
      onTap: () {
        Navigator.of(ctx).pop();
        Navigator.of(ctx).pushNamed(route);
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Drawer(
      child: SingleChildScrollView(
        child: Column(
          children: <Widget>[
            Container(
              height: 120,
              width: double.infinity,
              padding: EdgeInsets.all(20),
              alignment: Alignment.center,
              child: Text(
                "AGORApp",
                style: Theme.of(context).appBarTheme.titleTextStyle,
              ),
            ),
            SizedBox(height: 20),
            Divider(
              thickness: 1,
            ),
            buildListTile(
              context,
              'Classifica',
              "assets/images/Classifica.png",
              TrendScreen.route,
            ),
            Divider(
              thickness: 1,
            ),
            buildListTile(
              context,
              'Ricerca consultazioni',
              "assets/images/Ricerca_consultazioni.png",
              ProvinceScreen.route,
            ),
            Divider(
              thickness: 1,
            ),
            buildListTile(
              context,
              'Preferenze in scadenza',
              "assets/images/Preferenze_in_scadenza.png",
              ExpiringVotes.route,
            ),
            Divider(
              thickness: 1,
            ),
            ListTile(
              leading: Padding(
                padding: const EdgeInsets.only(top: 5.0),
                child: Icon(
                  Icons.favorite,
                  color: Theme.of(context).primaryColor,
                  size: 26,
                ),
              ),
              title: Text(
                "Preferiti",
                style: TextStyle(
                  fontFamily: 'QuickSand',
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
              onTap: () {
                Navigator.of(context).pop();
                Navigator.of(context).pushNamed(Favourites.route);
              },
            ),
            Divider(
              thickness: 1,
            ),
            buildListTile(
              context,
              "Richiedi l'inserimento di un politico",
              "assets/images/Richiedi_l'inserimento_di_un_politico.jpg",
              FormConfirmation.route,
            ),
            SizedBox(height: 10),
            Divider(
              thickness: 1,
            ),
            ListTile(
              leading: Padding(
                padding: const EdgeInsets.only(top: 5.0),
                child: Icon(
                  Icons.payment,
                  color: Theme.of(context).primaryColor,
                  size: 26,
                ),
              ),
              title: Text(
                "Premium",
                style: TextStyle(
                  fontFamily: 'QuickSand',
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
              onTap: () {
                Navigator.of(context).pop();
                Navigator.of(context).pushNamed(Pricing.route);
              },
            ),
            Divider(
              thickness: 1,
            ),
            ListTile(
              leading: Padding(
                padding: const EdgeInsets.only(top: 5.0),
                child: Icon(
                  Icons.power_settings_new,
                  color: Colors.red,
                  size: 26,
                ),
              ),
              title: Text(
                'Esci',
                style: TextStyle(
                  fontFamily: 'QuickSand',
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
              ),
              onTap: () {
                Navigator.of(context).pop();
                Navigator.of(context).pushReplacementNamed('/');
                Provider.of<Auth>(context, listen: false).logout();
              },
            ),
          ],
        ),
      ),
    );
  }
}
