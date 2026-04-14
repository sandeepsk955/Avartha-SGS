"""
Enhanced Calendar Routes with Dashboard Integration and Role-Based Access
"""
from datetime import datetime, date, timedelta
from typing import Optional, Literal, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from models.models import CalendarAvarta, User, Leave
from schemas.schemas import (
    CalendarResponse, CalendarCreate, CalendarUpdate, CalendarEventType,
    LeaveCreate, LeaveUpdate, LeaveResponse, LeaveStatus
)
from app.database import get_db
from core.auth import get_current_user
from services import calendar_service
from services.calendar_enhanced import (
    get_todays_tasks,
    get_employees_on_leave_today,
    get_events_by_role,
    sync_leave_to_calendar
)

router = APIRouter(prefix="/calendar", tags=["Calendar"])


# ============ Dashboard Endpoints ============

@router.get("/dashboard/todays-tasks", response_model=List[CalendarResponse])
def get_dashboard_todays_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all tasks scheduled for today for the current user
    Used in Dashboard widget
    """
    return get_todays_tasks(db, current_user.id)


@router.get("/dashboard/employees-on-leave")
def get_dashboard_employees_on_leave(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all employees who are on approved leave today
    Used in Dashboard widget
    """
    return get_employees_on_leave_today(db)


# ============ Calendar Events Endpoints ============

@router.post("/events", response_model=CalendarResponse)
def create_event(
    payload: CalendarCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new calendar event"""
    return calendar_service.create_event(db, current_user, payload)


@router.get("/events", response_model=List[CalendarResponse])
def list_events(
    start: Optional[datetime] = Query(None, description="Start of range"),
    end: Optional[datetime] = Query(None, description="End of range"),
    view: Optional[Literal["daily", "weekly", "monthly", "yearly"]] = Query(None),
    reference_date: Optional[date] = Query(None, description="Reference date for view window"),
    assigned_to: Optional[int] = Query(None),
    project_id: Optional[int] = Query(None),
    event_type: Optional[CalendarEventType] = Query(None),
    role_filtered: bool = Query(True, description="Apply role-based filtering"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get calendar events with optional filters
    
    - Supports daily, weekly, monthly, yearly views
    - Role-based filtering by default
    - Can filter by assigned user, project, event type
    """
    # Convenience windows (daily/weekly/monthly/yearly) override explicit start/end
    if view and not (start or end):
        ref = reference_date or datetime.utcnow().date()
        
        if view == "daily":
            window_start = datetime.combine(ref, datetime.min.time())
            window_end = datetime.combine(ref, datetime.max.time())
        
        elif view == "weekly":
            # Start from Monday of the week
            days_since_monday = ref.weekday()
            monday = ref - timedelta(days=days_since_monday)
            window_start = datetime.combine(monday, datetime.min.time())
            window_end = window_start + timedelta(days=6, hours=23, minutes=59, seconds=59)
        
        elif view == "monthly":
            first_day = ref.replace(day=1)
            if first_day.month == 12:
                next_month_first = first_day.replace(year=first_day.year + 1, month=1, day=1)
            else:
                next_month_first = first_day.replace(month=first_day.month + 1, day=1)
            last_day = next_month_first - timedelta(seconds=1)
            window_start = datetime.combine(first_day, datetime.min.time())
            # `last_day` may be a `date` or `datetime`; ensure we pass a `date` to combine
            last_day_date = last_day if isinstance(last_day, date) else last_day.date()
            window_end = datetime.combine(last_day_date, datetime.max.time())
        
        elif view == "yearly":
            first_day = ref.replace(month=1, day=1)
            last_day = ref.replace(month=12, day=31)
            window_start = datetime.combine(first_day, datetime.min.time())
            window_end = datetime.combine(last_day, datetime.max.time())
        
        start, end = window_start, window_end
    
    # Use role-based filtering if requested
    if role_filtered:
        events = get_events_by_role(db, current_user, start, end)
    else:
        # Use original service method without role filtering
        events = calendar_service.get_events_by_date_range(
            db=db,
            start=start,
            end=end,
            assigned_to=assigned_to,
            project_id=project_id,
            event_type=event_type,
        )

    # Apply additional filters on the in-memory list
    if assigned_to:
        events = [e for e in events if e.assigned_to == assigned_to]
    if project_id:
        events = [e for e in events if e.project_id == project_id]
    if event_type:
        events = [e for e in events if e.event_type == event_type]

    # Hide specific event types from calendar responses
    hidden_types = {
        CalendarEventType.DEADLINE,
        CalendarEventType.LEAVE,
        CalendarEventType.MEETING,
    }
    events = [e for e in events if e.event_type not in hidden_types]

    return events


@router.get("/events/{event_id}", response_model=CalendarResponse)
def get_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get a specific calendar event by ID"""
    event = db.query(CalendarAvarta).filter(CalendarAvarta.calendar_id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@router.put("/events/{event_id}", response_model=CalendarResponse)
def update_event(
    event_id: int,
    payload: CalendarUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a calendar event"""
    return calendar_service.update_event(db, event_id, payload)


@router.delete("/events/{event_id}")
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a calendar event"""
    return calendar_service.delete_event(db, event_id)


# ============ Leave Management Endpoints ============

@router.post("/leave", response_model=LeaveResponse)
def create_leave_request(
    payload: LeaveCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a new leave request
    Leave will be in PENDING status until approved
    """
    # Use current user if user_id not specified
    user_id = payload.user_id if payload.user_id else current_user.id
    
    # Validate date range
    if payload.end_date < payload.start_date:
        raise HTTPException(status_code=400, detail="End date must be after start date")
    
    leave = Leave(
        user_id=user_id,
        leave_type=payload.leave_type,
        start_date=payload.start_date,
        end_date=payload.end_date,
        reason=payload.reason,
        status=LeaveStatus.PENDING
    )
    
    db.add(leave)
    db.commit()
    db.refresh(leave)
    
    # Add user name for response
    user = db.query(User).filter(User.id == leave.user_id).first()
    leave_response = LeaveResponse.model_validate(leave)
    leave_response.user_name = user.name if user else None
    
    return leave_response


@router.get("/leave", response_model=List[LeaveResponse])
def list_leave_requests(
    status: Optional[LeaveStatus] = Query(None),
    user_id: Optional[int] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get leave requests with optional filters
    
    - Admins and Scrum Masters can see all leaves
    - Others can only see their own leaves
    """
    from models.models import UserRole
    
    query = db.query(Leave)
    
    # Role-based filtering
    if current_user.role not in [UserRole.ADMIN, UserRole.SCRUM_MASTER]:
        query = query.filter(Leave.user_id == current_user.id)
    elif user_id:
        query = query.filter(Leave.user_id == user_id)
    
    # Status filter
    if status:
        query = query.filter(Leave.status == status)
    
    # Date range filter
    if start_date:
        query = query.filter(Leave.end_date >= datetime.combine(start_date, datetime.min.time()))
    if end_date:
        query = query.filter(Leave.start_date <= datetime.combine(end_date, datetime.max.time()))
    
    leaves = query.order_by(Leave.created_at.desc()).all()
    
    # Enrich with user names
    result = []
    for leave in leaves:
        user = db.query(User).filter(User.id == leave.user_id).first()
        approver = db.query(User).filter(User.id == leave.approved_by).first() if leave.approved_by else None
        
        leave_response = LeaveResponse.model_validate(leave)
        leave_response.user_name = user.name if user else None
        leave_response.approver_name = approver.name if approver else None
        result.append(leave_response)
    
    return result


@router.get("/leave/{leave_id}", response_model=LeaveResponse)
def get_leave_request(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get a specific leave request"""
    leave = db.query(Leave).filter(Leave.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    # Check permissions
    from models.models import UserRole
    if current_user.role not in [UserRole.ADMIN, UserRole.SCRUM_MASTER] and leave.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this leave request")
    
    # Enrich with user names
    user = db.query(User).filter(User.id == leave.user_id).first()
    approver = db.query(User).filter(User.id == leave.approved_by).first() if leave.approved_by else None
    
    leave_response = LeaveResponse.model_validate(leave)
    leave_response.user_name = user.name if user else None
    leave_response.approver_name = approver.name if approver else None
    
    return leave_response


@router.put("/leave/{leave_id}", response_model=LeaveResponse)
def update_leave_request(
    leave_id: int,
    payload: LeaveUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update a leave request
    
    - Users can update their own pending leaves
    - Admins/Scrum Masters can approve/reject leaves
    """
    from models.models import UserRole
    
    leave = db.query(Leave).filter(Leave.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    # Check permissions
    is_admin_or_sm = current_user.role in [UserRole.ADMIN, UserRole.SCRUM_MASTER]
    is_owner = leave.user_id == current_user.id
    
    if not (is_admin_or_sm or is_owner):
        raise HTTPException(status_code=403, detail="Not authorized to update this leave request")
    
    # Only owner can update details, only admin/SM can approve/reject
    if payload.status and payload.status in [LeaveStatus.APPROVED, LeaveStatus.REJECTED]:
        if not is_admin_or_sm:
            raise HTTPException(status_code=403, detail="Only admins and scrum masters can approve/reject leaves")
        
        leave.status = payload.status
        leave.approved_by = current_user.id
        leave.approved_at = datetime.utcnow()
        
        if payload.rejection_reason:
            leave.rejection_reason = payload.rejection_reason
        
        # Sync to calendar if approved
        sync_leave_to_calendar(db, leave)
    
    # Update other fields
    if payload.leave_type:
        leave.leave_type = payload.leave_type
    if payload.start_date:
        leave.start_date = payload.start_date
    if payload.end_date:
        leave.end_date = payload.end_date
    if payload.reason:
        leave.reason = payload.reason
    
    db.commit()
    db.refresh(leave)
    
    # Enrich response
    user = db.query(User).filter(User.id == leave.user_id).first()
    approver = db.query(User).filter(User.id == leave.approved_by).first() if leave.approved_by else None
    
    leave_response = LeaveResponse.model_validate(leave)
    leave_response.user_name = user.name if user else None
    leave_response.approver_name = approver.name if approver else None
    
    return leave_response


@router.delete("/leave/{leave_id}")
def delete_leave_request(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a leave request (only if pending and owned by user)"""
    from models.models import UserRole
    
    leave = db.query(Leave).filter(Leave.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    # Check permissions
    is_admin = current_user.role == UserRole.ADMIN
    is_owner = leave.user_id == current_user.id
    
    if not (is_admin or (is_owner and leave.status == LeaveStatus.PENDING)):
        raise HTTPException(
            status_code=403,
            detail="Can only delete your own pending leave requests"
        )
    
    # Remove from calendar if it was synced
    sync_leave_to_calendar(db, leave)
    
    db.delete(leave)
    db.commit()
    
    return {"detail": "Leave request deleted successfully"}
