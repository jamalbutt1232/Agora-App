import React, { Component } from "react";

import {
  Button,
  Card,
  CardHeader,
  FormGroup,
  InputGroup,
  Input,
  Spinner,
  CardBody,
  Label,
  CardTitle,
  Table,
  Container,
  Row,
  Col,
  CardFooter,
} from "reactstrap";

import Header from "components/Headers/Header.js";
import { getToken } from "Provider/Auth";

export class SurveyStat extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isSurveySelected: false,
      isLoadingDetails: false,
      isDeleteing: false,
      surveyID: null,
      text: "",
      expiry: "",
      errorText: "",
      errorText2: "",
      filteredLikes: "Apply filter",
      filteredDislikes: "Apply filter",
      filterAge: false,
      filterGender: false,
      gender: "m",
      isLoadingFilter: false,
      minAge: "18",
      maxAge: "100",
      haveList: false,
      SurveyList: [],
      SurveyListS: [],
    };
    this.getTrendSurvey = this.getTrendSurvey.bind(this);
    this.handleChange = this.handleChange.bind(this);
    this.getFilteredData = this.getFilteredData.bind(this);
    this.deleteSurvey = this.deleteSurvey.bind(this);
  }
  deleteSurvey() {
    var r = window.confirm(
      'Are you sure you want to delete "' + this.state.text + '"?'
    );
    if (r !== true) {
      return;
    }
    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());
    this.mounted = true;
    this.setState({
      isDeleteing: true,
    });
    var formdata = new FormData();
    formdata.append("sID", this.state.surveyID);

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: formdata,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/deleteSurvey", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        if (this.mounted) {
          this.setState({
            isDeleteing: false,
          });
        }
        if (result.message === "deleted") {
          window.location.href = "/";
        } else {
          this.setState({
            errorText2: "Something went wrong please try again later.",
          });
        }
      })
      .catch((error) => {
        if (this.mounted) {
          this.setState({
            isDeleteing: false,
          });
        }
      });
  }

  getFilteredData() {
    this.setState({ errorText: "" });
    var min = parseInt(this.state.minAge);
    var max = parseInt(this.state.maxAge);
    if (!this.state.filterAge) {
      min = 18;
      max = 100;
    }
    if (min > max || min < 18 || max < 18 || min > 100 || max > 100) {
      this.setState({
        errorText:
          "Please enter a valid minimum and maximum age. No less than 18 and no more than 100.",
      });
      return;
    }

    this.mounted = true;
    this.setState({
      isLoadingFilter: true,
    });

    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());

    var formdata = new FormData();
    formdata.append("sID", this.state.surveyID);
    formdata.append("minAge", min);
    formdata.append("maxAge", max);
    formdata.append("filterGender", this.state.filterGender ? 1 : 0);
    formdata.append("gender", this.state.gender);
    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: formdata,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/getSurveysFiltered", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        if (this.mounted) {
          this.setState({
            filteredLikes: 0,
            filteredDislikes: 0,
          });
        }
        result.forEach((element) => {
          if (element?.count_false) {
            if (this.mounted)
              this.setState({
                filteredDislikes: element?.count_false,
              });
          }
          if (element?.count_true) {
            if (this.mounted)
              this.setState({
                filteredLikes: element?.count_true,
              });
          }
        });
        if (this.mounted) {
          this.setState({
            isLoadingFilter: false,
          });
        }
      })
      .catch((error) => {
        if (this.mounted) {
          this.setState({
            isLoadingFilter: false,
          });
        }
      });
  }


  componentDidMount() {
    this.setState({
      haveList: false,
    });
    this.mounted = true;

    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/getSurveys", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        if (this.mounted) {
          this.setState({
            haveList: true,
            SurveyList: result.sort(function (a, b) {
              var textA = a.endDate.toUpperCase();
              var textB = b.endDate.toUpperCase();
              return textA < textB ? -1 : textA > textB ? 1 : 0;
            }),
            SurveyListS: result.sort(function (a, b) {
              var textA = a.endDate.toUpperCase();
              var textB = b.endDate.toUpperCase();
              return textA < textB ? -1 : textA > textB ? 1 : 0;
            }),
          });
        }
      })
      .catch((error) => {
        if (this.mounted)
          this.setState({
            haveList: true,
          });
      });
  }

  getTrendSurvey(item) {
    this.setState({
      filteredLikes: "Apply filter",
      filteredDislikes: "Apply filter",
      filterAge: false,
      filterGender: false,
      gender: "m",
      minAge: "18",
      maxAge: "100",
      isSurveySelected: true,
      surveyID: item.surveyID,
      text: item.surveyText,
      expiry: item.endDate,
    });
  }
  handleChange(e) {
    let currentList = [];
    let newList = [];
    if (e.target.value !== "") {
      currentList = this.state.SurveyList;
      newList = currentList.filter((item) => {
        const lc = item.surveyText.toLowerCase();
        const filter = e.target.value.toLowerCase();
        return lc.includes(filter);
      });
    } else {
      newList = this.state.SurveyList;
    }
    this.setState({
      SurveyListS: newList,
    });
  }

  componentWillUnmount() {
    this.mounted = false;
  }
  render() {
    return (
      <>
        <Header />
        {/* Page content */}
        <Container className="mt--7" fluid>
          <Card className=" p-2 bg-default limited-height">
            <Row>
              <Col className="col-12 col-md-6">
                <FormGroup>
                  <InputGroup className="mb-1 bg-default">
                    {this.state.haveList ? (
                      <Input
                        className="bg-default text-secondary"
                        onChange={this.handleChange}
                        placeholder="Search"
                        type="text"
                      />
                    ) : (
                      <Input
                        disabled
                        className="bg-default"
                        placeholder="Search"
                        type="text"
                      />
                    )}
                  </InputGroup>
                </FormGroup>
              </Col>
              <Col className="col-12 col-md-6">
                <div className="text-center p-3 text-secondary">
                  Numero di sondaggi: {this.state.SurveyList.length}
                </div>
              </Col>
            </Row>
            {this.state.haveList && !this.state.isLoadingDetails ? (
              <Table className="align-items-center table-dark" responsive>
                {this.state.SurveyList.length === 0 ? (
                  <thead className="thead-dark text-center">
                    <tr>
                      <th scope="col" className="text-secondary">
                        Nessun sondaggio da mostrare.
                      </th>
                    </tr>
                  </thead>
                ) : (
                  <>
                    <thead className="thead-dark">
                      <tr>
                        <th className="text-center" scope="col">
                          Azione
                        </th>
                        <th scope="col">Data di fine del sondaggio</th>
                        <th scope="col">Proposto</th>
                        <th scope="col">Testo del sondaggio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {this.state.SurveyListS.map((item, index) => (
                        <tr key={item.surveyID}>
                          <td className="text-center">
                            <Button
                              size="sm"
                              onClick={() =>
                                this.getTrendSurvey(item)
                              }
                            >
                              Get statistics
                            </Button>
                          </td>
                          <th scope="row">{item.endDate}</th>
                          <th scope="row">{item.details}</th>
                          <th scope="row">{item.surveyText}</th>
                        </tr>
                      ))}
                    </tbody>
                  </>
                )}
              </Table>
            ) : (
              <div className="text-center my-5">
                <Spinner animation="border" variant="light" />
              </div>
            )}
          </Card>

          {this.state.isSurveySelected ? (
            <div>
              <Row className="my-5">
                <Col>
                  <Card className="text-center">
                    <CardHeader>Testo del sondaggio:</CardHeader>
                    <CardHeader>
                      <h2>{this.state.text}</h2>
                    </CardHeader>
                    <CardFooter>
                      {this.state.isDeleteing ? (
                        <Spinner
                          className="float-left my-2"
                          animation="border"
                          variant="warning"
                        />
                      ) : (
                        <Button
                          className="float-left my-2"
                          color="danger"
                          type="button"
                          onClick={this.deleteSurvey}
                        >
                          Elimina
                        </Button>
                      )}
                      <div
                        className="float-left mt-3"
                        style={{ color: "#f5365c" }}
                      >
                        {this.state.errorText2}
                      </div>
                      <div className="float-right">
                        Data di fine del sondaggio: <h2>{this.state.expiry}</h2>
                      </div>
                    </CardFooter>
                  </Card>
                </Col>
              </Row>
              <Card>
                <CardHeader className="text-center">
                  <h1>Filters</h1>
                  <div className="" style={{ color: "#f5365c" }}>
                    {this.state.errorText}
                  </div>
                </CardHeader>
                <CardBody>
                  <Row className="my-3">
                    <Col>
                      <div className="custom-control custom-checkbox ">
                        <input
                          className="custom-control-input"
                          id="customCheck1"
                          type="checkbox"
                          checked={this.state.filterAge}
                          onChange={(e) => {
                            this.setState({ filterAge: e.target.checked });
                          }}
                        />
                        <label
                          className="custom-control-label"
                          htmlFor="customCheck1"
                        >
                          <h3>Filter by age</h3>
                        </label>
                      </div>
                    </Col>
                  </Row>
                  {this.state.filterAge ? (
                    <Row>
                      <Col md="6">
                        <FormGroup>
                          <Label for="exampleNumber1">Minimum Age</Label>
                          <Input
                            type="number"
                            name="number"
                            min="18"
                            max="100"
                            value={this.state.minAge}
                            onChange={(e) =>
                              this.setState({
                                minAge: e.target.value.toString(),
                              })
                            }
                            id="exampleNumber1"
                          />
                        </FormGroup>
                      </Col>
                      <Col md="6">
                        <FormGroup>
                          <Label for="exampleNumber">Maximum Age</Label>
                          <Input
                            type="number"
                            name="number"
                            id="exampleNumber"
                            min="18"
                            max="100"
                            value={this.state.maxAge}
                            onChange={(e) =>
                              this.setState({
                                maxAge: e.target.value.toString(),
                              })
                            }
                          />
                        </FormGroup>
                      </Col>
                    </Row>
                  ) : null}
                  <Row className="my-3">
                    <Col>
                      <div className="custom-control custom-checkbox ">
                        <input
                          className="custom-control-input"
                          id="customCheck2"
                          type="checkbox"
                          checked={this.state.filterGender}
                          onChange={(e) => {
                            this.setState({ filterGender: e.target.checked });
                          }}
                        />
                        <label
                          className="custom-control-label"
                          htmlFor="customCheck2"
                        >
                          <h3>Filter by gender</h3>
                        </label>
                      </div>
                    </Col>
                  </Row>
                  {this.state.filterGender ? (
                    <Row>
                      <Col>
                        <div className="custom-control custom-radio mb-3 mx-5">
                          <input
                            className="custom-control-input"
                            id="customRadio5"
                            name="custom-radio-2"
                            defaultChecked
                            type="radio"
                            onChange={() => {
                              this.setState({ gender: "m" });
                            }}
                          />
                          <label
                            className="custom-control-label"
                            htmlFor="customRadio5"
                          >
                            Male
                          </label>
                        </div>
                        <div className="custom-control custom-radio mb-3 mx-5">
                          <input
                            className="custom-control-input"
                            id="customRadio6"
                            name="custom-radio-2"
                            type="radio"
                            onChange={() => {
                              this.setState({ gender: "f" });
                            }}
                          />
                          <label
                            className="custom-control-label"
                            htmlFor="customRadio6"
                          >
                            Female
                          </label>
                        </div>
                      </Col>
                    </Row>
                  ) : null}
                </CardBody>
                <CardFooter className="text-center">
                  {this.state.isLoadingFilter ? (
                    <Spinner animation="border" variant="default" />
                  ) : (
                    <Button
                      color="default"
                      type="button"
                      onClick={this.getFilteredData}
                    >
                      Get Data
                    </Button>
                  )}
                </CardFooter>
              </Card>
              <Row>
                <Col lg="6">
                  <Card className="card-stats mb-4 mb-xl-0 bg-gradient-default shadow">
                    <CardBody>
                      <Row>
                        <div className="col">
                          <CardTitle
                            tag="h5"
                            className="text-uppercase text-muted mb-0 text-secondary"
                          >
                            Likes
                          </CardTitle>
                          <span className="h2 font-weight-bold mb-0 text-secondary">
                            {this.state.filteredLikes}
                          </span>
                        </div>
                        <Col className="col-auto">
                          <div className="icon icon-shape bg-success text-white rounded-circle shadow">
                            <i className="fa fa-thumbs-up" />
                          </div>
                        </Col>
                      </Row>
                    </CardBody>
                  </Card>
                </Col>
                <Col lg="6">
                  <Card className="card-stats mb-4 mb-xl-0 bg-gradient-default shadow">
                    <CardBody>
                      <Row>
                        <div className="col">
                          <CardTitle
                            tag="h5"
                            className="text-uppercase text-muted mb-0 text-secondary"
                          >
                            Dislikes
                          </CardTitle>
                          <span className="h2 font-weight-bold mb-0 text-secondary">
                            {this.state.filteredDislikes}
                          </span>
                        </div>
                        <Col className="col-auto">
                          <div className="icon icon-shape bg-warning text-white rounded-circle shadow">
                            <i className="fa fa-thumbs-down" />
                          </div>
                        </Col>
                      </Row>
                    </CardBody>
                  </Card>
                </Col>
              </Row>
            </div>
          ) : (
            <Row>
              <Col>
                <Card className="text-center">
                  <CardHeader>
                    Seleziona un sondaggio per visualizzare le statistiche.
                  </CardHeader>
                </Card>
              </Col>
            </Row>
          )}
        </Container>
      </>
    );
  }
}

export default SurveyStat;
