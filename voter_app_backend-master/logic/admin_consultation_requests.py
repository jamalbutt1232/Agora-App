"""Admin editorial workflow for municipal consultation requests."""
from __future__ import annotations

from logic.admin_editorial_ballots import (
    AdminBallotRequestDetail,
    AdminBallotRequestsList,
    make_decision_classes,
)


class AdminConsultationRequestsList(AdminBallotRequestsList):
    ballot_kind = "CONSULTATION"


class AdminConsultationRequestDetail(AdminBallotRequestDetail):
    ballot_kind = "CONSULTATION"


AdminApproveConsultation, AdminRejectConsultation, AdminRequestChangesConsultation = (
    make_decision_classes("CONSULTATION", "Consultation")
)


def register_admin_consultation_routes(api) -> None:
    api.add_resource(AdminConsultationRequestsList, "/admin/consultation-requests")
    api.add_resource(
        AdminConsultationRequestDetail,
        "/admin/consultation-requests/<int:request_id>",
    )
    api.add_resource(
        AdminApproveConsultation,
        "/admin/consultation-requests/<int:request_id>/approve",
    )
    api.add_resource(
        AdminRejectConsultation,
        "/admin/consultation-requests/<int:request_id>/reject",
    )
    api.add_resource(
        AdminRequestChangesConsultation,
        "/admin/consultation-requests/<int:request_id>/request-changes",
    )
