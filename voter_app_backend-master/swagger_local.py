from flasgger import Swagger


def setup_swagger(app):
    def auth_header():
        return {
            "name": "Authorization",
            "in": "header",
            "type": "string",
            "required": True,
            "default": "Bearer ",
            "description": "Paste JWT token like: Bearer your_token_here",
        }

    def form_param(name, param_type="string", required=True, description=""):
        return {
            "name": name,
            "in": "formData",
            "type": param_type,
            "required": required,
            "description": description,
        }

    template = {
        "swagger": "2.0",
        "info": {
            "title": "Agora App Local API",
            "description": "Local Swagger testing for auth, public figure voting, rankings, and trends.",
            "version": "1.0.0",
        },
        "schemes": ["http"],
        "consumes": ["application/x-www-form-urlencoded"],
        "produces": ["application/json"],
        "paths": {
            "/auth/login": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "Citizen login",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        form_param("email", "string", True, "User email"),
                        form_param("pass", "string", True, "User password"),
                    ],
                    "responses": {
                        "200": {"description": "Login success"},
                        "401": {"description": "Invalid email/password"},
                    },
                }
            },
            "/user/getPublicFigures": {
                "post": {
                    "tags": ["Public Figures"],
                    "summary": "Get public figures list",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        auth_header(),
                        form_param("userID", "integer", True, "Logged-in user ID"),
                        form_param("cityID", "integer", False, "Optional city ID"),
                    ],
                    "responses": {
                        "200": {"description": "Public figures list"},
                        "401": {"description": "Unauthorized"},
                    },
                }
            },
            "/user/voteOnPublicFigure": {
                "post": {
                    "tags": ["Public Figures"],
                    "summary": "Cast Yes/No vote on public figure",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        auth_header(),
                        form_param("figureID", "integer", True, "Public figure ID"),
                        form_param("userID", "integer", True, "Logged-in user ID"),
                        form_param("vote", "integer", True, "1 = like/yes, 0 = dislike/no"),
                        form_param("goldenVote", "integer", True, "1 = golden like, 0 = normal"),
                    ],
                    "responses": {
                        "200": {"description": "Vote casted"},
                        "400": {"description": "Invalid variables"},
                        "401": {"description": "Unauthorized"},
                    },
                }
            },
            "/user/getPublicFigureVotes": {
                "post": {
                    "tags": ["Public Figures"],
                    "summary": "Get like/dislike totals",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        auth_header(),
                        form_param("figureID", "integer", True, "Public figure ID"),
                    ],
                    "responses": {
                        "200": {"description": "Vote totals"},
                        "401": {"description": "Unauthorized"},
                    },
                }
            },
            "/user/likesDislikesRanking": {
                "post": {
                    "tags": ["Public Figures"],
                    "summary": "Get like/dislike ranking",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        auth_header(),
                        form_param("pfID", "integer", True, "Public figure ID"),
                    ],
                    "responses": {
                        "200": {"description": "Ranking result"},
                        "401": {"description": "Unauthorized"},
                    },
                }
            },
            "/user/getPublicFigureTrend": {
                "post": {
                    "tags": ["Public Figures"],
                    "summary": "Get trend graph data",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        auth_header(),
                        form_param("figureID", "integer", True, "Public figure ID"),
                    ],
                    "responses": {
                        "200": {"description": "Trend data"},
                        "401": {"description": "Unauthorized"},
                    },
                }
            },
            "/user/voteOnQuestion": {
                "post": {
                    "tags": ["Questions"],
                    "summary": "Vote on question",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        auth_header(),
                        form_param("questionID", "integer", True, "Question ID"),
                        form_param("userID", "integer", True, "Logged-in user ID"),
                        form_param("vote", "integer", True, "1 = yes, 0 = no"),
                    ],
                    "responses": {
                        "200": {"description": "Question vote casted"},
                        "401": {"description": "Unauthorized"},
                    },
                }
            },
            "/user/getQuestionVotes": {
                "post": {
                    "tags": ["Questions"],
                    "summary": "Get question vote counts",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        auth_header(),
                        form_param("qID", "integer", True, "Question ID"),
                    ],
                    "responses": {
                        "200": {"description": "Question vote totals"},
                        "401": {"description": "Unauthorized"},
                    },
                }
            },
            "/user/getSurveys": {
    "post": {
        "tags": ["Surveys"],
        "summary": "Get surveys for citizen user",
        "description": "Returns surveys with yes/no counts and whether the logged-in user has already voted.",
        "consumes": ["application/x-www-form-urlencoded"],
        "parameters": [
            auth_header(),
            form_param("userID", "integer", True, "Logged-in user ID"),
        ],
        "responses": {
            "200": {"description": "Survey list returned"},
            "400": {"description": "Invalid or missing form variables"},
            "401": {"description": "Unauthorized"},
            "500": {"description": "SQL query failed"},
        },
    }
},
"/user/voteOnSurvey": {
    "post": {
        "tags": ["Surveys"],
        "summary": "Vote yes/no on a survey",
        "description": "Casts a one-time yes/no vote on a survey. vote=1 means Yes, vote=0 means No.",
        "consumes": ["application/x-www-form-urlencoded"],
        "parameters": [
            auth_header(),
            form_param("sID", "integer", True, "Survey ID"),
            form_param("userID", "integer", True, "Logged-in user ID"),
            form_param("vote", "integer", True, "1 = Yes, 0 = No"),
        ],
        "responses": {
            "200": {"description": "Vote casted or duplicate/expired survey message"},
            "400": {"description": "Invalid or missing form variables"},
            "401": {"description": "Unauthorized"},
            "500": {"description": "SQL query failed"},
        },
    }
},
"/user/getQuestionByCity": {
    "post": {
        "tags": ["Questions"],
        "summary": "Get active questions by city",
        "description": "Returns active consultation questions linked to a specific cityID.",
        "consumes": ["application/x-www-form-urlencoded"],
        "parameters": [
            auth_header(),
            form_param("cityID", "integer", True, "City ID"),
        ],
        "responses": {
            "200": {"description": "Active questions for the city"},
            "400": {"description": "Invalid or missing form variables"},
            "401": {"description": "Unauthorized"},
            "500": {"description": "SQL query failed"},
        },
    }
},
"/user/questionsInCityCount": {
    "post": {
        "tags": ["Questions"],
        "summary": "Get question count by city",
        "description": "Returns count of consultation questions linked to each city.",
        "consumes": ["application/x-www-form-urlencoded"],
        "parameters": [
            auth_header(),
        ],
        "responses": {
            "200": {"description": "Question counts by city"},
            "401": {"description": "Unauthorized"},
            "500": {"description": "SQL query failed"},
        },
    }
},
            "/auth/provinces": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "List provinces (DB)",
                    "description": "Returns all rows from `province` for signup/profile pickers. No auth.",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [],
                    "responses": {
                        "200": {"description": "JSON array of {provinceID, name}"},
                        "500": {"description": "SQL query failed"},
                    },
                }
            },
            "/auth/cities": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "List cities in a province (DB)",
                    "description": "Returns cities for `provinceID` from `city`. No auth.",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        form_param("provinceID", "integer", True, "Province ID"),
                    ],
                    "responses": {
                        "200": {"description": "JSON array of {cityID, provinceID, name}"},
                        "400": {"description": "Missing or invalid provinceID"},
                        "500": {"description": "SQL query failed"},
                    },
                }
            },
            "/auth/cityById": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "Resolve city + province names (DB)",
                    "description": "One city row joined with province name. No auth.",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        form_param("cityID", "integer", True, "City ID"),
                    ],
                    "responses": {
                        "200": {"description": "{cityID, provinceID, name, provinceName}"},
                        "400": {"description": "Missing or invalid cityID"},
                        "404": {"description": "City not found"},
                        "500": {"description": "SQL query failed"},
                    },
                }
            },
        },
    }

    Swagger(app, template=template)