"""
CORRECTED TASK FLOW:
1. User Story must be APPROVED (in Product Backlog)
2. User Story must be added to Sprint (Sprint Backlog)
3. THEN Developer can create Tasks from that User Story
"""

from enum import Enum
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import joinedload

import models
import schemas
from app.database import get_db
from core.auth import get_admin_and_scrum_master_and_dev_user, get_current_user, get_developer_user, get_tester_user

# 🔔 Notification imports
from services.notification_helpers import (
    notify_task_assigned,
    notify_task_updated,
    notify_task_completed,
    get_scrum_master,
    notify_task_ready_for_testing,
    notify_task_testing_failed,
    notify_task_test_completed
)

router = APIRouter(prefix="/tasks", tags=["Tasks"])
from services import calendar_service
from datetime import timedelta

@router.post("/", response_model=schemas.TaskResponse)
async def create_task(
    task: schemas.TaskCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Create a task. 
    - Feature/Development → must link to approved User Story
    - Bug Fix → direct task creation without User Story
    """

    if current_user.role not in [models.UserRole.DEVELOPER, models.UserRole.ADMIN, models.UserRole.SCRUM_MASTER]:
        raise HTTPException(status_code=403, detail="Only developers, admins, or scrum masters can create tasks")

    # ✅ Validate project
    project = db.query(models.Project).filter(models.Project.id == task.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # 🔥 Conditional User Story check
    if task.type in ["development", "feature"]:
        if not task.user_story_id:
            raise HTTPException(status_code=400, detail="User Story is required for feature/development tasks")

        user_story = db.query(models.UserStory).filter(models.UserStory.id == task.user_story_id).first()
        if not user_story:
            raise HTTPException(status_code=404, detail="User Story not found")

        if user_story.approval_status != "approved":
            raise HTTPException(status_code=400, detail="Only approved User Stories can have tasks")

        if user_story.project_id != task.project_id:
            raise HTTPException(status_code=400, detail="User Story must belong to the same project")

        
        # sprint_id = sprint_link.sprint_id if sprint_link else None
        sprint_id = None

    else:
        # Bug tasks skip User Story logic
        sprint_id = None
        user_story = None

    # ✅ Assigned user check
    assigned_to = task.assigned_to or current_user.id
    assigned_user = db.query(models.User).filter(models.User.id == assigned_to).first()
    
    # if not assigned_user or assigned_user.role != models.UserRole.DEVELOPER:
    #     raise HTTPException(status_code=400, detail="Assigned user must be a developer")

    # ✅ Create task
    task_data = task.dict(exclude={"assigned_to", "user_story_id", "sprint_id"})
    if isinstance(task_data.get("status"), Enum):
        task_data["status"] = task_data["status"].value
    if isinstance(task_data.get("type"), Enum):
        task_data["type"] = task_data["type"].value

    db_task = models.Task(
        **task_data,
        created_by=current_user.id,
        assigned_to=assigned_to,
        user_story_id=task.user_story_id if user_story else None,
        sprint_id=sprint_id
    )
    
    db.add(db_task)
    db.commit()
    
    # 🔔 NOTIFICATION: Task assigned
    await notify_task_assigned(db, db_task, assigned_user, current_user)
    
    db.refresh(db_task)

    # Create calendar event for task (non-blocking)
    try:
        if db_task.sprint_id:
            sprint = db.query(models.Sprint).filter(models.Sprint.id == db_task.sprint_id).first()
            start_dt = sprint.start_date if sprint else db_task.created_at
            end_dt = sprint.end_date if sprint else (db_task.created_at + timedelta(days=1))
        else:
            start_dt = db_task.created_at
            end_dt = db_task.created_at + timedelta(days=1)

        payload = schemas.CalendarCreate(
            event_title=f"Task: {db_task.title}",
            event_description=db_task.description or None,
            event_type=schemas.CalendarEventType.TASK,
            start_datetime=start_dt,
            end_datetime=end_dt,
            project_id=db_task.project_id,
            sprint_id=db_task.sprint_id,
            task_id=db_task.id,
            assigned_to=db_task.assigned_to,
        )
        calendar_service.create_event(db=db, current_user=current_user, payload=payload)
    except Exception as e:
        print(f"Warning: failed to create calendar event for task {db_task.id}: {e}")

    # ✅ Log activity
    if hasattr(models, "ActivityLog"):
        activity = models.ActivityLog(
            task_id=db_task.id,
            user_id=current_user.id,
            action="task_created",
            description=f"Created {'bug' if task.type == 'bug_fix' else 'feature'} task '{task.title}'"
        )
        db.add(activity)
        db.commit()

    return db_task
@router.get("/")   # ⬅️ remove response_model=List[schemas.TaskResponse] or change to a custom one
def get_tasks(
    project_id: Optional[str] = Query(None),
    sprint_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    user_story_id: Optional[str] = Query(None),
    skip: int = 0,          # 🔹 NEW
    limit: int = 10,        # 🔹 NEW
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get tasks with filters + role-based access + pagination"""
    
    # query = db.query(models.Task)
     # ✅ also load project using task.project_id
    query = (
        db.query(models.Task)
        .options(joinedload(models.Task.project))   # 👈 important line
    )
    
    # ✅ Filters
    if project_id and project_id not in ["", "null", "undefined"]:
        query = query.filter(models.Task.project_id == int(project_id))
    
    if sprint_id and sprint_id not in ["", "null", "undefined"]:
        query = query.filter(models.Task.sprint_id == int(sprint_id))
    
    if status and status not in ["", "null", "undefined"]:
        query = query.filter(models.Task.status == status)
    
    if assigned_to and assigned_to not in ["", "null", "undefined"]:
        query = query.filter(models.Task.assigned_to == int(assigned_to))
    
    if type and type not in ["", "null", "undefined"]:
        query = query.filter(models.Task.type == type)
    
    if user_story_id and user_story_id not in ["", "null", "undefined"]:
        query = query.filter(models.Task.user_story_id == int(user_story_id))

    # ✅ Role-based filters
    if current_user.role == models.UserRole.ADMIN:
        pass
    elif current_user.role == models.UserRole.DEVELOPER:
        query = query.filter(models.Task.assigned_to == current_user.id)
    elif current_user.role == models.UserRole.TESTER:
        query = query.filter(
            (models.Task.status.in_([
                models.TaskStatus.READY_FOR_TESTING,
                models.TaskStatus.TESTING
            ])) | (models.Task.assigned_to == current_user.id)
        )

    # 🔹 total BEFORE pagination
    total = query.count()

    # 🔹 page data
    tasks = (
        query
        .order_by(models.Task.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    # Add bug counts per project (only for this page)
    for task in tasks:
        open_count = db.query(models.Comment).filter(
            models.Comment.project_id == task.project_id,
            models.Comment.status == "open"
        ).count()

        reopen_count = db.query(models.Comment).filter(
            models.Comment.project_id == task.project_id,
            models.Comment.status == "reopen"
        ).count()

        task.open_bug_comments = open_count
        task.reopen_bug_comments = reopen_count

    return {
        "count": total,
        "tasks": tasks
    }

# @router.get("/", response_model=List[schemas.TaskResponse])
# def get_tasks(
#     project_id: Optional[str] = Query(None),
#     sprint_id: Optional[str] = Query(None),
#     status: Optional[str] = Query(None),
#     assigned_to: Optional[str] = Query(None),
#     type: Optional[str] = Query(None),
#     user_story_id: Optional[str] = Query(None),
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Get tasks with role-based filtering"""
    
#     query = db.query(models.Task)
    
#     # ✅ FIXED: Apply filters with proper null handling
#     if project_id and project_id not in ["", "null", "undefined"]:
#         query = query.filter(models.Task.project_id == int(project_id))
    
#     if sprint_id and sprint_id not in ["", "null", "undefined"]:
#         query = query.filter(models.Task.sprint_id == int(sprint_id))
    
#     if status and status not in ["", "null", "undefined"]:
#         query = query.filter(models.Task.status == status)
    
#     if assigned_to and assigned_to not in ["", "null", "undefined"]:
#         query = query.filter(models.Task.assigned_to == int(assigned_to))
    
#     if type and type not in ["", "null", "undefined"]:
#         query = query.filter(models.Task.type == type)
    
#     if user_story_id and user_story_id not in ["", "null", "undefined"]:
#         query = query.filter(models.Task.user_story_id == int(user_story_id))

#     # Role-based filter (rest stays the same)
#     if current_user.role == models.UserRole.ADMIN:
#         pass  # Admins see all tasks
#     elif current_user.role == models.UserRole.DEVELOPER:
#         query = query.filter(models.Task.assigned_to == current_user.id)
#     elif current_user.role == models.UserRole.TESTER:
#         query = query.filter(
#             (models.Task.status.in_([
#                 models.TaskStatus.READY_FOR_TESTING,
#                 models.TaskStatus.TESTING
#             ])) | (models.Task.assigned_to == current_user.id)
#         )
    
#     tasks = query.all()

#     # Add bug counts per project
#     for task in tasks:
#         open_count = db.query(models.Comment).filter(
#             models.Comment.project_id == task.project_id,
#             models.Comment.status == "open"
#         ).count()

#         reopen_count = db.query(models.Comment).filter(
#             models.Comment.project_id == task.project_id,
#             models.Comment.status == "reopen"
#         ).count()

#         task.open_bug_comments = open_count
#         task.reopen_bug_comments = reopen_count

#     return tasks


# ✅ THIS MUST COME BEFORE /{task_id} ROUTE!
@router.get("/my-tasks", response_model=List[schemas.MyTaskResponse])
def get_my_tasks(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get all tasks assigned to the current logged-in user"""
    
    # tasks = db.query(models.Task).filter(
    #     models.Task.assigned_to == current_user.id
    # ).all()
    tasks = (
        db.query(models.Task)
        .options(joinedload(models.Task.project))  # 👈 include project
        .filter(models.Task.assigned_to == current_user.id)
        .order_by(models.Task.created_at.desc())
        .all()
    )
    print("tasks", tasks)
    return tasks


@router.get("/by-user-story/{user_story_id}", response_model=List[schemas.TaskResponse])
def get_tasks_by_user_story(
    user_story_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get all tasks for a specific User Story"""
    
    # Verify User Story exists
    user_story = db.query(models.UserStory).filter(models.UserStory.id == user_story_id).first()
    if not user_story:
        raise HTTPException(status_code=404, detail="User Story not found")
    
    tasks = db.query(models.Task).filter(
        models.Task.product_backlog_id == user_story_id
    ).all()
    
    return tasks


# ✅ Dynamic routes AFTER specific routes
@router.get("/{task_id}", response_model=schemas.TaskResponse)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get a single task with subtasks and comments counts"""
    
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task.subtasks_count = db.query(models.SubTask).filter(
        models.SubTask.parent_task_id == task_id
    ).count() if hasattr(models, 'SubTask') else 0
    
    task.comments_count = db.query(models.Comment).filter(
        models.Comment.project_id == task.project_id
    ).count()

    task.open_bug_comments = db.query(models.Comment).filter(
        models.Comment.project_id == task.project_id,
        models.Comment.status == "open"
    ).count()

    task.reopen_bug_comments = db.query(models.Comment).filter(
        models.Comment.project_id == task.project_id,
        models.Comment.status == "reopen"
    ).count()

    return task


# @router.put("/{task_id}", response_model=schemas.TaskResponse)
# async def update_task(
#     task_id: int,
#     task_update: schemas.TaskUpdate,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Update a task"""
    
#     task = db.query(models.Task).filter(models.Task.id == task_id).first()
#     if not task:
#         raise HTTPException(status_code=404, detail="Task not found")
    
#     # Sprint Status Validation
#     if task.sprint_id:
#         sprint = db.query(models.Sprint).filter(models.Sprint.id == task.sprint_id).first()
#         if sprint:
#             if sprint.status != "active" and current_user.role != models.UserRole.ADMIN:
#                 raise HTTPException(
#                     status_code=400,
#                     detail=f"Cannot modify tasks in '{sprint.status}' sprint. Sprint must be active or you must be an admin."
#                 )
    
#     old_status = task.status
    
#     # Update task
#     update_data = task_update.dict(exclude_unset=True)
#     for key, value in update_data.items():
#         setattr(task, key, value)
    
#     # Set completion time if task is marked as completed
#     if task_update.status == models.TaskStatus.COMPLETED:
#         task.completed_at = datetime.utcnow()
    
#     task.updated_at = datetime.utcnow()
    
#     # 🔔 NOTIFICATIONS
#     # 🔔 NOTIFICATIONS
#     # Task completed
#     if task_update.status == models.TaskStatus.COMPLETED and old_status != models.TaskStatus.COMPLETED:
#         scrum_master_ids = get_scrum_master(db, task.project_id)  # now a list[int]
#         notify_users = scrum_master_ids or []                      # already a list
#         print("Notifying Scrum Master ID:", notify_users)
#         await notify_task_completed(db, task, current_user, notify_users)

    
#     # Task status updated
#     elif task_update.status and task_update.status != old_status:
#         if task.assigned_to and task.assigned_to != current_user.id:
#             await notify_task_updated(
#                 db, task, current_user, 
#                 f"Status changed from {old_status} to {task_update.status}"
#             )
    
#     # Log activity if status changed
#     if hasattr(models, 'ActivityLog') and task_update.status and task_update.status != old_status:
#         activity = models.ActivityLog(
#             task_id=task_id,
#             user_id=current_user.id,
#             action="status_changed",
#             description=f"Changed status from {old_status} to {task_update.status}"
#         )
#         db.add(activity)
    
#     db.commit()
#     await notify_task_updated(
#             db, task, current_user, 
#             f"Task '{task.title}' was updated by {current_user.name}"
#         )
#     db.refresh(task)
#     return task

@router.put("/{task_id}", response_model=schemas.TaskResponse)
async def update_task(
    task_id: int,
    task_update: schemas.TaskUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Update a task with board-status notifications"""
    
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Sprint check
    if task.sprint_id:
        sprint = db.query(models.Sprint).filter(models.Sprint.id == task.sprint_id).first()
        if sprint and sprint.status != "active" and current_user.role != models.UserRole.ADMIN:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot modify tasks in '{sprint.status}' sprint. Sprint must be active or you must be an admin."
            )
    
    old_status = task.status
    
    # ✅ FIX: Only update status if explicitly provided in task_update
    # Don't automatically change status based on other fields
    update_data = task_update.dict(exclude_unset=True)
    
    # Only set completed_at if status is changing TO completed
    if task_update.status and task_update.status == models.TaskStatus.COMPLETED and old_status != models.TaskStatus.COMPLETED:
        task.completed_at = datetime.utcnow()
    
    # Apply updates
    for key, value in update_data.items():
        setattr(task, key, value)
         
    task.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(task)

    # -------------------------------------------------
    # BOARD-STATUS NOTIFICATIONS (ONLY FOR STATUS CHANGES)
    # -------------------------------------------------

    # Sync calendar event for this task (if present)
    try:
        # find existing calendar event for this task
        cal_event = db.query(models.CalendarAvarta).filter(models.CalendarAvarta.task_id == task.id).first()
        if cal_event:
            update_payload = schemas.CalendarUpdate(
                event_title=f"Task: {task.title}",
                event_description=task.description or None,
                status=schemas.CalendarStatus.COMPLETED if task.status == models.TaskStatus.COMPLETED else schemas.CalendarStatus.SCHEDULED,
            )
            calendar_service.update_event(db, cal_event.calendar_id, update_payload)
        else:
            # create one if it doesn't exist
            try:
                if task.sprint_id:
                    sprint = db.query(models.Sprint).filter(models.Sprint.id == task.sprint_id).first()
                    start_dt = sprint.start_date if sprint else task.created_at
                    end_dt = sprint.end_date if sprint else (task.created_at + timedelta(days=1))
                else:
                    start_dt = task.created_at
                    end_dt = task.created_at + timedelta(days=1)

                payload = schemas.CalendarCreate(
                    event_title=f"Task: {task.title}",
                    event_description=task.description or None,
                    event_type=schemas.CalendarEventType.TASK,
                    start_datetime=start_dt,
                    end_datetime=end_dt,
                    project_id=task.project_id,
                    sprint_id=task.sprint_id,
                    task_id=task.id,
                    assigned_to=task.assigned_to,
                )
                calendar_service.create_event(db=db, current_user=current_user, payload=payload)
            except Exception:
                pass
    except Exception as e:
        print(f"Warning: calendar sync failed for task {task.id}: {e}")

    # Only trigger notifications if status was actually changed
    if not task_update.status:
        return task

    role = current_user.role.value.lower()

    # 1️⃣ Developer → READY_FOR_TESTING → notify testers
    if task_update.status == models.TaskStatus.READY_FOR_TESTING and role == "developer":
        testers = db.query(models.User).filter(
            models.User.role == models.UserRole.TESTER
        ).all()
        tester_ids = [t.id for t in testers]
        await notify_task_ready_for_testing(db, task, current_user, tester_ids)

    # 2️⃣ Tester → TESTING_FAILED → notify dev + scrum master + admin
    if task_update.status == models.TaskStatus.TESTING_FAILED and role == "tester":
        notify_users = []

        # Assigned developer
        if task.assigned_to:
            notify_users.append(task.assigned_to)

        # Scrum masters
        notify_users.extend(get_scrum_master(db, task.project_id))

        # Admins
        admins = db.query(models.User).filter(
            models.User.role == models.UserRole.ADMIN
        ).all()
        notify_users.extend([a.id for a in admins])

        await notify_task_testing_failed(db, task, current_user, list(set(notify_users)))

    # 3️⃣ Tester → COMPLETED (Testing done) → notify dev + SM + admin
    # Only notify if transitioning TO completed (not if already completed)
    if task_update.status == models.TaskStatus.COMPLETED and old_status != models.TaskStatus.COMPLETED:
        notify_users = []

        # Developer
        if task.assigned_to:
            notify_users.append(task.assigned_to)

        # Scrum Masters
        notify_users.extend(get_scrum_master(db, task.project_id))

        # Admins
        admins = db.query(models.User).filter(
            models.User.role == models.UserRole.ADMIN
        ).all()
        notify_users.extend([a.id for a in admins])

        await notify_task_test_completed(db, task, current_user, list(set(notify_users)))
        
        # Also call the original completion notification
        await notify_task_completed(db, task, current_user, notify_users)

    return task

# @router.put("/{task_id}", response_model=schemas.TaskResponse)
# async def update_task(
#     task_id: int,
#     task_update: schemas.TaskUpdate,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Update a task with board-status notifications"""
    
#     task = db.query(models.Task).filter(models.Task.id == task_id).first()
#     if not task:
#         raise HTTPException(status_code=404, detail="Task not found")
    
#     # Sprint check
#     if task.sprint_id:
#         sprint = db.query(models.Sprint).filter(models.Sprint.id == task.sprint_id).first()
#         if sprint and sprint.status != "active" and current_user.role != models.UserRole.ADMIN:
#             raise HTTPException(
#                 status_code=400,
#                 detail=f"Cannot modify tasks in '{sprint.status}' sprint. Sprint must be active or you must be an admin."
#             )
    
#     old_status = task.status
    
#     update_data = task_update.dict(exclude_unset=True)
#     for key, value in update_data.items():
#         setattr(task, key, value)
    
#     if task_update.status == models.TaskStatus.COMPLETED:
#         task.completed_at = datetime.utcnow()
         
#     task.updated_at = datetime.utcnow()
#     db.commit()
#     db.refresh(task)

#     # -------------------------------------------------
#     # NEW BOARD-STATUS NOTIFICATIONS (LIKE BUG SYSTEM)
#     # -------------------------------------------------

#     role = current_user.role.value.lower()

#     # 1️⃣ Developer → READY_FOR_TESTING → notify testers
#     if task_update.status == "ready_for_testing" and role == "developer":
#         testers = db.query(models.User).filter(
#             models.User.role == models.UserRole.TESTER
#         ).all()
#         tester_ids = [t.id for t in testers]
#         await notify_task_ready_for_testing(db, task, current_user, tester_ids)

#     # 2️⃣ Tester → TESTING_FAILED → notify dev + scrum master + admin
#     if task_update.status == "testing_failed" and role == "tester":
#         notify_users = []

#         # Assigned developer
#         if task.assigned_to:
#             notify_users.append(task.assigned_to)

#         # Scrum masters
#         notify_users.extend(get_scrum_master(db, task.project_id))

#         # Admins
#         admins = db.query(models.User).filter(
#             models.User.role == models.UserRole.ADMIN
#         ).all()
#         notify_users.extend([a.id for a in admins])

#         await notify_task_testing_failed(db, task, current_user, list(set(notify_users)))

#     # 3️⃣ Tester → COMPLETED (Testing done) → notify dev + SM + admin
#     if task_update.status == "completed" and role == "tester":
#         notify_users = []

#         # Developer
#         if task.assigned_to:
#             notify_users.append(task.assigned_to)

#         # Scrum Masters
#         notify_users.extend(get_scrum_master(db, task.project_id))

#         # Admins
#         admins = db.query(models.User).filter(
#             models.User.role == models.UserRole.ADMIN
#         ).all()
#         notify_users.extend([a.id for a in admins])

#         await notify_task_test_completed(db, task, current_user, list(set(notify_users)))

#     # ---------------------------------------------------
#     # Original notifications remain
#     # ---------------------------------------------------

#     if task_update.status == models.TaskStatus.COMPLETED and old_status != models.TaskStatus.COMPLETED:
#         scrum_master_ids = get_scrum_master(db, task.project_id)
#         await notify_task_completed(db, task, current_user, scrum_master_ids)

#     return task


@router.delete("/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_and_scrum_master_and_dev_user)
):
    """Delete a task (only by creator or admin)"""
    
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if task.created_by != current_user.id and current_user.role != models.UserRole.ADMIN:
        raise HTTPException(
            status_code=403,
            detail="You don't have permission to delete this task"
        )
    
    db.delete(task)
    db.commit()
    return {"message": "Task deleted successfully"}


@router.post("/{task_id}/comments", response_model=schemas.CommentResponse)
def add_comment(
    task_id: int,
    comment: schemas.CommentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Add a comment to a task"""
    
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    db_comment = models.Comment(
        task_id=task_id,
        user_id=current_user.id,
        content=comment.content,
        status=comment.status
    )
    db.add(db_comment)

    if current_user.role == models.UserRole.TESTER and "bug" in comment.content.lower():
        task.status = models.TaskStatus.TESTING
    
    if hasattr(models, 'ActivityLog'):
        activity = models.ActivityLog(
            task_id=task_id,
            user_id=current_user.id,
            action="commented",
            description=f"Added a comment"
        )
        db.add(activity)

    db.commit()
    db.refresh(db_comment)
    return db_comment


@router.get("/{task_id}/comments", response_model=List[schemas.CommentResponse])
def get_comments(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get all comments for a task"""
    
    comments = db.query(models.Comment).filter(models.Comment.task_id == task_id).all()
    if not comments:
        raise HTTPException(status_code=404, detail="No comments found for this task")
    return comments


@router.delete("/{task_id}/comments/{comment_id}")
def delete_comment(
    task_id: int,
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Delete a comment (only by owner or admin)"""
    
    comment = db.query(models.Comment).filter(
        models.Comment.id == comment_id,
        models.Comment.task_id == task_id
    ).first()
    
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    if comment.user_id != current_user.id and current_user.role != models.UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db.delete(comment)
    db.commit()
    
    return {"message": "Comment deleted"}