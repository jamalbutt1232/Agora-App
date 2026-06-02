"""Helpers for MySQL CALL … OUT @stat patterns (mysql-connector-python)."""


def drain_stored_results(cursor) -> None:
    """Consume result sets left open by a stored procedure CALL."""
    try:
        for result in cursor.stored_results():
            try:
                result.fetchall()
            except Exception:
                pass
    except AttributeError:
        pass
    try:
        while cursor.nextset():
            pass
    except Exception:
        pass


def fetch_session_out_int(cursor, var_name: str = "@stat") -> int:
    drain_stored_results(cursor)
    cursor.execute(f"SELECT {var_name} AS stat")
    row = cursor.fetchone()
    if row is None:
        return 0
    if isinstance(row, dict):
        return int(row.get("stat") or 0)
    return int(row[0] or 0)


def call_named_procedure_out_stat(
    cursor,
    procedure_name: str,
    in_params: tuple | list,
) -> int:
    """
    Call a procedure whose last parameter is OUT int.
    Uses cursor.callproc so OUT values are returned without a follow-up SELECT.
    """
    args = [*in_params, 0]
    result_args = cursor.callproc(procedure_name, args)
    drain_stored_results(cursor)
    if not result_args:
        return 0
    return int(result_args[-1] or 0)


def call_procedure_out_stat(cursor, call_sql: str, params: dict, var_name: str = "@stat") -> int:
    cursor.execute(f"SET {var_name} = 0")
    cursor.execute(call_sql, params)
    return fetch_session_out_int(cursor, var_name)
