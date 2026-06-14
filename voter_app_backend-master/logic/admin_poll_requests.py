"""Admin editorial workflow for poll (survey) requests."""
from __future__ import annotations

from logic.admin_editorial_ballots import (
    AdminBallotRequestDetail,
    AdminBallotRequestsList,
    make_decision_classes,
)


class AdminPollRequestsList(AdminBallotRequestsList):
    ballot_kind = "SURVEY"


class AdminPollRequestDetail(AdminBallotRequestDetail):
    ballot_kind = "SURVEY"


AdminApprovePoll, AdminRejectPoll, AdminRequestChangesPoll = make_decision_classes("SURVEY", "Poll")


def register_admin_poll_routes(api) -> None:
    api.add_resource(AdminPollRequestsList, "/admin/poll-requests")
    api.add_resource(AdminPollRequestDetail, "/admin/poll-requests/<int:request_id>")
    api.add_resource(AdminApprovePoll, "/admin/poll-requests/<int:request_id>/approve")
    api.add_resource(AdminRejectPoll, "/admin/poll-requests/<int:request_id>/reject")
    api.add_resource(
        AdminRequestChangesPoll,
        "/admin/poll-requests/<int:request_id>/request-changes",
    )
