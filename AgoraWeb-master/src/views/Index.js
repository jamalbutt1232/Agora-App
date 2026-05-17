import React from "react";
import classnames from "classnames";
import Chart from "chart.js";
import { Line } from "react-chartjs-2";

import {
  Button,
  Card,
  CardHeader,
  CardBody,
  NavItem,
  CardTitle,
  NavLink,
  Label,
  FormGroup,
  InputGroup,
  Input,
  Spinner,
  Nav,
  Table,
  Container,
  Row,
  Col,
  CardFooter,
} from "reactstrap";

// core components
import { chartOptions, parseOptions, chartExample1 } from "variables/charts.js";

import Header from "components/Headers/Header.js";
import { getToken } from "Provider/Auth";
import { cities, provinces } from "variables/province";
import EditForm from "./examples/EditForm";

class Index extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      activeNav: 1,
      name: "",
      url: "",
      cityID: null,
      city: "",
      provinceID: "",
      province: "",
      designation: "",
      cityIDs: [],
      personID: null,
      isPersonSelected: false,
      isLoadingDetails: false,
      isDeleteing: false,
      showForm: false,
      errorText2: "",
      errorText: "",
      filteredLikes: "Apply filter",
      filteredDislikes: "Apply filter",
      filteredGoldenlikes: "Apply filter",
      filterCity: false,
      filterAge: false,
      filterGender: false,
      gender: "m",
      isLoadingFilter: false,
      minAge: "18",
      maxAge: "100",
      checkedItems: new Map(),
      haveList: false,
      PersonList: [],
      PersonListS: [],
      likesData: {
        labels: [],
        datasets: [
          {
            label: "Likes",
            data: [],
          },
        ],
      },
      disLikesData: {
        labels: [],
        datasets: [
          {
            label: "Dislikes",
            data: [],
          },
        ],
      },
      chartExample1Data: "Like",
    };
    if (window.Chart) {
      parseOptions(Chart, chartOptions());
    }
    this.handleChange = this.handleChange.bind(this);
    this.getTrendPerson = this.getTrendPerson.bind(this);
    this.getFilteredData = this.getFilteredData.bind(this);
    this.handleCity = this.handleCity.bind(this);
    this.selectAll = this.selectAll.bind(this);
    this.deletePerson = this.deletePerson.bind(this);
  }

  deletePerson() {
    var r = window.confirm(
      'Are you sure you want to delete "' + this.state.name + '"?'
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
    formdata.append("pfID", this.state.personID);

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: formdata,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/deletePublicFigure", requestOptions)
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
    var listP = [];
    this.state.checkedItems.forEach(function (value, key) {
      if (value === true) {
        listP.push(parseInt(key));
      }
    });
    if (listP.length === 0 && this.state.filterCity) {
      this.setState({ errorText: "Atleast one Province must be selected" });
      return;
    }
    var list = [];
    listP.forEach((element) => {
      cities.forEach((item) => {
        if (element === item.pID) {
          list.push(item.cID);
        }
      });
    });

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
    formdata.append("pfID", this.state.personID);
    formdata.append("cityIDs", list.toString());
    formdata.append("filterCity", this.state.filterCity ? 1 : 0);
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

    fetch(
      "https://myadminapp.xyz/admin/getPublicFigureDetailFiltered",
      requestOptions
    )
      .then((response) => response.json())
      .then((result) => {
        if (this.mounted) {
          this.setState({
            filteredLikes: 0,
            filteredDislikes: 0,
            filteredGoldenlikes: 0,
          });
        }
        result.forEach((element) => {
          if (element[1] === 0) {
            if (this.mounted)
              this.setState({
                filteredDislikes: element[2],
              });
          }
          if (element[1] === 1) {
            if (this.mounted)
              this.setState({
                filteredLikes: element[2],
              });
          }
          if (element.length === undefined)
            if (this.mounted)
              this.setState({
                filteredGoldenlikes: element,
              });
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

  handleCity(e) {
    const item = e.target.name;
    const isChecked = e.target.checked;
    this.setState((prevState) => ({
      checkedItems: prevState.checkedItems.set(item, isChecked),
    }));
  }

  selectAll(e) {
    const isChecked = e.target.checked;
    provinces.forEach((element) => {
      this.setState((prevState) => ({
        checkedItems: prevState.checkedItems.set(
          element.pID.toString(),
          isChecked
        ),
      }));
    });
  }

  getTrendPerson(ID) {
    this.mounted = true;
    this.setState({
      isLoadingDetails: true,
    });
    var likeslabel = [];
    var likesdata = [];
    var dislikeslabel = [];
    var dislikedata = [];
    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());

    var formdata = new FormData();
    formdata.append("pfID", ID);

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: formdata,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/getPublicFigureDetail", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        if (this.mounted) {
          this.setState({
            filteredLikes: "Apply filter",
            filteredDislikes: "Apply filter",
            filteredGoldenlikes: "Apply filter",
            filterCity: false,
            filterAge: false,
            filterGender: false,
            gender: "m",
            isLoadingFilter: false,
            minAge: "18",
            maxAge: "100",
            checkedItems: new Map(),
            isLoadingDetails: false,
            isPersonSelected: true,
            name: result[0].PFname,
            personID: result[0].figureID,
            url: result[0].picture,
            designation: result[0].designation,
            cityID: result[0].cityID,
          });
        }
        cities.forEach((element) => {
          if (element.cID === this.state.cityID) {
            if (this.mounted)
              this.setState({
                city: element.name,
                provinceID: element.pID,
              });
          }
        });
        provinces.forEach((element) => {
          if (element.pID === this.state.provinceID) {
            if (this.mounted)
              this.setState({
                province: element.name,
              });
          }
        });
        result[1].forEach((element) => {
          if (element.answer === 0) {
            dislikeslabel.push(element.recordDate);
            dislikedata.push(element.frequency);
          }
          if (element.answer === 1) {
            likesdata.push(element.frequency);
            likeslabel.push(element.recordDate);
          }
        });
        if (this.mounted)
          this.setState({
            disLikesData: {
              labels: dislikeslabel,
              datasets: [
                {
                  label: "Dislikes",
                  data: dislikedata,
                },
              ],
            },
            isLoadingDetails: false,
            likesData: {
              labels: likeslabel,
              datasets: [
                {
                  label: "Likes",
                  data: likesdata,
                },
              ],
            },
          });
      })
      .catch((error) => {
        if (this.mounted) {
          this.setState({
            isLoadingDetails: false,
          });
        }
      });
  }

  toggleNavs = (e, index) => {
    e.preventDefault();
    if (index === 1 && this.state.chartExample1Data !== "Like")
      this.setState({
        activeNav: index,
        chartExample1Data: "Like",
      });
    if (index === 2 && this.state.chartExample1Data !== "Dislike")
      this.setState({
        activeNav: index,
        chartExample1Data: "Dislike",
      });
  };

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

    fetch("https://myadminapp.xyz/admin/getPublicFigures", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        if (this.mounted) {
          this.setState({
            haveList: true,
            PersonList: result.sort(function (a, b) {
              var textA = a.PFname.toUpperCase();
              var textB = b.PFname.toUpperCase();
              return textA < textB ? -1 : textA > textB ? 1 : 0;
            }),
            PersonListS: result.sort(function (a, b) {
              var textA = a.PFname.toUpperCase();
              var textB = b.PFname.toUpperCase();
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
  handleChange(e) {
    let currentList = [];
    let newList = [];
    if (e.target.value !== "") {
      currentList = this.state.PersonList;
      newList = currentList.filter((item) => {
        const lc = item.PFname.toLowerCase();
        const filter = e.target.value.toLowerCase();
        return lc.includes(filter);
      });
    } else {
      newList = this.state.PersonList;
    }
    this.setState({
      PersonListS: newList,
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
                        placeholder="Ricerca"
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
                  Numero politici: {this.state.PersonList.length}
                </div>
              </Col>
            </Row>
            {this.state.haveList && !this.state.isLoadingDetails ? (
              <Table className="align-items-center table-dark" responsive>
                {this.state.PersonList.length === 0 ? (
                  <thead className="thead-dark text-center">
                    <tr>
                      <th scope="col" className="text-secondary">
                        No persons to show.
                      </th>
                    </tr>
                  </thead>
                ) : (
                  <>
                    <thead className="thead-dark">
                      <tr>
                        <th scope="col">Nome</th>
                        <th className="text-center" scope="col">
                          Azione
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {this.state.PersonListS.map((item, index) => (
                        <tr key={item.figureID}>
                          <th scope="row">{item.PFname}</th>
                          <td
                            className="text-center"
                            onClick={() => {
                              this.getTrendPerson(item.figureID);
                            }}
                          >
                            <Button size="sm">Ottieni statistica</Button>
                          </td>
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

          {this.state.isPersonSelected ? (
            <div>
              <Row className="my-3">
                <Col className="col-12 col-sm-6 col-lg-4 col-xl-3">
                  <img
                    className="person-img m-2 mt-4"
                    src={this.state.url}
                    alt="Person"
                  ></img>
                </Col>
                <Col className="col-12 col-sm-6 col-lg-8 col-xl-9 pt-5 ">
                  <h1>
                    <b>Nome:</b> {this.state.name}
                  </h1>
                  <h1>
                    <b>Carica politica:</b> {this.state.designation}
                  </h1>
                  <h1>
                    <b>Provincia:</b> {this.state.province}
                  </h1>
                  <h1>
                    <b>Comune:</b> {this.state.city}
                  </h1>
                  <Button
                    className="my-2 mr-4 ml-0  float-left"
                    color="default"
                    type="button"
                    onClick={() => {
                      this.setState({
                        showForm: !this.state.showForm,
                      });
                    }}
                  >
                    Edit
                  </Button>
                  {this.state.isDeleteing ? (
                    <Spinner
                      className="m-2"
                      animation="border"
                      variant="warning"
                    />
                  ) : (
                    <Button
                      className="m-2"
                      color="danger"
                      type="button"
                      onClick={this.deletePerson}
                    >
                      Elimina
                    </Button>
                  )}
                  <div className="" style={{ color: "#f5365c" }}>
                    {this.state.errorText2}
                  </div>
                </Col>
              </Row>
              {this.state.showForm ? (
                <EditForm
                  data={{
                    name: this.state.name,
                    designation: this.state.designation,
                    provinceID: this.state.provinceID,
                    cityID: this.state.cityID,
                    picture: this.state.url,
                    pfID: this.state.personID,
                  }}
                />
              ) : null}
              <Row>
                <Col>
                  <Card className="bg-gradient-default shadow">
                    <CardHeader className="bg-transparent">
                      <Row className="align-items-center">
                        <div className="col">
                          <h6 className="text-uppercase text-light ls-1 mb-1">
                            Overview
                          </h6>
                          <h2 className="text-white mb-0">Recent trend</h2>
                        </div>
                        <div className="col">
                          <Nav className="justify-content-end" pills>
                            <NavItem>
                              <NavLink
                                className={classnames("py-2 px-3", {
                                  active: this.state.activeNav === 1,
                                })}
                                href="#pablo"
                                onClick={(e) => this.toggleNavs(e, 1)}
                              >
                                <span className="d-none d-md-block">Likes</span>
                                <span className="d-md-none">L</span>
                              </NavLink>
                            </NavItem>
                            <NavItem>
                              <NavLink
                                className={classnames("py-2 px-3", {
                                  active: this.state.activeNav === 2,
                                })}
                                data-toggle="tab"
                                href="#pablo"
                                onClick={(e) => this.toggleNavs(e, 2)}
                              >
                                <span className="d-none d-md-block">
                                  Dislikes
                                </span>
                                <span className="d-md-none">D</span>
                              </NavLink>
                            </NavItem>
                          </Nav>
                        </div>
                      </Row>
                    </CardHeader>
                    <CardBody>
                      {/* Chart */}
                      <div className="chart">
                        <Line
                          data={
                            this.state.chartExample1Data === "Like"
                              ? this.state.likesData
                              : this.state.disLikesData
                          }
                          options={chartExample1.options}
                        />
                      </div>
                    </CardBody>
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
                  <Row className="my-3">
                    <Col>
                      <div className="custom-control custom-checkbox ">
                        <input
                          className="custom-control-input"
                          id="customCheck3"
                          type="checkbox"
                          checked={this.state.filterCity}
                          onChange={(e) => {
                            this.setState({ filterCity: e.target.checked });
                          }}
                        />
                        <label
                          className="custom-control-label"
                          htmlFor="customCheck3"
                        >
                          <h3>Filter by provincia</h3>
                        </label>
                      </div>
                    </Col>
                  </Row>
                  {this.state.filterCity ? (
                    <Row>
                      <Col>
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
                                      Select All/Provinces
                                    </label>
                                  </div>
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {provinces.map((item, i) => (
                                <tr key={i}>
                                  <td>
                                    <div className="custom-control custom-checkbox">
                                      <input
                                        className="custom-control-input"
                                        id={"checkbox" + i}
                                        type="checkbox"
                                        checked={
                                          this.state.checkedItems.get(
                                            item.pID.toString()
                                          ) || ""
                                        }
                                        onChange={this.handleCity}
                                        name={item.pID}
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
                              ))}
                            </tbody>
                          </Table>
                        </Card>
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
                <Col xl="4" lg="6">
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
                          <div className="icon icon-shape bg-info text-white rounded-circle shadow">
                            <i className="fa fa-thumbs-up" />
                          </div>
                        </Col>
                      </Row>
                    </CardBody>
                  </Card>
                </Col>
                <Col xl="4" lg="6">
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
                <Col xl="4" lg="6">
                  <Card className="card-stats mb-4 mb-xl-0 bg-gradient-default shadow">
                    <CardBody>
                      <Row>
                        <div className="col">
                          <CardTitle
                            tag="h5"
                            className="text-uppercase text-muted mb-0 text-secondary"
                          >
                            Golden likes
                          </CardTitle>
                          <span className="h2 font-weight-bold mb-0 text-secondary">
                            {this.state.filteredGoldenlikes}
                          </span>
                        </div>
                        <Col className="col-auto">
                          <div className="icon icon-shape bg-success text-white rounded-circle shadow">
                            <i className="fa fa-star" />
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
                    Seleziona un politico per visualizzare le statistiche.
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

export default Index;
