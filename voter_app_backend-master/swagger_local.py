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
            "/auth/signup": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "Register new citizen user",
                    "description": (
                        "Registers a new citizen user with any valid email address "
                        "(including personal providers such as Gmail, Outlook, Yahoo, iCloud). "
                        "Hashes the password, stores a verification code, "
                        "and sends an email containing vCode. Requires GDPR consent fields. "
                        "In development, set EMAIL_DEV_FALLBACK=true or leave SMTP unset to "
                        "print the verification code in the server console instead of sending mail."
                    ),
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        form_param("email", "string", True, "User email"),
                        form_param("pass", "string", True, "User password"),
                        form_param("uName", "string", False, "User full name"),
                        form_param("provinceID", "integer", False, "Province ID"),
                        form_param("cID", "integer", True, "City ID"),
                        form_param("age", "integer", False, "User age (legacy; use dob when possible)"),
                        form_param("dob", "string", False, "Date of birth YYYY-MM-DD (18+ required)"),
                        form_param("gender", "string", False, "User gender (m/f/U)"),
                        form_param(
                            "privacyAccepted",
                            "integer",
                            True,
                            "GDPR privacy policy accepted (1)",
                        ),
                        form_param(
                            "dataProcessingConsent",
                            "integer",
                            True,
                            "GDPR data processing consent (1)",
                        ),
                        form_param(
                            "termsAccepted",
                            "integer",
                            True,
                            "Terms of service accepted (1)",
                        ),
                        form_param(
                            "notificationsConsent",
                            "integer",
                            False,
                            "Optional marketing/push notifications consent (0 or 1)",
                        ),
                    ],
                    "responses": {
                        "200": {"description": "Signup success; verification code generated and email sent"},
                        "400": {"description": "Invalid or missing form variables"},
                        "409": {"description": "Email already exists"},
                        "503": {
                            "description": (
                                "Account created (unverified) but email delivery failed. "
                                "Response includes code=email_send_failed and canResend=true."
                            )
                        },
                        "500": {"description": "Signup failed"},
                    },
                }
            },
            "/auth/verify": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "Verify citizen account",
                    "description": "Marks the user as verified when email and vCode match the stored row. Success is expected when rows affected is 1.",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        form_param("email", "string", True, "User email"),
                        form_param("vCode", "string", True, "Verification code sent by email"),
                    ],
                    "responses": {
                        "200": {"description": "Account verified successfully"},
                        "400": {"description": "Invalid or missing form variables"},
                        "401": {"description": "Invalid verification code"},
                        "500": {"description": "Verification failed"},
                    },
                }
            },
            "/auth/resendVerification": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "Resend signup verification code",
                    "description": (
                        "Regenerates vCode for an unverified account and emails it. "
                        "In development, EMAIL_DEV_FALLBACK may print the code to the server console."
                    ),
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        form_param("email", "string", True, "User email"),
                    ],
                    "responses": {
                        "200": {"description": "Verification code resent"},
                        "400": {"description": "Invalid or missing form variables"},
                        "404": {"description": "Email not found"},
                        "409": {"description": "Account already verified"},
                        "503": {"description": "Email delivery failed; canResend remains true"},
                    },
                }
            },
            "/auth/requestReset": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "Request password reset code",
                    "description": "Looks up the user email, generates/stores a new vCode, and emails the reset code to the user.",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        form_param("email", "string", True, "User email"),
                    ],
                    "responses": {
                        "200": {"description": "Reset code generated and email sent"},
                        "400": {"description": "Invalid or missing email"},
                        "404": {"description": "Email not found"},
                        "500": {"description": "Password reset request failed or email sending failed"},
                    },
                }
            },
            "/auth/google": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "Google Sign-In (verify idToken server-side)",
                    "description": (
                        "Accepts only a Google ID token from the client. "
                        "Backend verifies the token with Google and issues an app JWT."
                    ),
                    "consumes": ["application/json"],
                    "parameters": [
                        {
                            "name": "body",
                            "in": "body",
                            "required": True,
                            "schema": {
                                "type": "object",
                                "required": ["idToken"],
                                "properties": {
                                    "idToken": {
                                        "type": "string",
                                        "description": "Google ID token from the mobile SDK",
                                    }
                                },
                            },
                        }
                    ],
                    "responses": {
                        "200": {
                            "description": "JWT and profile; needsProfile true if age/gender/city missing"
                        },
                        "400": {"description": "Missing idToken or invalid JSON"},
                        "401": {"description": "Invalid or unverified Google token"},
                        "409": {"description": "Email linked to another Google account"},
                        "503": {"description": "GOOGLE_WEB_CLIENT_ID not configured"},
                    },
                }
            },
            "/auth/completeGoogleProfile": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "Complete profile after Google sign-up",
                    "description": "Requires Bearer JWT. Sets age, gender, provinceID, and cityID.",
                    "consumes": ["application/json"],
                    "parameters": [
                        auth_header(),
                        {
                            "name": "body",
                            "in": "body",
                            "required": True,
                            "schema": {
                                "type": "object",
                                "required": ["age", "gender", "provinceID", "cityID"],
                                "properties": {
                                    "age": {"type": "integer", "description": "Age 18+"},
                                    "gender": {
                                        "type": "string",
                                        "description": "m, f, or other non-U code",
                                    },
                                    "provinceID": {"type": "integer"},
                                    "cityID": {"type": "integer"},
                                },
                            },
                        },
                    ],
                    "responses": {
                        "200": {"description": "Profile updated; needsProfile false"},
                        "400": {"description": "Validation error"},
                        "403": {"description": "Invalid or missing JWT"},
                    },
                }
            },
            "/auth/resetPassword": {
                "post": {
                    "tags": ["Auth"],
                    "summary": "Reset password",
                    "description": "Sets a new password when email, vCode, and password match the stored reset code.",
                    "consumes": ["application/x-www-form-urlencoded"],
                    "parameters": [
                        form_param("email", "string", True, "User email"),
                        form_param("vCode", "string", True, "Reset verification code"),
                        form_param("password", "string", True, "New password"),
                    ],
                    "responses": {
                        "200": {"description": "Password reset successfully"},
                        "400": {"description": "Invalid or missing form variables"},
                        "401": {"description": "Invalid reset code"},
                        "500": {"description": "Password reset failed"},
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

    Swagger(
        app,
        template=template,
        config={
            "headers": [],
            "specs": [
                {
                    "endpoint": "apispec",
                    "route": "/apispec.json",
                    "rule_filter": lambda rule: True,
                    "model_filter": lambda tag: True,
                }
            ],
            "static_url_path": "/flasgger_static",
            "swagger_ui": True,
            "specs_route": "/apidocs/",
        },
    )