import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../dummy_data.dart';
import '../models/http_exception.dart';
import '../providers/auth.dart';

class EditProfile extends StatefulWidget {
  static const String route = '/EditProfile';

  @override
  State<EditProfile> createState() => _EditProfileState();
}

class _EditProfileState extends State<EditProfile> {
  final _nameFoccusNode = new FocusNode();
  final _form = GlobalKey<FormState>();
  bool _isLoading = false;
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
    "age": "",
  };

  @override
  void initState() {
    final auth = Provider.of<Auth>(context, listen: false);
    _cityValue = auth.cityId ?? '6232';
    final value = int.tryParse(auth.cityId ?? '');
    if (value != null) {
      _provinceValue = CITY_LIST[value - 1]['pID'].toString();
    }
    CITY_LIST.forEach((element) {
      if (element['pID'].toString() == _provinceValue) _cityList.add(element);
    });
    _genderValue = auth.userGender ?? 'm';
    super.initState();
  }

  @override
  void dispose() {
    _nameFoccusNode.dispose();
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
    print(_genderValue);
    print(_data['age']);
    print(_cityValue);
    setState(() {
      _isLoading = true;
    });
    try {
      await Provider.of<Auth>(context, listen: false).editProfile(
        _data['name'] ?? '',
        _data['age'] ?? '',
        _cityValue,
        _genderValue,
      );
      Navigator.of(context).popUntil(ModalRoute.withName('/'));
      _showSuccessDialog("Profilo aggiornato con successo.");
    } on HttpException {
      var errorMessage = 'Aggiornamento del profilo non riuscito';
      _showErrorDialog(errorMessage);
    } catch (error) {
      const errorMessage =
          "Impossibile aggiornare il profilo. Per favore riprova più tardi.";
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
      appBar: AppBar(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(10),
                bottomRight: Radius.circular(10))),
        centerTitle: true,
        elevation: 0.0,
        title: Text(
          'Modifica Profilo',
          style: Theme.of(context).appBarTheme.titleTextStyle,
        ),
      ),
      body: SingleChildScrollView(
        child: Column(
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
                        initialValue:
                            Provider.of<Auth>(context, listen: false).userName,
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
                        textInputAction: TextInputAction.done,
                        initialValue:
                            Provider.of<Auth>(context, listen: false).userAge,
                        keyboardType: TextInputType.number,
                        focusNode: _nameFoccusNode,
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
                              "MODIFICARE",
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
