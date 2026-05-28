import 'package:flutter/material.dart';
import 'package:votingapp/config/api_config.dart';

import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:provider/provider.dart';

import '../providers/auth.dart';
import '../models/suggestions.dart';
import '../dummy_data.dart';

class RequestFormScreen extends StatefulWidget {
  static const String route = '/RequestForm';
  @override
  _RequestFormScreenState createState() => _RequestFormScreenState();
}

class _RequestFormScreenState extends State<RequestFormScreen> {
  var _isLoading = false;
  String _base64Image = defaultAvatar;
  final _nameFoccusNode = new FocusNode();
  final _profFoccusNode = new FocusNode();
  final _form = GlobalKey<FormState>();

  var _provinceValue = "108";
  var _cityList = [];
  var _flag = true;

  var _cityValue = "7915";
  var _editedSuggestion = new Suggestions("", "", "");

  @override
  void dispose() {
    _nameFoccusNode.dispose();
    _profFoccusNode.dispose();
    super.dispose();
  }

  @override
  void initState() {
    CITY_LIST.forEach((element) {
      if (element['pID'] == _provinceValue) _cityList.add(element);
    });
    super.initState();
  }
/*
  chooseImage() {
    setState(() {
      try {
        _file = ImagePicker.pickImage(
            source: ImageSource.gallery, maxHeight: 640, maxWidth: 480);
      } catch (_) {}
    });
  }
  */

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

  Widget showImage() {
    // Image picker flow was legacy/commented; use default avatar until restored.
    return const Icon(
      Icons.collections,
      color: Colors.white,
      size: 100,
    );
  }

  void _submitForm(BuildContext ctx) async {
    final isValid = _form.currentState!.validate();
    if (!isValid) return;

    _form.currentState!.save();
    setState(() {
      _isLoading = true;
    });
    print(_editedSuggestion.name + " " + _editedSuggestion.surName);
    print(_editedSuggestion.profession);
    print(_base64Image);
    print(_cityValue);
    await addSuggestion();
  }

  Future<void> addSuggestion() async {
    var url = '${ApiConfig.baseUrl}/user/suggestFigure';

    try {
      final response = await http.post(Uri.parse(url), body: {
        'name': _editedSuggestion.name + " " + _editedSuggestion.surName,
        'picture': _base64Image,
        'designation': _editedSuggestion.profession,
        'cityID': _cityValue,
      }, headers: {
        'Authorization':
            'Bearer ${Provider.of<Auth>(context, listen: false).token ?? ''}',
      });
      final extractedData = json.decode(response.body);
      print(extractedData['message']);
      print(extractedData);
      if (extractedData['message'] == "inserted") {
        Navigator.of(context).pop();
        _showSuccessDialog("Suggestion submitted successfully.");
      } else {
        _showErrorDialog("Something went wrong! Please try again later.");
        setState(() {
          _isLoading = false;
        });
      }
    } catch (error) {
      print(error);
      _showErrorDialog("Something went wrong! Please try again later.");
      setState(() {
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(10),
                bottomRight: Radius.circular(10))),
        centerTitle: true,
        elevation: 0.0,
        title: Text("AGORApp",
            style: Theme.of(context).appBarTheme.titleTextStyle),
      ),
      body: SingleChildScrollView(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Padding(
              padding: const EdgeInsets.all(15.0),
              child: Text(
                "Non riesci a trovare chi stai cercando?",
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 25,
                  fontWeight: FontWeight.bold,
                ),
                textAlign: TextAlign.center,
                overflow: TextOverflow.fade,
                softWrap: true,
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(15.0),
              child: Text(
                "Puoi richiedere l'inserimento di un personaggio politico nazionale compilando la richiesta in tutti i campi obbligatori. Agorà si riserva di cancellare l'iscrizione degli utenti che deliberatamente faranno richiesta di politici non italiani, inesistenti o di fantasia.",
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 18,
                ),
                textAlign: TextAlign.center,
                overflow: TextOverflow.fade,
                softWrap: true,
              ),
            ),
            InkWell(
              onTap: () {},
              child: CircleAvatar(
                radius: 70,
                child: showImage(),
                backgroundColor: Theme.of(context).primaryColor,
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(15.0),
              child: Text(
                "Carica una immagine",
                style: TextStyle(
                  fontFamily: 'OpenSans',
                  fontSize: 18,
                ),
                textAlign: TextAlign.center,
                overflow: TextOverflow.fade,
                softWrap: true,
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
                          labelText: "Nome",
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
                        onSaved: (newValue) =>
                            _editedSuggestion.name = newValue ?? '',
                        validator: (value) {
                          if ((value ?? '').isEmpty)
                            return "Campo obbligatorio";
                          else
                            return null;
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: TextFormField(
                        decoration: InputDecoration(
                          labelText: "Cognome",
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
                        focusNode: _nameFoccusNode,
                        onFieldSubmitted: (_) {
                          FocusScope.of(context).requestFocus(_profFoccusNode);
                        },
                        onSaved: (newValue) =>
                            _editedSuggestion.surName = newValue ?? '',
                        validator: (value) {
                          if ((value ?? '').isEmpty)
                            return "Campo obbligatorio";
                          else
                            return null;
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(8.0),
                      child: TextFormField(
                        decoration: InputDecoration(
                          labelText: "Carica Politica",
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
                        keyboardType: TextInputType.text,
                        focusNode: _profFoccusNode,
                        onSaved: (newValue) =>
                            _editedSuggestion.profession = newValue ?? '',
                        validator: (value) {
                          if ((value ?? '').isEmpty)
                            return "Campo obbligatorio";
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
                                items: PROVINCE_LIST.map((dynamic value) {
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
                      Row(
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
                            _submitForm(context);
                          },
                          label: Padding(
                            padding:
                                const EdgeInsets.only(left: 20.0, right: 20.0),
                            child: Text(
                              "INVIA",
                              style: TextStyle(fontWeight: FontWeight.bold),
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
