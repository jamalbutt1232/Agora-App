import 'package:flutter/material.dart';

class NewReport extends StatefulWidget {
  final Function addTx;

  NewReport(this.addTx);
  @override
  _NewReportState createState() => _NewReportState();
}

class _NewReportState extends State<NewReport> {
  final _textController = TextEditingController();
  final _textNode = new FocusNode();
  var _isLoading = false;
  void _submitData() async {
    if (_textController.text.isEmpty) {
      return;
    }
    final enteredText = _textController.text;

    if (enteredText.isEmpty) {
      return;
    }
    setState(() {
      _isLoading = true;
    });
    FocusScope.of(context).requestFocus(FocusNode());
    await widget.addTx(enteredText);
    setState(() {
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      child: Card(
        elevation: 5,
        child: Container(
          padding: EdgeInsets.all(10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: <Widget>[
              Padding(
                padding: const EdgeInsets.all(8.0),
                child: Text(
                  "Per cortesia invia un messaggio di massimo 100 caratteri, segnalando eventuali errori riguardo questo politico. Correggeremo i dati al piu' presto.",
                  style: Theme.of(context).textTheme.displayLarge,
                ),
              ),
              TextField(
                keyboardType: TextInputType.multiline,
                minLines: 1,
                maxLines: 3,
                autocorrect: true,
                maxLength: 100,
                autofocus: true,
                focusNode: _textNode,
                decoration: InputDecoration(labelText: 'Messaggio'),
                controller: _textController,
                onSubmitted: (_) => _submitData(),
              ),
              Padding(
                padding: EdgeInsets.only(
                    bottom: MediaQuery.of(context).viewInsets.bottom,
                    top: 8,
                    right: 8,
                    left: 8),
                child: _isLoading
                    ? Padding(
                        padding: const EdgeInsets.all(8.0),
                        child: Center(child: CircularProgressIndicator()),
                      )
                    : ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Theme.of(context).primaryColor,
                          foregroundColor: Colors.white,
                        ),
                        onPressed: _submitData,
                        child: Text('Invia messaggio'),
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
