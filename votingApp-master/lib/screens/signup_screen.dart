import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../dummy_data.dart';
import '../models/http_exception.dart';
import '../providers/auth.dart';
import '../screens/verify_screen.dart';

class SignupScreen extends StatefulWidget {
  static const String route = '/SignupScreen';

  @override
  _SignupScreenState createState() => _SignupScreenState();
}

class _SignupScreenState extends State<SignupScreen> {
  final _nameFoccusNode = new FocusNode();
  final _emailFoccusNode = new FocusNode();
  final _passwordFoccusNode = new FocusNode();
  final _form = GlobalKey<FormState>();
  bool _isLoading = false;
  bool _passwordVisible = true;
  var _genders = [
    {'name': "Maschio", 'value': 'm'},
    {'name': "Femmina", 'value': 'f'},
  ];
  var _genderValue = "m";
  var _provinceValue = "77";
  var _cityList = [];
  var _flag = true;

  var _cityValue = "6232";
  Map<String, String> _data = {
    "name": "",
    "email": "",
    "age": "",
    "password": ""
  };

  @override
  void initState() {
    CITY_LIST.forEach((element) {
      if (element['pID'] == _provinceValue) _cityList.add(element);
    });
    super.initState();
  }

  @override
  void dispose() {
    _nameFoccusNode.dispose();
    _emailFoccusNode.dispose();
    _passwordFoccusNode.dispose();
    super.dispose();
  }

  void _showSuccessDialog(String message) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Successo!'),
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

  Future<void> _submitForm() async {
    final isValid = _form.currentState!.validate();
    if (!isValid) return;
    _form.currentState!.save();
    print(_data['name']);
    print(_data['email']);
    print(_genderValue);
    print(_data['age']);
    print(_cityValue);
    print(_data['password']);
    setState(() {
      _isLoading = true;
    });
    try {
      await Provider.of<Auth>(context, listen: false).signup(
          _data['name'] ?? '',
          _data['age'] ?? '',
          _cityValue,
          _genderValue,
          _data['email'] ?? '',
          _data['password'] ?? '');

      Navigator.pushReplacementNamed(context, VerifyScreen.route,
          arguments: _data['email'] ?? '');
      _showSuccessDialog("Utente registrato! Verifica la tua email.");
    } on HttpException catch (error) {
      var errorMessage = 'Registrazione fallita';
      if (error.toString().contains('Duplicate entry')) {
        errorMessage = 'Questo indirizzo e-mail è già in uso.';
      } else if (error.toString().contains('INVALID_EMAIL')) {
        errorMessage = 'Questo non è un indirizzo e-mail valido.';
      } else if (error.toString().contains('WEAK_PASSWORD')) {
        errorMessage = 'Questa password è troppo debole.';
      } else if (error.toString().contains('EMAIL_NOT_FOUND')) {
        errorMessage = "Impossibile trovare un utente con quell'email.";
      } else if (error.toString().contains('INVALID_PASSWORD')) {
        errorMessage = "Password non valida";
      }
      _showErrorDialog(errorMessage);
    } catch (error) {
      const errorMessage =
          "Impossibile registrarti. Per favore riprova più tardi.";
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
                      top: 50.0, bottom: 8, left: 8, right: 8),
                  child: Center(
                    child: Container(
                      width: mediaQuery.size.width / 1.5 > 400
                          ? 400
                          : mediaQuery.size.width / 1.5,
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
              padding: const EdgeInsets.all(4.0),
              child: Text(
                'Registrati',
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
            Padding(
              padding: const EdgeInsets.all(4.0),
              child: Text(
                'Si prega di fornire le informazioni richieste',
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
                          labelText: "Nome e cognome",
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
                        keyboardType: TextInputType.text,
                        onFieldSubmitted: (_) {
                          FocusScope.of(context).requestFocus(_nameFoccusNode);
                        },
                        onSaved: (newValue) => _data['name'] = newValue ?? '',
                        validator: (value) {
                          if ((value ?? '').isEmpty)
                            return "Si prega di fornire il nome completo";
                          else
                            return null;
                        },
                      ),
                    ),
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
                        focusNode: _nameFoccusNode,
                        onFieldSubmitted: (_) {
                          FocusScope.of(context).requestFocus(_emailFoccusNode);
                        },
                        onSaved: (newValue) => _data['email'] = newValue ?? '',
                        validator: (value) {
                          final v = value ?? '';
                          if (v.isEmpty)
                            return "Si prega di fornire e-mail";
                          else if (!RegExp(
                                  r"^[a-zA-Z0-9.a-zA-Z0-9.!#$%&'*+-/=?^_`{|}~]+@[a-zA-Z0-9]+\.[a-zA-Z]+")
                              .hasMatch(v))
                            return "E-mail non valido";
                          else
                            return null;
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: FormField<String>(
                        builder: (FormFieldState<String> state) {
                          return InputDecorator(
                            decoration: InputDecoration(
                              labelText: "Sex",
                              labelStyle: TextStyle(color: Colors.grey),
                              focusedBorder: OutlineInputBorder(
                                borderSide:
                                    BorderSide(color: Colors.black, width: 1.0),
                              ),
                              enabledBorder: OutlineInputBorder(
                                borderSide:
                                    BorderSide(color: Colors.black, width: 1.0),
                              ),
                            ),
                            isEmpty: _genderValue == '',
                            child: DropdownButtonHideUnderline(
                              child: DropdownButton<String>(
                                value: _genderValue,
                                isDense: true,
                                onChanged: (String? newValue) {
                                  if (newValue == null) return;
                                  setState(() {
                                    _genderValue = newValue;
                                    state.didChange(newValue);
                                  });
                                },
                                items: _genders.map((dynamic value) {
                                  return DropdownMenuItem<String>(
                                    value: value['value'],
                                    child: Text(value['name']),
                                  );
                                }).toList(),
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: TextFormField(
                        decoration: InputDecoration(
                          labelText: "Age",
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
                        keyboardType: TextInputType.number,
                        focusNode: _emailFoccusNode,
                        onFieldSubmitted: (_) {
                          FocusScope.of(context)
                              .requestFocus(_passwordFoccusNode);
                        },
                        onSaved: (newValue) =>
                            _data['age'] = (newValue ?? '').toString(),
                        validator: (value) {
                          final v = value ?? '';
                          if (v.isEmpty)
                            return "Si prega di fornire l'età";
                          else if (int.tryParse(v) == null ||
                              int.parse(v) > 120)
                            return "Si prega di fornire un'età valida";
                          else if (int.parse(v) < 18)
                            return "Devi avere almeno 18 anni per registrarti";
                          else
                            return null;
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: FormField<String>(
                        builder: (FormFieldState<String> state) {
                          return InputDecorator(
                            decoration: InputDecoration(
                              labelText: "Provincia",
                              labelStyle: TextStyle(color: Colors.grey),
                              focusedBorder: OutlineInputBorder(
                                borderSide:
                                    BorderSide(color: Colors.black, width: 1.0),
                              ),
                              enabledBorder: OutlineInputBorder(
                                borderSide:
                                    BorderSide(color: Colors.black, width: 1.0),
                              ),
                            ),
                            isEmpty: _provinceValue == '',
                            child: DropdownButtonHideUnderline(
                              child: DropdownButton<String>(
                                value: _provinceValue,
                                isDense: true,
                                onChanged: (String? newValue) {
                                  if (newValue == null) return;
                                  setState(() {
                                    _provinceValue = newValue;
                                    state.didChange(newValue);
                                    _cityList = [];
                                    _flag = true;
                                    CITY_LIST.forEach((element) {
                                      if (element['pID'].toString() ==
                                          _provinceValue) {
                                        _cityList.add(element);
                                        if (_flag == true) {
                                          _cityValue =
                                              element['cID'].toString();
                                          _flag = false;
                                        }
                                      }
                                    });
                                  });
                                },
                                items: PROVINCE_LIST_N.map((dynamic value) {
                                  return DropdownMenuItem<String>(
                                    value: value['pID'],
                                    child: Text(value['name']),
                                  );
                                }).toList(),
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: FormField<String>(
                        builder: (FormFieldState<String> state) {
                          return InputDecorator(
                            decoration: InputDecoration(
                              labelText: "Città",
                              labelStyle: TextStyle(color: Colors.grey),
                              focusedBorder: OutlineInputBorder(
                                borderSide:
                                    BorderSide(color: Colors.black, width: 1.0),
                              ),
                              enabledBorder: OutlineInputBorder(
                                borderSide:
                                    BorderSide(color: Colors.black, width: 1.0),
                              ),
                            ),
                            isEmpty: _cityValue == '',
                            child: DropdownButtonHideUnderline(
                              child: DropdownButton<String>(
                                value: _cityValue,
                                isDense: true,
                                onChanged: (String? newValue) {
                                  if (newValue == null) return;
                                  setState(() {
                                    _cityValue = newValue;
                                    state.didChange(newValue);
                                  });
                                },
                                items: _cityList.map((dynamic value) {
                                  return DropdownMenuItem<String>(
                                    value: value['cID'],
                                    child: Text(value['name']),
                                  );
                                }).toList(),
                              ),
                            ),
                          );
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
                        obscureText: _passwordVisible,
                        focusNode: _passwordFoccusNode,
                        onSaved: (newValue) =>
                            _data['password'] = newValue ?? '',
                        validator: (value) {
                          String pattern =
                              r'^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9]).{8,}$';
                          RegExp regex = new RegExp(pattern);
                          final v = value ?? '';
                          if (v.isEmpty)
                            return "Si prega di fornire la password";
                          else if (v.length < 8)
                            return "La dimensione della password deve essere di almeno 8 caratteri";
                          else if (!regex.hasMatch(v))
                            return "Password Debole!";
                          else
                            return null;
                        },
                      ),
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
                              "REGISTER",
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
          ],
        ),
      ),
    );
  }
}
