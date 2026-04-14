"""
Enhanced Calendar Service with role-based filtering and event synchronization
"""
from datetime import datetime, timedelta, date
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, false as sql_false

from models.models import (
    CalendarAvarta, User, Project, Sprint, Task, SubTask, Comment,
    Leave, Epic, Feature, UserStory, UserRole, LeaveStatus, CalendarStatus
)
from schemas.schemas import CalendarEventType


def get_todays_tasks(db: Session, user_id: int) -> List[CalendarAvarta]:
    """
    Get all tasks scheduled for today for a specific user
    """
    today_start = datetime.combine(datetime.utcnow().date(), datetime.min.time())
    today_end = datetime.combine(datetime.utcnow().date(), datetime.max.time())
    
    return db.query(CalendarAvarta).filter(
        and_(
            CalendarAvarta.assigned_to == user_id,
            CalendarAvarta.event_type.in_([
                CalendarEventType.TASK,
                CalendarEventType.SUB_TASK,
                CalendarEventType.TESTING_TASK
            ]),
            CalendarAvarta.start_datetime >= today_start,
            CalendarAvarta.start_datetime <= today_end
        )
    ).order_by(CalendarAvarta.start_datetime).all()


def get_employees_on_leave_today(db: Session) -> List[dict]:
    """
    Get all employees who are on approved leave today
    """
    today = datetime.utcnow().date()
    
    leaves = db.query(Leave).filter(
        and_(
            Leave.status == LeaveStatus.APPROVED,
            Leave.start_date <= datetime.combine(today, datetime.max.time()),
            Leave.end_date >= datetime.combine(today, datetime.min.time())
        )
    ).all()
    
    result = []
    for leave in leaves:
        user = db.query(User).filter(User.id == leave.user_id).first()
        if user:
            result.append({
                "id": leave.id,
                "user_id": user.id,
                "user_name": user.name,
                "user_email": user.email,
                "leave_type": leave.leave_type,
                "start_date": leave.start_date,
                "end_date": leave.end_date,
                "reason": leave.reason
            })
    
    return result


def get_events_by_role(
    db: Session,
    user: User,
    start: Optional[datetime] = None,
    end: Optional[datetime] = None
) -> List[CalendarAvarta]:
    """
    Get calendar events filtered by user role
    
    - Admin: All events
    - Product Owner: All project-related events
    - Scrum Master: All team events
    - Developer/Tester: Assigned events + project/sprint events
    - Client: Project events only (read-only)
    """
    query = db.query(CalendarAvarta)
    
    # Apply date range filter
    if start or end:
        start_bound = start or datetime.min
        end_bound = end or datetime.max
        query = query.filter(
            CalendarAvarta.start_datetime <= end_bound,
            CalendarAvarta.end_datetime >= start_bound,
        )
    
    # Role-based filtering
    if user.role == UserRole.ADMIN:
        # Admin sees everything
        pass
    
    elif user.role == UserRole.PRODUCT_OWNER:
        # Product Owner sees all project-related events
        # Get all projects where user is involved
        user_projects = db.query(Project.id).filter(
            or_(
                Project.owner_id == user.id,
                Project.client_id == user.id
            )
        ).all()
        # SQLAlchemy may return tuples/Rows for single-column queries
        project_ids = [p[0] for p in user_projects]
        
        query = query.filter(
            or_(
                CalendarAvarta.project_id.in_(project_ids),
                CalendarAvarta.created_by == user.id
            )
        )
    
    elif user.role == UserRole.SCRUM_MASTER:
        # Scrum Master sees all team events
        # Get all projects where user is owner or involved
        user_projects = db.query(Project.id).filter(
            Project.owner_id == user.id
        ).all()
        project_ids = [p[0] for p in user_projects]
        
        query = query.filter(
            or_(
                CalendarAvarta.project_id.in_(project_ids),
                CalendarAvarta.created_by == user.id,
                CalendarAvarta.assigned_to == user.id
            )
        )
    
    elif user.role in [UserRole.DEVELOPER, UserRole.TESTER]:
        # Developers and Testers see:
        # 1. Events assigned to them
        # 2. Project/Sprint events they're part of
        user_tasks = db.query(Task.project_id, Task.sprint_id).filter(
            Task.assigned_to == user.id
        ).all()
        
        project_ids = list(set([t.project_id for t in user_tasks if t.project_id]))
        sprint_ids = list(set([t.sprint_id for t in user_tasks if t.sprint_id]))
        
        clauses = [CalendarAvarta.assigned_to == user.id]
        if project_ids:
            clauses.append(CalendarAvarta.project_id.in_(project_ids))
        if sprint_ids:
            clauses.append(CalendarAvarta.sprint_id.in_(sprint_ids))
        query = query.filter(or_(*clauses) if clauses else sql_false())
    
    elif user.role == UserRole.CLIENT:
        # Clients see only project-level events for their projects
        user_projects = db.query(Project.id).filter(
            Project.client_id == user.id
        ).all()
        project_ids = [p[0] for p in user_projects]
        
        query = query.filter(
            and_(
                CalendarAvarta.project_id.in_(project_ids),
                CalendarAvarta.event_type.in_([
                    CalendarEventType.PROJECT,
                    CalendarEventType.SPRINT,
                    CalendarEventType.RELEASE,
                    CalendarEventType.MEETING
                ])
            )
        )
    
    return query.order_by(CalendarAvarta.start_datetime.asc()).all()


def sync_project_to_calendar(db: Session, project: Project, created_by_id: int):
    """
    Automatically create calendar events when a project is created/updated
    """
    # Check if event already exists
    existing = db.query(CalendarAvarta).filter(
        and_(
            CalendarAvarta.project_id == project.id,
            CalendarAvarta.event_type == CalendarEventType.PROJECT
        )
    ).first()
    
    if existing:
        # Update existing event
        existing.event_title = f"Project: {project.title}"
        existing.event_description = project.description
        existing.start_datetime = project.start_date
        existing.end_datetime = project.end_date or project.start_date
        existing.status = CalendarStatus.IN_PROGRESS if project.status == "active" else CalendarStatus.COMPLETED
        db.commit()
        return existing
    else:
        # Create new event
        event = CalendarAvarta(
            event_title=f"Project: {project.title}",
            event_description=project.description,
            event_type=CalendarEventType.PROJECT,
            start_datetime=project.start_date,
            end_datetime=project.end_date or project.start_date,
            created_by=created_by_id,
            project_id=project.id,
            status=CalendarStatus.IN_PROGRESS if project.status == "active" else CalendarStatus.COMPLETED,
            color_code="#3B82F6"  # Blue for projects
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event


def sync_sprint_to_calendar(db: Session, sprint: Sprint, created_by_id: int):
    """
    Automatically create/update calendar events when a sprint is created/updated
    """
    existing = db.query(CalendarAvarta).filter(
        and_(
            CalendarAvarta.sprint_id == sprint.id,
            CalendarAvarta.event_type == CalendarEventType.SPRINT
        )
    ).first()
    
    # Map sprint status to calendar status
    status_map = {
        "planning": CalendarStatus.SCHEDULED,
        "active": CalendarStatus.IN_PROGRESS,
        "completed": CalendarStatus.COMPLETED
    }
    
    if existing:
        existing.event_title = f"Sprint: {sprint.name}"
        existing.event_description = sprint.goal
        existing.start_datetime = sprint.start_date
        existing.end_datetime = sprint.end_date
        existing.status = status_map.get(sprint.status, CalendarStatus.SCHEDULED)
        db.commit()
        return existing
    else:
        event = CalendarAvarta(
            event_title=f"Sprint: {sprint.name}",
            event_description=sprint.goal,
            event_type=CalendarEventType.SPRINT,
            start_datetime=sprint.start_date,
            end_datetime=sprint.end_date,
            created_by=created_by_id,
            project_id=sprint.project_id,
            sprint_id=sprint.id,
            status=status_map.get(sprint.status, CalendarStatus.SCHEDULED),
            color_code="#EC4899"  # Pink for sprints
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event


def sync_task_to_calendar(db: Session, task: Task, created_by_id: int):
    """
    Automatically create/update calendar events when a task is assigned
    """
    if not task.assigned_to:
        return None
    
    # Determine start and end dates
    # If task doesn't have explicit dates, use sprint dates or current date
    if task.sprint_id:
        sprint = db.query(Sprint).filter(Sprint.id == task.sprint_id).first()
        start_date = sprint.start_date if sprint else datetime.utcnow()
        end_date = sprint.end_date if sprint else start_date + timedelta(days=7)
    else:
        start_date = datetime.utcnow()
        end_date = start_date + timedelta(days=7)
    
    existing = db.query(CalendarAvarta).filter(
        and_(
            CalendarAvarta.task_id == task.id,
            CalendarAvarta.event_type.in_([CalendarEventType.TASK, CalendarEventType.TESTING_TASK])
        )
    ).first()
    
    event_type = CalendarEventType.TESTING_TASK if task.type.value == "testing" else CalendarEventType.TASK
    
    if existing:
        existing.event_title = f"Task: {task.title}"
        existing.event_description = task.description
        existing.assigned_to = task.assigned_to
        existing.start_datetime = start_date
        existing.end_datetime = end_date
        db.commit()
        return existing
    else:
        event = CalendarAvarta(
            event_title=f"Task: {task.title}",
            event_description=task.description,
            event_type=event_type,
            start_datetime=start_date,
            end_datetime=end_date,
            created_by=created_by_id,
            assigned_to=task.assigned_to,
            project_id=task.project_id,
            sprint_id=task.sprint_id,
            task_id=task.id,
            status=CalendarStatus.SCHEDULED,
            color_code="#14B8A6"  # Teal for tasks
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event


def sync_user_story_to_calendar(db: Session, user_story: UserStory, created_by_id: int):
    """
    Create calendar event when user story is approved
    Only creates event if user story is approved
    """
    from models.models import BacklogStatus
    
    if user_story.approval_status != BacklogStatus.APPROVED:
        # Remove calendar event if it exists and story is not approved
        existing = db.query(CalendarAvarta).filter(
            and_(
                CalendarAvarta.event_type == CalendarEventType.USER_STORY,
                CalendarAvarta.project_id == user_story.project_id
            )
        ).filter(
            CalendarAvarta.event_title.like(f"%{user_story.title}%")
        ).first()
        
        if existing:
            db.delete(existing)
            db.commit()
        return None
    
    # User story is approved, create/update calendar event
    existing = db.query(CalendarAvarta).filter(
        and_(
            CalendarAvarta.event_type == CalendarEventType.USER_STORY,
            CalendarAvarta.project_id == user_story.project_id
        )
    ).filter(
        CalendarAvarta.event_title.like(f"%{user_story.title}%")
    ).first()
    
    # Use approval date as start, estimate end date
    start_date = user_story.approval_date or datetime.utcnow()
    # Estimate 2 weeks for user story completion
    end_date = start_date + timedelta(days=14)
    
    if existing:
        existing.event_title = f"User Story: {user_story.title}"
        existing.event_description = user_story.description
        existing.start_datetime = start_date
        existing.end_datetime = end_date
        db.commit()
        return existing
    else:
        event = CalendarAvarta(
            event_title=f"User Story: {user_story.title}",
            event_description=user_story.description,
            event_type=CalendarEventType.USER_STORY,
            start_datetime=start_date,
            end_datetime=end_date,
            created_by=created_by_id,
            project_id=user_story.project_id,
            status=CalendarStatus.SCHEDULED,
            color_code="#F59E0B"  # Orange for user stories
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event


def sync_leave_to_calendar(db: Session, leave: Leave):
    """
    Create calendar event when leave is approved
    """
    if leave.status != LeaveStatus.APPROVED:
        # Remove calendar event if exists and leave is not approved
        existing = db.query(CalendarAvarta).filter(
            and_(
                CalendarAvarta.event_type == CalendarEventType.LEAVE,
                CalendarAvarta.assigned_to == leave.user_id,
                CalendarAvarta.start_datetime == leave.start_date
            )
        ).first()
        
        if existing:
            db.delete(existing)
            db.commit()
        return None
    
    # Leave is approved, create calendar event
    user = db.query(User).filter(User.id == leave.user_id).first()
    
    existing = db.query(CalendarAvarta).filter(
        and_(
            CalendarAvarta.event_type == CalendarEventType.LEAVE,
            CalendarAvarta.assigned_to == leave.user_id,
            CalendarAvarta.start_datetime == leave.start_date
        )
    ).first()
    
    leave_title = f"Leave: {user.name} - {leave.leave_type.value.replace('_', ' ').title()}"
    
    if existing:
        existing.event_title = leave_title
        existing.event_description = leave.reason
        existing.end_datetime = leave.end_date
        db.commit()
        return existing
    else:
        event = CalendarAvarta(
            event_title=leave_title,
            event_description=leave.reason,
            event_type=CalendarEventType.LEAVE,
            start_datetime=leave.start_date,
            end_datetime=leave.end_date,
            created_by=leave.user_id,
            assigned_to=leave.user_id,
            status=CalendarStatus.SCHEDULED,
            is_all_day=True,
            color_code="#6B7280"  # Gray for leave
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event
