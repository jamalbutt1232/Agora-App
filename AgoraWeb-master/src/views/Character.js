import React, { Component } from "react";
import {
  Container,
  Col,
  Row,
  FormGroup,
  Input,
  Form,
  Card,
  Label,
  FormText,
  Spinner,
  CardTitle,
  Button,
  CardFooter,
} from "reactstrap";

import FileBase64 from "react-file-base64";

import Header from "components/Headers/Header.js";
import { getToken } from "Provider/Auth";
import { provinces } from "variables/province";
import { cities } from "variables/province";

export class Character extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isLoading: false,
      name: "",
      image: "",
      profession: "",
      url: "",
      haveURL: false,
      provinceID: 108,
      cityID: 7915,
      recieved: false,
      success: false,
      file: null,
      errorText: "",
    };
    this.submitForm = this.submitForm.bind(this);
  }
  // Callback~
  getFiles(files) {
    this.setState({
      errorText: "",
      file: null,
    });
    var size = parseInt(files.size.split(" ")[0]);
    if (size > 500) {
      this.setState({
        errorText: "Image size should be no more than 500KB.",
      });
      return;
    }
    var type = files.type.split("/")[0];
    if (type !== "image") {
      this.setState({
        errorText: "Please select a valid image.",
      });
      return;
    }

    var base64 = files.base64.split(",")[1];
    this.setState({ image: base64, file: files });
  }
  componentDidMount() {
    if (this.props.location.params !== undefined) {
      var data = this.props.location.params;
      this.setState({
        name: data.name,
        profession: data.designation,
        provinceID: data.provinceID,
        cityID: data.cityID,
        url: data.picture,
        haveURL: true,
      });
    }
  }

  submitForm(e) {
    e.preventDefault();
    if (this.state.file === null) {
      this.setState({
        errorText: "Please select an image first.",
      });
      return;
    }

    this.mounted = true;
    this.setState({
      isLoading: true,
    });

    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());

    var formdata = new FormData();
    formdata.append("cityID", this.state.cityID);
    formdata.append("name", this.state.name);
    formdata.append("picture", this.state.image);
    formdata.append("designation", this.state.profession);

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: formdata,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/addFigure", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        if ("added succesfully" === result.message) {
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
              <h1 className="text-center pt-3">Inserisci un nuovo politico</h1>
              <h5 className="text-center pt-3">Compila il seguente modulo</h5>
            </CardTitle>
            <Form className="p-4" onSubmit={this.submitForm}>
              <div
                className=""
                style={{ color: "#f5365c", textAlign: "center" }}
              >
                {this.state.errorText}
              </div>
              <Row>
                <Col md="6" className="py-4">
                  <FormGroup>
                    <Input
                      required
                      value={this.state.name}
                      onChange={(e) => {
                        this.setState({ name: e.target.value });
                      }}
                      placeholder="Nome Cognome"
                      type="text"
                    />
                  </FormGroup>
                </Col>

                <Col md="6">
                  <FormGroup>
                    <Label for="image">Image</Label>
                    <br />
                    <FileBase64
                      multiple={false}
                      onDone={this.getFiles.bind(this)}
                    />
                    <FormText color="muted">
                      Please select an image file for the character to be added.
                    </FormText>
                  </FormGroup>
                </Col>
              </Row>
              <Row>
                <Col className="py-4">
                  <FormGroup>
                    <Input
                      required
                      value={this.state.profession}
                      onChange={(e) => {
                        this.setState({ profession: e.target.value });
                      }}
                      placeholder="Carica politica"
                      type="text"
                    />
                  </FormGroup>
                </Col>
                {this.state.haveURL ? (
                  <Col className="py-4">
                    <a href={this.state.url}>
                      <Button color="default" type="button">
                        Download Image
                      </Button>
                    </a>
                  </Col>
                ) : null}
              </Row>
              <Row>
                <Col>
                  <FormGroup>
                    <Label for="province">Provincia</Label>
                    <Input
                      value={this.state.provinceID}
                      type="select"
                      name="select"
                      onChange={(e) => {
                        this.setState({
                          provinceID: parseInt(e.target.value),
                        });
                        var flag = 0;
                        cities.forEach((element) => {
                          if (
                            element.pID === parseInt(e.target.value) &&
                            flag === 0
                          ) {
                            this.setState({
                              cityID: element.cID,
                            });
                            flag = 1;
                          }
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
                    <Label for="city">Comune</Label>
                    <Input
                      value={this.state.cityID}
                      type="select"
                      name="select"
                      onChange={(e) => {
                        this.setState({
                          cityID: parseInt(e.target.value),
                        });
                      }}
                      id="city"
                    >
                      {cities.map((item, i) =>
                        item.pID === this.state.provinceID ? (
                          <option value={item.cID} key={i}>
                            {item.name}
                          </option>
                        ) : null
                      )}
                    </Input>
                  </FormGroup>
                </Col>
              </Row>

              <CardFooter className="text-center">
                {this.state.recieved ? (
                  this.state.success ? (
                    <div className="p-1" style={{ color: "#2dce89" }}>
                      Person added successfully.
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

export default Character;
