import 'package:flutter/material.dart';

class SurveyCard {
  final String surveyID;
  final String text;
  final String propossed;
  final DateTime endDate;
  final int likes;
  final int dislikes;

  const SurveyCard({
    required this.surveyID,
    required this.text,
    required this.propossed,
    required this.endDate,
    required this.likes,
    required this.dislikes,
  });
}
