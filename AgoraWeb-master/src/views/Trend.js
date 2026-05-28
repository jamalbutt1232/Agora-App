import Header from "components/Headers/Header";
import { getToken } from "Provider/Auth";
import React, { Component } from "react";
import {
  Container,
  FormGroup,
  Label,
  Input,
  Button,
  Card,
  CardHeader,
  Row,
  Table,
  Media,
  Col,
  Spinner,
} from "reactstrap";

export class Trend extends Component {
  constructor(props) {
    super(props);
    this.state = {
      count: 1,
      isTrendAvailable: false,
      isLoading: false,
      LikeData: [],
      DislikeData: [],
    };
    this.submitForm = this.submitForm.bind(this);
  }
  submitForm(e) {
    e.preventDefault();

    this.mounted = true;
    this.setState({
      isLoading: true,
    });

    var myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer " + getToken());

    var formdata = new FormData();
    formdata.append("limit", this.state.count);

    var requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: formdata,
      redirect: "follow",
    };

    fetch("https://myadminapp.xyz/admin/mostLikedDisliked", requestOptions)
      .then((response) => response.json())
      .then((result) => {
        if (this.mounted) {
          if (result.length === 2)
            this.setState({
              isLoading: false,
              isTrendAvailable: true,
              LikeData: result[0],
              DislikeData: result[1],
            });
          else
            this.setState({
              isLoading: false,
              isTrendAvailable: false,
            });
        }
      })
      .catch((error) => {
        if (this.mounted) {
          this.setState({
            isLoading: false,
            isTrendAvailable: false,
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
        <Container className="mt--5" fluid>
          <Card>
            <form onSubmit={this.submitForm}>
              <Row>
                <Col>
                  <FormGroup className="m-3">
                    <Label for="exampleEmail">Voti</Label>
                    <Input
                      type="number"
                      value={this.state.count}
                      onChange={(e) => {
                        if (e.target.value < 1)
                          this.setState({
                            count: 1,
                          });
                        else
                          this.setState({
                            count: e.target.value,
                          });
                      }}
                      id="exampleEmail"
                      placeholder="Voti"
                    />
                  </FormGroup>
                </Col>
                <Col>
                  {this.state.isLoading ? (
                    <Spinner animation="border" className="mt-5" />
                  ) : (
                    <Button color="default" type="submit" className="mt-5">
                      Ottieni trend
                    </Button>
                  )}
                </Col>
              </Row>
              {this.state.isTrendAvailable ? (
                <Row>
                  <Col>
                    <Table className="align-items-center" responsive>
                      <thead className="thead-light">
                        <tr>
                          <th scope="col">#</th>
                          <th scope="col">Nome</th>
                          <th scope="col">Likes</th>
                          <th scope="col">Nome</th>
                          <th scope="col">Dislikes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {this.state.LikeData.map((item, index) => (
                          <tr key={index}>
                            <td>
                              <b>{index + 1}</b>
                            </td>
                            <th scope="row">
                              <Media className="align-items-center">
                                <a
                                  className="avatar rounded-circle mr-3"
                                  href="#pablo"
                                  onClick={(e) => e.preventDefault()}
                                >
                                  <img alt="..." src={item.picture} />
                                </a>
                                <Media>
                                  <span className="mb-0 text-sm">
                                    {item.PFname}
                                  </span>
                                </Media>
                              </Media>
                            </th>
                            <td>{item.likes}</td>

                            <th scope="row">
                              <Media className="align-items-center">
                                <a
                                  className="avatar rounded-circle mr-3"
                                  href="#pablo"
                                  onClick={(e) => e.preventDefault()}
                                >
                                  <img
                                    alt="..."
                                    src={this.state.DislikeData[index].picture}
                                  />
                                </a>
                                <Media>
                                  <span className="mb-0 text-sm">
                                    {this.state.DislikeData[index].PFname}
                                  </span>
                                </Media>
                              </Media>
                            </th>
                            <td>{this.state.DislikeData[index].dislikes}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </Col>
                </Row>
              ) : (
                <Row>
                  <Col>
                    <Card className="text-center">
                      <CardHeader>
                        Inserisci i voti per ottenere il trend
                      </CardHeader>
                    </Card>
                  </Col>
                </Row>
              )}
            </form>
          </Card>
        </Container>
      </div>
    );
  }
}

export default Trend;
