from unittest.mock import MagicMock

from logic.procedure_call import (
    call_named_procedure_out_stat,
    call_procedure_out_stat,
    drain_stored_results,
)


def test_drain_stored_results_uses_stored_results():
    cursor = MagicMock()
    result = MagicMock()
    cursor.stored_results.return_value = [result]
    drain_stored_results(cursor)
    result.fetchall.assert_called_once()


def test_call_procedure_out_stat_reads_out_variable():
    cursor = MagicMock()
    cursor.fetchone.return_value = {"stat": 3}
    cursor.stored_results.return_value = []

    stat = call_procedure_out_stat(cursor, "CALL addVote(%s, @stat)", {"userID": 1})

    assert stat == 3
    assert cursor.execute.call_count >= 2


def test_call_named_procedure_out_stat_uses_callproc():
    cursor = MagicMock()
    cursor.callproc.return_value = [1, 2, 1, 0, 249]
    cursor.stored_results.return_value = []

    stat = call_named_procedure_out_stat(cursor, "addVote", (1, 2, 1, 0))

    assert stat == 249
    cursor.callproc.assert_called_once_with("addVote", [1, 2, 1, 0, 0])
