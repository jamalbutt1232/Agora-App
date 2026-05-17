import 'dart:convert';
import 'dart:async';
import 'package:votingapp/config/api_config.dart';

import 'package:flutter/widgets.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import '../models/http_exception.dart';

class Auth with ChangeNotifier {
  String? _token;
  String? _userId;
  String? _cId;
  String? _uName;
  String? _prem;
  String? _age;
  String? _gender;
  String? _email;

  bool get isAuth {
    return _token != null;
  }

  bool get isPremium {
    return _prem == '0' ? false : true;
  }

  String? get token {
    return _token;
  }

  String? get email {
    return _email;
  }

  String? get userName {
    return _uName;
  }

  String? get userAge {
    return _age;
  }

  String? get userGender {
    return _gender;
  }

  String? get cityId {
    return _cId;
  }

  String? get userId {
    return _userId;
  }

  Future<void> signup(String name, String age, String cId, String gender,
      String email, String password) async {
    final url = "${ApiConfig.baseUrl}/auth/signup";

    try {
      final response = await http.post(Uri.parse(url), body: {
        'uName': name,
        'cID': cId,
        'email': email,
        "gender": gender,
        'age': age,
        'pass': password,
      });
      final responseData = json.decode(response.body);
      print(responseData);
      if (responseData['error'] != null) {
        if (responseData['exception'] != null)
          throw HttpException(responseData['exception']);
        throw HttpException(responseData['error']);
      }
    } catch (error) {
      throw error;
    }
  }

  Future<void> editProfile(
      String name, String age, String cId, String gender) async {
    final url = "${ApiConfig.baseUrl}/user/changeDetails";

    try {
      final response = await http.post(Uri.parse(url), body: {
        'uName': name,
        'cID': cId,
        'email': _email,
        "gender": gender,
        'age': age,
      }, headers: {
        'Authorization': 'Bearer $_token',
      });
      final responseData = json.decode(response.body);
      print(responseData);
      _cId = cId;
      _uName = name;
      _age = age;
      _gender = gender;

      final prefs = await SharedPreferences.getInstance();
      final userData = json.encode(
        {
          'token': _token,
          'cId': _cId,
          'uName': _uName,
          'prem': _prem,
          'age': _age,
          'email': _email,
          'gender': _gender,
          'userId': _userId,
        },
      );
      prefs.setString('userData', userData);
      if (prefs.containsKey('userDataRember')) {
        prefs.remove('userDataRember');
        prefs.setString('userDataRember', userData);
      }
    } catch (error) {
      throw error;
    }
  }

  Future<void> login(String email, String password, bool remember) async {
    final url = "${ApiConfig.baseUrl}/auth/login";

    try {
      final response = await http.post(Uri.parse(url), body: {
        'email': email,
        'pass': password,
      });
      print("Responce from url recieved");
      final responseData = json.decode(response.body);
      print(responseData);
      if (responseData['error'] != null) {
        throw HttpException(responseData['error']);
      }
      _token = responseData['token'];
      _cId = responseData['cityID'].toString();
      _uName = responseData['uName'];
      _prem = responseData['premiumUser'].toString();
      _age = responseData['age'].toString();
      _gender = responseData['gender'];
      _email = email;
      _userId = responseData['userID'].toString();
      notifyListeners();
      final prefs = await SharedPreferences.getInstance();
      final userData = json.encode(
        {
          'token': _token,
          'cId': _cId,
          'uName': _uName,
          'prem': _prem,
          'age': _age,
          'email': _email,
          'gender': _gender,
          'userId': _userId,
        },
      );
      prefs.setString('userData', userData);
      prefs.remove('userDataRember');
      if (remember) {
        prefs.setString('userDataRember', userData);
      }
    } catch (error) {
      throw error;
    }
  }

  Future<void> verify(String email, String password) async {
    final url = "${ApiConfig.baseUrl}/auth/verify";

    try {
      final response = await http.post(Uri.parse(url), body: {
        'email': email,
        'vCode': password,
      });
      print("Responce from url recieved");
      final responseData = json.decode(response.body);
      if (responseData['rows affected'] == null) throw HttpException("");
      if (responseData['rows affected'] != null &&
          responseData['rows affected'].toString() != '1') {
        throw HttpException("");
      }
    } catch (error) {
      throw error;
    }
  }

  Future<void> resetRequest(String email) async {
    final url = "${ApiConfig.baseUrl}/auth/requestReset";

    try {
      final response = await http.post(Uri.parse(url), body: {
        'email': email,
      });
      print("Responce from url recieved");
      final responseData = json.decode(response.body);
      print(responseData);
      if (responseData['error'] != null) {
        if (responseData['exception'] != null)
          throw HttpException(responseData['exception']);
        throw HttpException(responseData['error']);
      }
    } catch (error) {
      throw error;
    }
  }

  Future<void> resetPassword(
      String email, String vCode, String password) async {
    final url = "${ApiConfig.baseUrl}/auth/resetPassword";

    try {
      final response = await http.post(Uri.parse(url), body: {
        'email': email,
        'vCode': vCode,
        'password': password,
      });
      print("Responce from url recieved");
      final responseData = json.decode(response.body);
      print(responseData);
      if (responseData['error'] != null) {
        if (responseData['exception'] != null)
          throw HttpException(responseData['exception']);
        throw HttpException(responseData['error']);
      }
    } catch (error) {
      throw error;
    }
  }

  Future<void> autoLoginRemember(Map<String, dynamic> extractedUserData) async {
    _token = extractedUserData['token'] as String?;
    _cId = extractedUserData['cId'] as String?;
    _uName = extractedUserData['uName'] as String?;
    _prem = extractedUserData['prem'] as String?;
    _email = extractedUserData['email'] as String?;
    _age = extractedUserData['age'] as String?;
    _gender = extractedUserData['gender'] as String?;
    _userId = extractedUserData['userId'] as String?;
    notifyListeners();
    return;
  }

  Future<bool> tryAutoLogin() async {
    final prefs = await SharedPreferences.getInstance();
    if (!prefs.containsKey('userData')) {
      return false;
    }
    final raw = prefs.getString('userData');
    if (raw == null) return false;
    final extractedUserData = json.decode(raw) as Map<String, dynamic>;

    _token = extractedUserData['token'] as String?;
    _cId = extractedUserData['cId'] as String?;
    _uName = extractedUserData['uName'] as String?;
    _prem = extractedUserData['prem'] as String?;
    _email = extractedUserData['email'] as String?;
    _age = extractedUserData['age'] as String?;
    _gender = extractedUserData['gender'] as String?;
    _userId = extractedUserData['userId'] as String?;
    notifyListeners();
    return true;
  }

  Future<void> logout() async {
    _token = null;
    _userId = null;
    notifyListeners();
    final prefs = await SharedPreferences.getInstance();
    prefs.remove('userData');
  }
}
