import 'package:flutter/material.dart';

class PersonCard {
  final String personID;
  final String name;
  final String type;
  final String imageURL;
  final String cityID;
  final String cityName;
  final String provinceName;
  final bool isLiked;
  final bool isDisliked;
  final bool isGoldenvote;

  const PersonCard(
      {required this.personID,
      required this.name,
      required this.type,
      required this.imageURL,
      required this.cityID,
      required this.cityName,
      required this.provinceName,
      required this.isLiked,
      required this.isDisliked,
      required this.isGoldenvote
      });
}
