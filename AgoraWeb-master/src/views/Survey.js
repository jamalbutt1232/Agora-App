import React, { Component } from "react";

import {
  Container,
  Form,
  FormGroup,
  Input,
  Label,
  Spinner,
  Button,
  Card,
  CardTitle,
  CardFooter,
  Row,
  Col,
} from "reactstrap";

import Header from "components/Headers/Header.js";
import { getToken } from "Provider/Auth";

export class Survey extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isLoading: false,
      text: "",
      date: "",
      time: "",
      proposed: "",
      recieved: false,
      success: false,
      errorText: "",
      errorText2: "",
    };
    this.submitForm = this.submitForm.bind(this);
  }

  submitForm(e) {
    e.preventDefault();
    this.setState({ errorText: "", errorText2: "" });

    var future = new Date(this.state.date + " " + this.state.time);
    var now = new Date();
    if (now.getTime() > future.getTime()) {
      this.setState({ errorText2: "Please select a date from future." });
      return;
    }

    this.mounted = true;
    this.setState({
      isLoading: true,
    });

    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());
    var formdata = new FormData();
    formdata.append("sText", this.state.text);
    formdata.append("details", this.state.proposed);
    formdata.append("endDate", this.state.date + " " + this.state.time + ":00");
    formdata.append("srbv", "1");
    formdata.append("resultsPublic", "1");

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: formdata,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/addSurvey", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        if (result.message === "added succesfully") {
          if (this.mounted) {
            this.setState({
              isLoading: false,
              success: true,
              recieved: true,
            });
          }
        } else if (this.mounted) {
          this.setState({
            isLoading: false,
            recieved: true,
            success: false,
          });
        }
      })
      .catch((error) => {
        if (this.mounted) {
          this.setState({
            isLoading: false,
          });
        }
      });
  }

  componentWillUnmount() {
    this.mounted = false;
  }

  render() {
    return (
      <div>
        <Header />
        {/* Page content */}
        <Container className="mt--7" fluid>
          <Card className="bg-white">
            <CardTitle>
              <h1 className="text-center pt-3">
                Richiedi un nuovo sondaggio
              </h1>
              <h5 className="text-center pt-3">Compila il seguente modulo</h5>
            </CardTitle>
            <Form className="p-4" onSubmit={this.submitForm}>
              <Row>
                <Col>
                  <FormGroup>
                    <Input
                      className="resize-none"
                      id="surveyText"
                      placeholder="Scrivi qui il tuo sondaggio ..."
                      type="textarea"
                      rows="5"
                      onChange={(e) => {
                        this.setState({ text: e.target.value });
                      }}
                      required
                    />
                  </FormGroup>
                </Col>
              </Row>
              <Row>
                <div className="px-3" style={{ color: "#f5365c" }}>
                  {this.state.errorText2}
                </div>
              </Row>
              <Row>
                <Col>
                  <FormGroup>
                    <Label for="expiryDate">Scadenza delle votazioni</Label>
                    <Input
                      type="date"
                      name="expiryDate"
                      id="Expiry Date"
                      onChange={(e) => {
                        this.setState({ date: e.target.value });
                      }}
                      placeholder="date placeholder"
                      required
                    />
                  </FormGroup>
                </Col>
                <Col>
                  <FormGroup>
                    <Label for="expiryDate">
                      Orario termine delle votazioni
                    </Label>
                    <Input
                      type="time"
                      onChange={(e) => {
                        this.setState({ time: e.target.value });
                      }}
                      name="expirytime"
                      id="Expiry time"
                      placeholder="date placeholder"
                      required
                    />
                  </FormGroup>
                </Col>
              </Row>
              <Row>
                <Col>
                  <FormGroup>
                    <Label for="proposed">Proposto</Label>
                    <Input
                      type="text"
                      onChange={(e) => {
                        this.setState({ proposed: e.target.value });
                      }}
                      name="proposed"
                      id="proposed"
                      placeholder="Proposto"
                      required
                    />
                  </FormGroup>
                </Col>
              </Row>

              <CardFooter className="text-center">
                {this.state.recieved ? (
                  this.state.success ? (
                    <div className="p-1" style={{ color: "#2dce89" }}>
                      Survey added successfully.
                    </div>
                  ) : (
                    <div className="p-1" style={{ color: "#f5365c" }}>
                      Something went wrong please try again later.
                    </div>
                  )
                ) : null}
                {this.state.isLoading ? (
                  <Spinner animation="border" variant="primary" />
                ) : (
                  <Button color="default" type="submit">
                    Submit
                  </Button>
                )}
              </CardFooter>
            </Form>
          </Card>
        </Container>
      </div>
    );
  }
}

export default Survey;
