from datetime import datetime, date, timedelta
from typing import Optional, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from models.models import CalendarAvarta, User
from schemas.schemas import CalendarResponse, CalendarCreate, CalendarUpdate, CalendarEventType
from app.database import get_db
from core.auth import get_current_user
from services import calendar_service

router = APIRouter(prefix="/calendar/events", tags=["Calendar"])


@router.post("/", response_model=CalendarResponse)
def create_event(
    payload: CalendarCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return calendar_service.create_event(db, current_user, payload)


@router.get("/", response_model=list[CalendarResponse])
def list_events(
    start: Optional[datetime] = Query(None, description="Start of range"),
    end: Optional[datetime] = Query(None, description="End of range"),
    view: Optional[Literal["weekly", "monthly"]] = Query(None, description="Convenience window: weekly or monthly"),
    reference_date: Optional[date] = Query(None, description="Reference date for weekly/monthly window; defaults to today"),
    assigned_to: Optional[int] = Query(None),
    project_id: Optional[int] = Query(None),
    event_type: Optional[CalendarEventType] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Convenience windows (weekly/monthly) override explicit start/end unless they are provided
    if view in {"weekly", "monthly"} and not (start or end):
        ref = reference_date or datetime.utcnow().date()
        if view == "weekly":
            window_start = datetime.combine(ref, datetime.min.time())
            window_end = window_start + timedelta(days=6, hours=23, minutes=59, seconds=59)
        else:  # monthly
            first_day = ref.replace(day=1)
            if first_day.month == 12:
                next_month_first = first_day.replace(year=first_day.year + 1, month=1, day=1)
            else:
                next_month_first = first_day.replace(month=first_day.month + 1, day=1)
            last_day = next_month_first - timedelta(seconds=1)
            window_start = datetime.combine(first_day, datetime.min.time())
            window_end = datetime.combine(last_day.date(), datetime.max.time())
        start, end = window_start, window_end

    return calendar_service.get_events_by_date_range(
        db=db,
        start=start,
        end=end,
        assigned_to=assigned_to,
        project_id=project_id,
        event_type=event_type,
    )


@router.get("/{event_id}", response_model=CalendarResponse)
def get_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    event = db.query(CalendarAvarta).filter(CalendarAvarta.calendar_id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@router.put("/{event_id}", response_model=CalendarResponse)
def update_event(
    event_id: int,
    payload: CalendarUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return calendar_service.update_event(db, event_id, payload)


@router.delete("/{event_id}")
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return calendar_service.delete_event(db, event_id)

