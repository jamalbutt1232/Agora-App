import 'package:flutter/material.dart';

class GoldenPersonCard {
  final String personID;
  final String name;
  final String type;
  final String imageURL;
  final String cityID;
  final String cityName;
  final String provinceName;
  final String freq;

  const GoldenPersonCard(
      {required this.personID,
      required this.name,
      required this.type,
      required this.imageURL,
      required this.cityID,
      required this.cityName,
      required this.provinceName,
      required this.freq});
}
