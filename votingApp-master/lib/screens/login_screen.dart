import 'dart:convert';
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/http_exception.dart';
import '../providers/auth.dart';
import '../screens/verify_screen.dart';
import '../screens/passwordrequest_screen.dart';
import 'package:shared_preferences/shared_preferences.dart';

class LoginScreen extends StatefulWidget {
  static const String route = '/LoginScreen';

  @override
  _LoginScreenState createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  var _isInit = true;
  final _nameFoccusNode = new FocusNode();
  final _form = GlobalKey<FormState>();
  bool _passwordVisible = true;
  bool _isLoading = false;
  bool _checkValue = true;
  bool _isData = false;
  var _extractedUserData;

  Map<String, String> _data = {"email": "", "password": ""};

  @override
  void dispose() {
    _nameFoccusNode.dispose();
    super.dispose();
  }

  @override
  Future<void> didChangeDependencies() async {
    if (_isInit) {
      final prefs = await SharedPreferences.getInstance();
      if (prefs.containsKey('userDataRember')) {
        _extractedUserData = json.decode(
                prefs.getString('userDataRember') ?? '{}')
            as Map<String, Object>;
        setState(() {
          _isData = true;
        });
      }
    }
    _isInit = false;
    super.didChangeDependencies();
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

  Future<void> loginRemember() async {
    await Provider.of<Auth>(context, listen: false)
        .autoLoginRemember(_extractedUserData);
    final prefs = await SharedPreferences.getInstance();
    if (!_checkValue) prefs.remove('userDataRember');
  }

  Future<void> _submitForm() async {
    final isValid = _form.currentState!.validate();
    if (!isValid) return;
    _form.currentState!.save();
    print(_data['email']);
    print(_data['password']);
    setState(() {
      _isLoading = true;
    });
    try {
      await Provider.of<Auth>(context, listen: false).login(
          _data['email'] ?? '', _data['password'] ?? '', _checkValue);
    } on HttpException catch (error) {
      var errorMessage = 'Autenticazione fallita';
      if (error.toString().contains('EMAIL_EXISTS')) {
        errorMessage = 'Questo indirizzo e-mail è già in uso.';
      } else if (error.toString().contains('user not verified')) {
        errorMessage = 'Non sei verificato, verifica prima.';
        Navigator.pushReplacementNamed(context, VerifyScreen.route,
            arguments: _data['email'] ?? '');
      } else if (error.toString().contains('email not found')) {
        errorMessage = "Impossibile trovare un utente con quell'email.";
      } else if (error.toString().contains('incorrect password')) {
        errorMessage = 'Password errata.';
      }
      _showErrorDialog(errorMessage);
    } catch (error) {
      const errorMessage =
          "Non possiamo autenticarti. Per favore riprova più tardi.";
      _showErrorDialog(errorMessage);
    }
    setState(() {
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    return Scaffold(
      body: SingleChildScrollView(
        child: Column(
          children: <Widget>[
            Stack(
              children: <Widget>[
                Padding(
                  padding: const EdgeInsets.only(
                      top: 50.0, bottom: 70, left: 8, right: 8),
                  child: Center(
                    child: Container(
                      width: mediaQuery.size.width > 400
                          ? 400
                          : mediaQuery.size.width,
                      child: Image.asset(
                        'assets/images/logo.png',
                        fit: BoxFit.cover,
                      ),
                    ),
                  ),
                ),
                InkWell(
                  onTap: () => Navigator.of(context).pop(),
                  child: Padding(
                    padding: const EdgeInsets.only(top: 40.0, left: 15),
                    child: Icon(
                      Icons.arrow_back_ios,
                      size: 30,
                    ),
                  ),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.all(10.0),
              child: Text(
                'Login',
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 25,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey[700],
                ),
                softWrap: true,
                textAlign: TextAlign.center,
                overflow: TextOverflow.fade,
              ),
            ),
            if (_isData)
              InkWell(
                onTap: loginRemember,
                child: Padding(
                  padding: const EdgeInsets.only(left: 20.0, right: 20),
                  child: Card(
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Container(
                          width: mediaQuery.size.width - 120,
                          child: Padding(
                            padding: const EdgeInsets.all(10.0),
                            child: Text(
                              "Accedi come ${_extractedUserData['uName']}",
                              style: TextStyle(
                                fontFamily: 'QuickSand',
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                              softWrap: false,
                              overflow: TextOverflow.fade,
                            ),
                          ),
                        ),
                        Icon(
                          Icons.arrow_right,
                          size: 40,
                          color: Theme.of(context).primaryColor,
                        )
                      ],
                    ),
                  ),
                ),
              ),
            Padding(
              padding: const EdgeInsets.all(15.0),
              child: Text(
                "Si prega di inserire l'e-mail e la password.",
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 18,
                  fontWeight: FontWeight.normal,
                  color: Colors.grey[700],
                ),
                softWrap: true,
                textAlign: TextAlign.center,
                overflow: TextOverflow.fade,
              ),
            ),
            Padding(
              padding: const EdgeInsets.only(
                  top: 8.0, bottom: 8, right: 17, left: 17),
              child: Form(
                key: _form,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: <Widget>[
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: TextFormField(
                        decoration: InputDecoration(
                          labelText: "Email",
                          labelStyle: TextStyle(color: Colors.grey),
                          focusedBorder: OutlineInputBorder(
                            borderSide:
                                BorderSide(color: Colors.black, width: 1.0),
                          ),
                          focusedErrorBorder: OutlineInputBorder(
                            borderSide:
                                BorderSide(color: Colors.red, width: 1.0),
                          ),
                          errorBorder: OutlineInputBorder(
                            borderSide:
                                BorderSide(color: Colors.red, width: 1.0),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderSide:
                                BorderSide(color: Colors.black, width: 1.0),
                          ),
                        ),
                        textInputAction: TextInputAction.next,
                        keyboardType: TextInputType.emailAddress,
                        onFieldSubmitted: (_) {
                          FocusScope.of(context).requestFocus(_nameFoccusNode);
                        },
                        onSaved: (newValue) => _data['email'] = newValue ?? '',
                        validator: (value) {
                          final v = value ?? '';
                          if (v.isEmpty)
                            return "Si prega di fornire e-mail";
                          else if (!v.contains('@'))
                            return "E-mail non valido";
                          else
                            return null;
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: TextFormField(
                        decoration: InputDecoration(
                          labelText: "Password",
                          labelStyle: TextStyle(color: Colors.grey),
                          focusedBorder: OutlineInputBorder(
                            borderSide:
                                BorderSide(color: Colors.black, width: 1.0),
                          ),
                          focusedErrorBorder: OutlineInputBorder(
                            borderSide:
                                BorderSide(color: Colors.red, width: 1.0),
                          ),
                          errorBorder: OutlineInputBorder(
                            borderSide:
                                BorderSide(color: Colors.red, width: 1.0),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderSide:
                                BorderSide(color: Colors.black, width: 1.0),
                          ),
                          suffixIcon: IconButton(
                            icon: Icon(
                              // Based on passwordVisible state choose the icon
                              _passwordVisible
                                  ? Icons.visibility
                                  : Icons.visibility_off,
                              color: Theme.of(context).primaryColor,
                            ),
                            onPressed: () {
                              // Update the state i.e. toogle the state of passwordVisible variable
                              setState(() {
                                _passwordVisible = !_passwordVisible;
                              });
                            },
                          ),
                        ),
                        textInputAction: TextInputAction.done,
                        keyboardType: TextInputType.text,
                        focusNode: _nameFoccusNode,
                        obscureText: _passwordVisible,
                        onSaved: (newValue) =>
                            _data['password'] = newValue ?? '',
                        validator: (value) {
                          final v = value ?? '';
                          if (v.isEmpty)
                            return "Si prega di fornire la password";
                          else if (v.length < 8)
                            return "La dimensione della password deve essere di almeno 8 caratteri";
                          else
                            return null;
                        },
                      ),
                    ),
                    CheckboxListTile(
                      contentPadding: EdgeInsets.all(0),
                      title: Text("Ricordati di me"),
                      value: _checkValue,
                      onChanged: (newValue) {
                        setState(() {
                          _checkValue = newValue ?? false;
                        });
                      },
                      controlAffinity: ListTileControlAffinity
                          .leading, //  <-- leading Checkbox
                    ),
                    if (_isLoading)
                      Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: <Widget>[
                          CircularProgressIndicator(),
                        ],
                      )
                    else
                      Padding(
                        padding: const EdgeInsets.all(8.0),
                        child: FloatingActionButton.extended(
                          onPressed: () {
                            _submitForm();
                          },
                          label: Padding(
                            padding:
                                const EdgeInsets.only(left: 20.0, right: 20.0),
                            child: Text(
                              "LOGIN",
                              style: TextStyle(
                                  fontWeight: FontWeight.bold, fontSize: 18),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
            SizedBox(
              height: 20,
            ),
            Padding(
              padding: const EdgeInsets.all(8.0),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    "Ha dimenticato la password?",
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  InkWell(
                    onTap: () => {
                      Navigator.of(context)
                          .pushNamed(PasswordRequestScreen.route)
                    },
                    child: Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: Text(
                        "Clicca qui",
                        style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 14,
                            color: Colors.blue),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
