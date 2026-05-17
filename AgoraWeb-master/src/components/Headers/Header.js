import React from "react";

// reactstrap components
import {
  Card,
  CardBody,
  CardTitle,
  Container,
  Row,
  Col,
  Spinner,
} from "reactstrap";
import { getToken } from "Provider/Auth";

class Header extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      isLoading: false,
      verified: 0,
      unVerified: 0,
    };
  }
  componentDidMount() {
    this.setState({
      isLoading: true,
    });
    this.mounted = true;

    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/getUserCount", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        result.forEach((element) => {
          if (element.verified === 1) {
            if (this.mounted)
              this.setState({
                verified: element["count(*)"],
              });
          }
          if (element.verified === 0) {
            if (this.mounted)
              this.setState({
                unVerified: element["count(*)"],
              });
          }
        });
        if (this.mounted)
          this.setState({
            isLoading: false,
          });
      })
      .catch((error) => {
        if (this.mounted)
          this.setState({
            isLoading: false,
          });
      });
  }

  componentWillUnmount() {
    this.mounted = false;
  }

  render() {
    return (
      <>
        <div className="header bg-gradient-primary pb-8 pt-5 pt-md-8">
          <Container fluid>
            <div className="header-body">
              {/* Card stats */}
              <Row>
                <Col lg="6">
                  <Card className="card-stats mb-4 mb-xl-0">
                    <CardBody>
                      <Row>
                        <div className="col">
                          <CardTitle
                            tag="h5"
                            className="text-uppercase text-muted mb-0"
                          >
                            Utenti verificati
                          </CardTitle>
                          {this.state.isLoading ? (
                            <Spinner
                              className="my-2"
                              animation="border"
                              variant="primary"
                            />
                          ) : (
                            <span className="h2 font-weight-bold mb-0">
                              {this.state.verified}
                            </span>
                          )}
                        </div>
                        <Col className="col-auto">
                          <div className="icon icon-shape bg-success text-white rounded-circle shadow">
                            <i className="fas fa-chart-pie" />
                          </div>
                        </Col>
                      </Row>
                    </CardBody>
                  </Card>
                </Col>
                <Col lg="6">
                  <Card className="card-stats mb-4 mb-xl-0">
                    <CardBody>
                      <Row>
                        <div className="col">
                          <CardTitle
                            tag="h5"
                            className="text-uppercase text-muted mb-0"
                          >
                            Utenti non verificati
                          </CardTitle>
                          {this.state.isLoading ? (
                            <Spinner
                              className="my-2"
                              animation="border"
                              variant="primary"
                            />
                          ) : (
                            <span className="h2 font-weight-bold mb-0">
                              {this.state.unVerified}
                            </span>
                          )}
                        </div>
                        <Col className="col-auto">
                          <div className="icon icon-shape bg-warning text-white rounded-circle shadow">
                            <i className="fas fa-chart-pie" />
                          </div>
                        </Col>
                      </Row>
                    </CardBody>
                  </Card>
                </Col>
              </Row>
            </div>
          </Container>
        </div>
      </>
    );
  }
}

export default Header;
