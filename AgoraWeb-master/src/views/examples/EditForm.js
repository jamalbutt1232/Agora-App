import React, { Component } from "react";

import {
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
import { getToken } from "Provider/Auth";
import { cities, provinces } from "variables/province";

export class EditForm extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isLoading: false,
      pfID: null,
      name: "",
      image: "",
      profession: "",
      url: "",
      isURL: true,
      provinceID: 77,
      cityID: 6232,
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
    if (this.props.data !== undefined) {
      var data = this.props.data;
      this.setState({
        name: data.name,
        profession: data.designation,
        provinceID: data.provinceID,
        cityID: data.cityID,
        url: data.picture,
        pfID: data.pfID,
      });
    }
  }

  submitForm(e) {
    e.preventDefault();
    if (this.state.file === null && !this.state.isURL) {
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
    if (this.state.isURL) formdata.append("picture", this.state.url);
    else formdata.append("picture", this.state.image);
    formdata.append("designation", this.state.profession);
    formdata.append("pfID", this.state.pfID);
    formdata.append("isURL", this.state.isURL ? 1 : 0);

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: formdata,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/editFigure", requestOptions)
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
        <Card className="bg-white">
          <CardTitle>
            <h1 className="text-center pt-3">Edit details of character</h1>
            <h5 className="text-center pt-3">Fill out the following form</h5>
          </CardTitle>
          <Form className="p-4" onSubmit={this.submitForm}>
            <div className="" style={{ color: "#f5365c", textAlign: "center" }}>
              {this.state.errorText}
            </div>
            <Row>
              <Col md="6" className="pb-4">
                <FormGroup>
                  <Input
                    required
                    value={this.state.name}
                    onChange={(e) => {
                      this.setState({ name: e.target.value });
                    }}
                    placeholder="Full Nome Cognome"
                    type="text"
                  />
                </FormGroup>
              </Col>

              <Col md="6">
                <div className="custom-control custom-checkbox ">
                  <input
                    className="custom-control-input"
                    id="customCheck1"
                    type="checkbox"
                    checked={!this.state.isURL}
                    onChange={(e) => {
                      this.setState({ isURL: !e.target.checked });
                    }}
                  />
                  <label
                    className="custom-control-label"
                    htmlFor="customCheck1"
                  >
                    <h3>Change Image</h3>
                  </label>
                </div>
                {!this.state.isURL ? (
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
                ) : null}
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
                    Person Edited successfully.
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
      </div>
    );
  }
}

export default EditForm;
