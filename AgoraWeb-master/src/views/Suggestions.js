import React, { Component } from "react";
import {
  Container,
  Card,
  Spinner,
  Button,
  Row,
  CardHeader,
  Col,
} from "reactstrap";

import Header from "components/Headers/Header.js";
import { getToken } from "Provider/Auth";
import { Link } from "react-router-dom";
import { cities, provinces_u } from "variables/province";

export class Suggestions extends Component {
  constructor(props) {
    super(props);
    this.state = {
      haveList: false,
      suggestionList: [],
    };
    this.removeItem = this.removeItem.bind(this);
  }
  removeItem(item) {
    // Put our list into an array
    const list = this.state.suggestionList.slice();
    // Check to see if item passed in matches item in array
    // eslint-disable-next-line
    list.some((el, i) => {
      if (el === item) {
        // If item matches, remove it from array
        list.splice(i, 1);
        return true;
      }
    });
    // Set state to list
    this.setState({
      suggestionList: list,
    });
    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());
    var formdata = new FormData();
    formdata.append("sID", item.suggestionID);

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: formdata,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/deleteSuggestion", requestOptions)
      .then((response) => response.json())
      .then((_) => {})
      .catch((_) => {});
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

    fetch("https://myadminapp.xyz/admin/getSuggestions", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        if (this.mounted) {
          this.setState({
            haveList: true,
            suggestionList: result.reverse(),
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
  componentWillUnmount() {
    this.mounted = false;
  }

  render() {
    return (
      <div>
        <Header />
        {/* Page content */}
        <Container className="mt--7" fluid>
          {!this.state.haveList ? (
            <Row>
              <Col className="text-center">
                <Spinner animation="border" />
              </Col>
            </Row>
          ) : (
            <>
              {this.state.suggestionList.map((item, i) => (
                <Card key={i} className="bg-gradient-default shadow my-3">
                  <Row>
                    <Col className="col-12 col-sm-6 col-lg-4 col-xl-3">
                      <img
                        className="suggestion-img m-2 mt-2"
                        src={item.picture}
                        alt="Person"
                      ></img>
                    </Col>
                    <Col className="col-12 col-sm-6 col-lg-8 col-xl-9 pt-3 ">
                      <h2 className="text-secondary">
                        <b>Nome:</b> {item.pfName}
                      </h2>
                      <h2 className="text-secondary">
                        <b>Carica politica:</b> {item.designation}
                      </h2>
                      <h2 className="text-secondary">
                        <b>Provincia:</b>{" "}
                        {provinces_u[cities[item.cityID - 1].pID - 1].name}
                      </h2>
                      <h2 className="text-secondary">
                        <b>Città:</b> {cities[item.cityID - 1].name}
                      </h2>

                      <Button
                        className="mx-2 mb-2  float-right"
                        color="danger"
                        type="button"
                        onClick={() => this.removeItem(item)}
                      >
                        Rimuovi
                      </Button>
                      <Link
                        to={{
                          pathname: "/admin/addCharacter",
                          params: {
                            name: item.pfName,
                            cityID: item.cityID,
                            provinceID: cities[item.cityID - 1].pID,
                            picture: item.picture,
                            designation: item.designation,
                          },
                        }}
                      >
                        <Button
                          className="mx-2 mb-2  float-right"
                          color="secondary"
                          type="button"
                        >
                          Aggiungi
                        </Button>
                      </Link>
                    </Col>
                  </Row>
                </Card>
              ))}
            </>
          )}
          {this.state.suggestionList.length === 0 && this.state.haveList ? (
            <Row>
              <Col>
                <Card className="text-center">
                  <CardHeader>No suggestions to show</CardHeader>
                </Card>
              </Col>
            </Row>
          ) : null}
        </Container>
      </div>
    );
  }
}

export default Suggestions;
