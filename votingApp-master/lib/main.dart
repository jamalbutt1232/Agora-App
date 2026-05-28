import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:votingapp/screens/annually_screen.dart';

import 'providers/auth.dart';
import 'screens/biannually_screen.dart';
import 'screens/monthly_screen.dart';
import 'screens/survey_screen.dart';
import 'screens/pricing.dart';
import 'screens/surveysList_screen.dart';
import 'screens/edit_profile_screen.dart';
import 'screens/passwordReset.dart';
import 'screens/passwordrequest_screen.dart';
import 'screens/favourites_screen.dart';
import 'screens/trend_screen.dart';
import 'screens/expiringVotes_screen.dart';
import 'screens/aboutAgora_screen.dart';
import 'screens/personDetail_screen.dart';
import 'screens/personList_screen.dart';
import 'screens/categories_screen.dart';
import 'screens/questionsList_screen.dart';
import 'screens/question_screen.dart';
import 'screens/requestConfirmation_screen.dart';
import 'screens/requestForm_screen.dart';
import 'screens/splash_screen.dart';
import 'screens/login_screen.dart';
import 'screens/landing_screen.dart';
import 'screens/verify_screen.dart';
import 'screens/signup_screen.dart';
import 'screens/profile.dart';
import 'screens/provinceList_screen.dart';
import 'screens/cityList_screen.dart';
import 'screens/allQuestion_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp])
      .then((_) {
    runApp(const MyApp());
  });
}

class MyApp extends StatelessWidget {
  const MyApp({Key? key}) : super(key: key);

  static final Color _purple = Color.fromRGBO(113, 52, 176, 1);

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
        providers: [
          ChangeNotifierProvider<Auth>(
            create: (_) => Auth(),
          ),
        ],
        child: Consumer<Auth>(
          builder: (ctx, auth, _) => MaterialApp(
            key: UniqueKey(),
            title: "AGORApp",
            theme: ThemeData(
              useMaterial3: true,
              colorScheme: ColorScheme.fromSeed(
                seedColor: _purple,
                error: Color.fromRGBO(255, 0, 0, 0.7),
              ),
              primaryColor: _purple,
              fontFamily: 'Quicksand',
              textTheme: ThemeData.light().textTheme.apply(
                    fontFamily: 'Quicksand',
                  ).copyWith(
                    titleLarge: const TextStyle(
                      fontFamily: 'QuickSand',
                      fontWeight: FontWeight.w500,
                      fontSize: 18,
                      color: Colors.black,
                    ),
                    labelLarge: const TextStyle(color: Colors.white),
                  ),
              appBarTheme: AppBarTheme(
                backgroundColor: _purple,
                foregroundColor: Colors.white,
                titleTextStyle: const TextStyle(
                  fontFamily: 'QuickSand',
                  fontSize: 25,
                  fontWeight: FontWeight.bold,
                  color: Colors.white,
                ),
              ),
            ),
            home: auth.isAuth
                ? CategoriesScreen()
                : FutureBuilder(
                    future: auth.tryAutoLogin(),
                    builder: (ctx, authResultSnapshot) =>
                        authResultSnapshot.connectionState ==
                                ConnectionState.waiting
                            ? SplashScreen()
                            : LandingScreen(),
                  ),
            routes: {
              CategoriesScreen.route: (_) => CategoriesScreen(),
              PersonListScreen.route: (_) => PersonListScreen(),
              PersonDetail.route: (_) => PersonDetail(),
              AboutAgora.route: (_) => AboutAgora(),
              QuestionList.route: (_) => QuestionList(),
              SurveyList.route: (_) => SurveyList(),
              Question.route: (_) => Question(),
              Survey.route: (_) => Survey(),
              ExpiringVotes.route: (_) => ExpiringVotes(),
              Favourites.route: (_) => Favourites(),
              MonthlyScreen.route: (_) => MonthlyScreen(),
              Biannually.route: (_) => Biannually(),
              Annually.route: (_) => Annually(),
              FormConfirmation.route: (_) => FormConfirmation(),
              RequestFormScreen.route: (_) => RequestFormScreen(),
              SplashScreen.route: (_) => SplashScreen(),
              PerrsonProfile.route: (_) => PerrsonProfile(),
              EditProfile.route: (_) => EditProfile(),
              Pricing.route: (_) => Pricing(),
              TrendScreen.route: (_) => TrendScreen(),
              CityScreen.route: (_) => CityScreen(),
              ProvinceScreen.route: (_) => ProvinceScreen(),
              AllQuestionScreen.route: (_) => AllQuestionScreen(),
              LoginScreen.route: (_) => LoginScreen(),
              LandingScreen.route: (_) => LandingScreen(),
              VerifyScreen.route: (_) => VerifyScreen(),
              PasswordRequestScreen.route: (_) => PasswordRequestScreen(),
              PasswordResetScreen.route: (_) => PasswordResetScreen(),
              SignupScreen.route: (_) => SignupScreen(),
            },
            onUnknownRoute: (settings) {
              return MaterialPageRoute(
                builder: (context) => CategoriesScreen(),
              );
            },
          ),
        ));
  }
}
