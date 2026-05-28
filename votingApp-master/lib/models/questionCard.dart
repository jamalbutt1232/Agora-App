import 'package:flutter/material.dart';

class QuestionCard {
  final String questionID;
  final String text;
  final String propossed;
  final DateTime endDate;

  const QuestionCard({
    required this.questionID,
    required this.text,
    required this.propossed,
    required this.endDate,
  });
}
