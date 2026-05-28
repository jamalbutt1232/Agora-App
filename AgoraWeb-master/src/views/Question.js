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
  Table,
  Col,
} from "reactstrap";

import Header from "components/Headers/Header.js";
import { provinces } from "variables/province";
import { cities } from "variables/province";
import { getToken } from "Provider/Auth";

export class Question extends Component {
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
      provinceID: 108,
      errorText: "",
      errorText2: "",
      checkedItems: new Map(),
    };
    this.handleCity = this.handleCity.bind(this);
    this.selectAll = this.selectAll.bind(this);
    this.submitForm = this.submitForm.bind(this);
  }

  handleCity(e) {
    const item = e.target.name;
    const isChecked = e.target.checked;
    this.setState((prevState) => ({
      checkedItems: prevState.checkedItems.set(item, isChecked),
    }));
  }

  selectAll(e) {
    const isChecked = e.target.checked;
    cities.forEach((element) => {
      if (element.pID === this.state.provinceID)
        this.setState((prevState) => ({
          checkedItems: prevState.checkedItems.set(
            element.cID.toString(),
            isChecked
          ),
        }));
    });
  }

  submitForm(e) {
    e.preventDefault();
    this.setState({ errorText: "", errorText2: "" });
    var list = [];
    this.state.checkedItems.forEach(function (value, key) {
      if (value === true) {
        list.push(parseInt(key));
      }
    });
    var future = new Date(this.state.date + " " + this.state.time);
    var now = new Date();
    if (now.getTime() > future.getTime()) {
      this.setState({ errorText2: "Please select a date from future." });
      return;
    }
    if (list.length === 0) {
      this.setState({ errorText: "Atleast one città must be selected" });
      return;
    }

    this.mounted = true;
    this.setState({
      isLoading: true,
    });

    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());
    var formdata = new FormData();
    formdata.append("cityID", list.toString());
    formdata.append("qText", this.state.text);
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

    fetch("https://myadminapp.xyz/admin/addQuestion", requestOptions)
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
                Richiedi una nuova consultazione
              </h1>
              <h5 className="text-center pt-3">Compila il seguente modulo</h5>
            </CardTitle>
            <Form className="p-4" onSubmit={this.submitForm}>
              <Row>
                <Col>
                  <FormGroup>
                    <Input
                      className="resize-none"
                      id="questionText"
                      placeholder="Scrivi qui il quesito ..."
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
                    <Label for="province">Provincia</Label>
                    <Input
                      type="select"
                      name="select"
                      onChange={(e) => {
                        this.setState({
                          provinceID: parseInt(e.target.value),
                          checkedItems: new Map(),
                        });
                      }}
                      id="province"
                    >
                      {provinces.map((item, i) => (
                        <option value={item.pID} key={i}>
                          {item.name}
                        </option>
                      ))}
                    </Input>
                  </FormGroup>
                </Col>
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
              <Row>
                <Col>
                  <div className="" style={{ color: "#f5365c" }}>
                    {this.state.errorText}
                  </div>
                  <Card className="limited-height">
                    <Table className="align-items-center" responsive>
                      <thead className="thead-light">
                        <tr>
                          <th scope="col">
                            <div className="custom-control custom-checkbox">
                              <input
                                className="custom-control-input"
                                id={"selectAll"}
                                type="checkbox"
                                onChange={this.selectAll}
                              />
                              <label
                                className="custom-control-label"
                                htmlFor="selectAll"
                              >
                                Select All/Cities
                              </label>
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {cities.map((item, i) =>
                          item.pID === this.state.provinceID ? (
                            <tr key={i}>
                              <td>
                                <div className="custom-control custom-checkbox">
                                  <input
                                    className="custom-control-input"
                                    id={"checkbox" + i}
                                    type="checkbox"
                                    checked={
                                      this.state.checkedItems.get(
                                        item.cID.toString()
                                      ) || ""
                                    }
                                    onChange={this.handleCity}
                                    name={item.cID}
                                  />
                                  <label
                                    className="custom-control-label"
                                    htmlFor={"checkbox" + i}
                                  >
                                    {item.name}
                                  </label>
                                </div>
                              </td>
                            </tr>
                          ) : null
                        )}
                      </tbody>
                    </Table>
                  </Card>
                </Col>
              </Row>

              <CardFooter className="text-center">
                {this.state.recieved ? (
                  this.state.success ? (
                    <div className="p-1" style={{ color: "#2dce89" }}>
                      Question added successfully.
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

export default Question;
