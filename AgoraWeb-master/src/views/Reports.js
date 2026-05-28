import Header from "components/Headers/Header";
import { getToken } from "Provider/Auth";
import React, { Component } from "react";
import {
  Container,
  CardHeader,
  Card,
  Col,
  Row,
  Button,
  Spinner,
} from "reactstrap";
import { provinces_u } from "variables/province";
import { cities } from "variables/province";
import EditForm from "./examples/EditForm";

export class Reports extends Component {
  constructor(props) {
    super(props);
    this.state = {
      haveList: false,
      reportList: [],
      showForm: [],
    };
    this.removeItem = this.removeItem.bind(this);
  }
  removeItem(item) {
    // Put our list into an array
    const list = this.state.reportList.slice();
    const list2 = this.state.showForm.slice();
    // Check to see if item passed in matches item in array
    // eslint-disable-next-line
    list.some((el, i) => {
      if (el === item) {
        // If item matches, remove it from array
        list.splice(i, 1);
        list2.splice(i, 1);
        return true;
      }
    });
    // Set state to list
    this.setState({
      reportList: list,
      showForm: list2,
    });
    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());
    var formdata = new FormData();
    formdata.append("cID", item.complaintID);

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: formdata,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/deleteComplaint", requestOptions)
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

    fetch("https://myadminapp.xyz/admin/getComplaints", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        if (this.mounted) {
          var list = [];
          result.forEach((element) => {
            list.push(false);
          });
          this.setState({
            haveList: true,
            reportList: result.reverse(),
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
              {this.state.reportList.map((item, i) => (
                <div key={i}>
                  <Card className="bg-gradient-default shadow my-3">
                    <Row>
                      <Col className="col-12 col-sm-6 col-lg-4 col-xl-3 align-items-center">
                        <div className="h-100 d-flex align-items-center">
                          <img
                            className="suggestion-img mx-2 "
                            src={item.picture}
                            alt="Person"
                          ></img>
                        </div>
                      </Col>
                      <Col className="col-12 col-sm-6 col-lg-8 col-xl-9 pt-3 ">
                        <h2 className="text-secondary">
                          <b>Nome:</b> {item.PFname}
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
                        <h2 className="text-secondary">
                          <b>Report:</b> {item.complaintText}
                        </h2>

                        <Button
                          className="mx-2 mb-2  float-right"
                          color="danger"
                          type="button"
                          onClick={() => this.removeItem(item)}
                        >
                          Rimuovi
                        </Button>

                        <Button
                          className="mx-2 mb-2  float-right"
                          color="secondary"
                          type="button"
                          onClick={() => {
                            var temp = this.state.showForm;
                            temp[i] = !temp[i];
                            this.setState({
                              showForm: temp,
                            });
                          }}
                        >
                          Take Action
                        </Button>
                      </Col>
                    </Row>
                  </Card>
                  {this.state.showForm[i] ? (
                    <EditForm
                      data={{
                        name: item.PFname,
                        designation: item.designation,
                        provinceID: cities[item.cityID - 1].pID,
                        cityID: item.cityID,
                        picture: item.picture,
                        pfID: item.pfID,
                      }}
                    />
                  ) : null}
                </div>
              ))}
            </>
          )}
          {this.state.reportList.length === 0 && this.state.haveList ? (
            <Row>
              <Col>
                <Card className="text-center">
                  <CardHeader>Nessun rapporto da segnalare</CardHeader>
                </Card>
              </Col>
            </Row>
          ) : null}
        </Container>
      </div>
    );
  }
}

export default Reports;
