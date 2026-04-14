from datetime import datetime, timedelta, date
from typing import Optional, Literal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.models import CalendarAvarta, User, Project, Sprint, Task, SubTask, Comment
from schemas.schemas import CalendarEventType, CalendarCreate, CalendarUpdate


def _validate_datetime_range(start: datetime, end: datetime):
    if end <= start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="end_datetime must be after start_datetime",
        )


def _validate_fk(db: Session, model_cls, object_id: Optional[int], field_name: str):
    if object_id is None:
        return None
    instance = db.query(model_cls).filter(model_cls.id == object_id).first()
    if not instance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{field_name} not found",
        )
    return instance


def _validate_event_context(
    db: Session,
    event_type: CalendarEventType,
    project_id: Optional[int],
    sprint_id: Optional[int],
    task_id: Optional[int],
    sub_task_id: Optional[int],
    bug_id: Optional[int],
    assigned_to: Optional[int],
):
    # required mapping per event type
    required_map = {
        CalendarEventType.BUG: ("bug_id", bug_id),
        CalendarEventType.TASK: ("task_id", task_id),
        CalendarEventType.SUB_TASK: ("sub_task_id", sub_task_id),
        CalendarEventType.SPRINT: ("sprint_id", sprint_id),
        CalendarEventType.TESTING_TASK: ("task_id", task_id),
    }
    if event_type in required_map:
        field, value = required_map[event_type]
        if value is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field} is required for event_type {event_type}",
            )

    # optional/required existence checks
    _validate_fk(db, Project, project_id, "project_id")
    _validate_fk(db, Sprint, sprint_id, "sprint_id")
    _validate_fk(db, Task, task_id, "task_id")
    _validate_fk(db, SubTask, sub_task_id, "sub_task_id")
    _validate_fk(db, Comment, bug_id, "bug_id")
    _validate_fk(db, User, assigned_to, "assigned_to")


def create_event(db: Session, current_user: User, payload: CalendarCreate):
    _validate_datetime_range(payload.start_datetime, payload.end_datetime)
    _validate_event_context(
        db=db,
        event_type=payload.event_type,
        project_id=payload.project_id,
        sprint_id=payload.sprint_id,
        task_id=payload.task_id,
        sub_task_id=payload.sub_task_id,
        bug_id=payload.bug_id,
        assigned_to=payload.assigned_to,
    )

    event = CalendarAvarta(
        event_title=payload.event_title,
        event_description=payload.event_description,
        event_type=payload.event_type,
        start_datetime=payload.start_datetime,
        end_datetime=payload.end_datetime,
        created_by=current_user.id,
        assigned_to=payload.assigned_to,
        project_id=payload.project_id,
        sprint_id=payload.sprint_id,
        task_id=payload.task_id,
        sub_task_id=payload.sub_task_id,
        bug_id=payload.bug_id,
        status=payload.status,
        is_all_day=payload.is_all_day,
        color_code=payload.color_code,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def update_event(db: Session, event_id: int, payload: CalendarUpdate):
    event = db.query(CalendarAvarta).filter(CalendarAvarta.calendar_id == event_id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    # merge existing values with incoming updates for validation
    merged = {**event.__dict__}
    for k, v in payload.dict(exclude_unset=True).items():
        merged[k] = v

    # validate datetime if provided
    start = merged.get("start_datetime")
    end = merged.get("end_datetime")
    if start and end:
        _validate_datetime_range(start, end)

    _validate_event_context(
        db=db,
        event_type=merged.get("event_type"),
        project_id=merged.get("project_id"),
        sprint_id=merged.get("sprint_id"),
        task_id=merged.get("task_id"),
        sub_task_id=merged.get("sub_task_id"),
        bug_id=merged.get("bug_id"),
        assigned_to=merged.get("assigned_to"),
    )

    for field, value in payload.dict(exclude_unset=True).items():
        setattr(event, field, value)

    db.commit()
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int):
    event = db.query(CalendarAvarta).filter(CalendarAvarta.calendar_id == event_id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    db.delete(event)
    db.commit()
    return {"detail": "Event deleted"}


def get_events_by_date_range(
    db: Session,
    start: Optional[datetime],
    end: Optional[datetime],
    assigned_to: Optional[int] = None,
    project_id: Optional[int] = None,
    event_type: Optional[CalendarEventType] = None,
):
    query = db.query(CalendarAvarta)

    if start or end:
        start_bound = start or datetime.min
        end_bound = end or datetime.max
        query = query.filter(
            CalendarAvarta.start_datetime <= end_bound,
            CalendarAvarta.end_datetime >= start_bound,
        )

    if assigned_to:
        query = query.filter(CalendarAvarta.assigned_to == assigned_to)

    if project_id:
        query = query.filter(CalendarAvarta.project_id == project_id)

    if event_type:
        query = query.filter(CalendarAvarta.event_type == event_type)

    return query.order_by(CalendarAvarta.start_datetime.asc()).all()


def get_events_by_user(db: Session, user_id: int):
    return (
        db.query(CalendarAvarta)
        .filter(CalendarAvarta.assigned_to == user_id)
        .order_by(CalendarAvarta.start_datetime.asc())
        .all()
    )


def get_events_for_sprint(db: Session, sprint_id: int):
    return (
        db.query(CalendarAvarta)
        .filter(CalendarAvarta.sprint_id == sprint_id)
        .order_by(CalendarAvarta.start_datetime.asc())
        .all()
    )


def get_events_for_task(db: Session, task_id: int):
    return (
        db.query(CalendarAvarta)
        .filter(CalendarAvarta.task_id == task_id)
        .order_by(CalendarAvarta.start_datetime.asc())
        .all()
    )

