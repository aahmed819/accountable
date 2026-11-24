from sqlalchemy import select


class RecordError(Exception):
    def __init__(self, code, message, fields=None, status=422):
        super().__init__(message)
        self.code = code
        self.fields = fields or {}
        self.status = status


def field_error(field, message):
    return RecordError("relationship", message, {field: message})


def get_record(connection, table, record_id, label):
    row = connection.execute(select(table).where(table.c.id == record_id)).mappings().one_or_none()
    if row is None:
        raise RecordError("not_found", f"{label} no longer exists.", status=404)
    return dict(row)


def rows(connection, query):
    return [dict(row) for row in connection.execute(query).mappings()]


def exists(connection, table, criterion):
    return bool(connection.scalar(select(select(table.c.id).where(criterion).exists())))
