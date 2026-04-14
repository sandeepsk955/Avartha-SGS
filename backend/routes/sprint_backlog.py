# routes_sprint_backlog.py
"""
Sprint Backlog Management
- Scrum Master selects APPROVED User Stories from Product Backlog (UserStory)
- Adds them to Sprint (Sprint Backlog Table)
- Developers then create Tasks FROM these Sprint Backlog items
"""

from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from core.auth import get_current_user
import models
from models import UserRole, BacklogStatus, TaskStatus
from services.notification_helpers import (
    notify_bug_assigned
)
from utils.sprints_helpers import snapshot_team_testers_for_task
router = APIRouter(prefix="/sprint-backlog", tags=["Sprint Backlog"])


# ✅ Helper — only SM + Admin access
def can_manage_sprint_backlog(current_user: models.User = Depends(get_current_user)):
    if current_user.role not in [
        UserRole.SCRUM_MASTER,
        UserRole.ADMIN
    ]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Scrum Master or Admin can manage Sprint Backlog"
        )
    return current_user


# -------------------------------------------------------------------
# ✅ 1) ADD User Story to Sprint Backlog
@router.post("/sprint/{sprint_id}/add-story/{story_id}")
def add_story_to_sprint(
    sprint_id: int,
    story_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_sprint_backlog)
):
    # (Existing validations...)
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(404, "Sprint not found")

    user_story = db.query(models.UserStory).filter(models.UserStory.id == story_id).first()
    if not user_story:
        raise HTTPException(404, "User Story not found")

    # Check already exists
    exists = db.query(models.SprintBacklog).filter(
        models.SprintBacklog.sprint_id == sprint_id,
        models.SprintBacklog.user_story_id == story_id
    ).first()
    if exists:
        raise HTTPException(400, "User Story already in this Sprint")

    # ✅ Add to Sprint Backlog
    record = models.SprintBacklog(
        sprint_id=sprint_id,
        user_story_id=story_id,
        added_by=current_user.id,
        status="todo"
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    # ✅ 🔥 NEW: Update all tasks linked to this story
    tasks = db.query(models.Task).filter(models.Task.user_story_id == story_id).all()
    for task in tasks:
        task.sprint_id = sprint_id
    db.commit()

    return {
        "message": f"User Story added to Sprint Backlog and {len(tasks)} related tasks linked to Sprint",
        "item": record
    }



@router.delete("/sprint/{sprint_id}/remove-story/{story_id}")
def remove_story_from_sprint(
    sprint_id: int,
    story_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_sprint_backlog)
):
    """
    Remove a user story from a sprint backlog.
    Tasks under that story will remain untouched.
    """

    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(404, "Sprint not found")

    if sprint.status == "completed":
        raise HTTPException(400, "Cannot modify completed Sprint")

    sprint_item = db.query(models.SprintBacklog).filter(
        models.SprintBacklog.sprint_id == sprint_id,
        models.SprintBacklog.user_story_id == story_id
    ).first()

    if not sprint_item:
        raise HTTPException(404, "Story not in Sprint Backlog")

    # ✅ Just remove from sprint backlog (no task deletion or restriction)
    db.delete(sprint_item)
    db.commit()

    return {"message": f"✅ User Story {story_id} removed from Sprint {sprint_id}"}


# -------------------------------------------------------------------
# ✅ 3) GET Sprint Backlog
# -------------------------------------------------------------------
# @router.get("/sprint/{sprint_id}")
# def get_sprint_backlog(
#     sprint_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):

#     sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
#     if not sprint:
#         raise HTTPException(404, "Sprint not found")

#     backlog_items = db.query(models.SprintBacklog).filter(
#         models.SprintBacklog.sprint_id == sprint_id
#     ).all()

#     result = []

#     for item in backlog_items:
#         story = db.query(models.UserStory).filter(
#             models.UserStory.id == item.user_story_id
#         ).first()

#         if story:
#             total_tasks = db.query(models.Task).filter(
#                 models.Task.user_story_id == story.id,
#                 models.Task.sprint_id == sprint_id
#             ).count()

#             completed_tasks = db.query(models.Task).filter(
#                 models.Task.user_story_id == story.id,
#                 models.Task.sprint_id == sprint_id,
#                 models.Task.status == TaskStatus.COMPLETED
#             ).count()

#             progress = (completed_tasks / total_tasks * 100) if total_tasks else 0

#             result.append({
#                 "story_id": story.id,
#                 "title": story.title,
#                 "description": story.description,
#                 "effort_points": story.story_points,
#                 "priority": story.priority,
#                 "status": item.status,
#                 "total_tasks": total_tasks,
#                 "completed_tasks": completed_tasks,
#                 "progress": progress
#             })

#     return {
#         "sprint": {
#             "id": sprint.id,
#             "name": sprint.name,
#             "status": sprint.status,
#         },
#         "items": result
#     }
@router.get("/sprint/{sprint_id}")
def get_sprint_backlog(
    sprint_id: int,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(404, "Sprint not found")

    query = db.query(models.SprintBacklog).filter(
        models.SprintBacklog.sprint_id == sprint_id
    )

    total = query.count()
    backlog_items = query.offset(skip).limit(limit).all()

    result = []
    for item in backlog_items:
        story = db.query(models.UserStory).filter(
            models.UserStory.id == item.user_story_id
        ).first()

        if story:
            total_tasks = db.query(models.Task).filter(
                models.Task.user_story_id == story.id,
                models.Task.sprint_id == sprint_id
            ).count()

            completed_tasks = db.query(models.Task).filter(
                models.Task.user_story_id == story.id,
                models.Task.sprint_id == sprint_id,
                models.Task.status == TaskStatus.COMPLETED
            ).count()

            progress = (completed_tasks / total_tasks * 100) if total_tasks else 0

            result.append({
                "story_id": story.id,
                "title": story.title,
                "description": story.description,
                "effort_points": story.story_points,
                "priority": story.priority,
                "status": item.status,
                "total_tasks": total_tasks,
                "completed_tasks": completed_tasks,
                "progress": progress
            })

    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "items": result
    }



@router.get("/available-stories")
def get_available_user_stories(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # 1️⃣ All approved user stories
    query = db.query(models.UserStory).filter(
        models.UserStory.approval_status == "APPROVED"
    )
    
    # 2️⃣ Filter: NOT in any sprint
    # query = query.filter(
    #     ~db.query(models.SprintBacklog)
    #     .filter(models.SprintBacklog.user_story_id == models.UserStory.id)
    #     .exists()
    # )
    print("Querying available user stories not in any sprint", query)
    total = query.count()
    print("Total available stories:", total)
    stories = (
        query.order_by(models.UserStory.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    print(f"Fetched {len(stories)} stories for skip={skip} limit={limit}")
    result = []
    for story in stories:
        result.append({
            "id": story.id,
            "title": story.title,
            "description": story.description,
            "effort_points": story.story_points,
            "priority": story.priority,
            "in_any_sprint": False,  # always false because filtered
            "created_at": story.created_at
        })

    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "stories": result
    }

# -------------------------------------------------------------------
# ✅ 5) Update Sprint Backlog Status
# -------------------------------------------------------------------
@router.put("/item/{sprint_backlog_id}/status")
def update_sprint_status(
    sprint_backlog_id: int,
    status: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):

    item = db.query(models.SprintBacklog).filter(
        models.SprintBacklog.id == sprint_backlog_id
    ).first()

    if not item:
        raise HTTPException(404, "Sprint Backlog item not found")

    if status not in ["todo", "in_progress", "done"]:
        raise HTTPException(400, "Invalid status")

    item.status = status
    db.commit()
    db.refresh(item)

    return {"message": "Status updated", "item": item}



# -------------------------------------------------------------------
# ✅ 6) GET Available Bug Fixes (not assigned to any sprint)
# -------------------------------------------------------------------
@router.get("/available-bug-fixes")
def get_available_bug_fixes(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Return all bug_fix tasks in this project that are NOT yet linked to any sprint."""
    bug_tasks = db.query(models.Task).filter(
        models.Task.project_id == project_id,
        models.Task.type == "bug_fix",
        models.Task.sprint_id.is_(None)
    ).all()

    return {
        "project_id": project_id,
        "count": len(bug_tasks),
        "bug_fixes": [
            {
                "id": t.id,
                "title": t.title,
                "status": t.status,
                "priority": t.priority,
                "assigned_to": t.assigned_to,
                "created_at": t.created_at,
            } for t in bug_tasks
        ],
    }


# -------------------------------------------------------------------
# ✅ 7) GET Sprint Bug Fix Backlog (bug fixes already in this sprint)
# -------------------------------------------------------------------
# @router.get("/sprint/{sprint_id}/bug-fixes")
# def get_sprint_bug_fixes(
#     sprint_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Return all bug_fix tasks currently in this sprint."""
#     bug_tasks = db.query(models.Task).filter(
#         models.Task.sprint_id == sprint_id,
#         models.Task.type == "bug_fix"
#     ).all()

#     return {
#         "sprint_id": sprint_id,
#         "count": len(bug_tasks),
#         "bug_fixes": [
#             {
#                 "id": t.id,
#                 "title": t.title,
#                 "status": t.status,
#                 "priority": t.priority,
#                 "assigned_to": t.assigned_to,
#                 "created_at": t.created_at,
#             } for t in bug_tasks
#         ],
#     }
@router.get("/sprint/{sprint_id}/bug-fixes")
def get_sprint_bug_fixes(
    sprint_id: int,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = (
        db.query(models.Comment, models.User)
        .outerjoin(models.User, models.User.id == models.Comment.in_progress_by)
        .filter(models.Comment.sprint_id == sprint_id)
    )

    total = query.count()

    bug_tasks = query.offset(skip).limit(limit).all()

    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "bug_fixes": [
            {
                "id": comment.id,
                "bug_title": comment.bug_title,
                "status": comment.status,
                "priority": comment.priority,
                "assigned_to": user.name if user else None,
                "created_at": comment.created_at,
            }
            for comment, user in bug_tasks
        ],
    }

@router.post("/sprint/{sprint_id}/add-bug/{bug_id}")
async def add_bug_to_sprint(
    sprint_id: int,
    bug_id: int,
    payload: dict = Body(...),  # 👈 get assigned_to from frontend body

    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_sprint_backlog)
):
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    assigned_to = payload.get("assigned_to")
    bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=404, detail="Bug not found")

    if bug.sprint_id == sprint_id:
        raise HTTPException(status_code=400, detail="Bug already in this sprint")

    bug.sprint_id = sprint_id
    bug.in_progress_by = assigned_to  # Set in_progress_by when adding to sprint
    db.commit()
    # 🔔 NOTIFICATION: Bug assigned to sprint
    try:
        if assigned_to:
            from services.notification_helpers import notify_bug_assigned
            developer = db.query(models.User).filter(models.User.id == assigned_to).first()
            if developer:
                await notify_bug_assigned(db, bug, developer, current_user)
    except Exception as e:
        print(f"Error sending bug assignment notification: {e}")
    db.refresh(bug)

    return {"message": f"Bug '{bug.bug_title}' added to Sprint {sprint.name}", "bug": bug.id}


@router.delete("/sprint/{sprint_id}/remove-bug/{bug_id}")
def remove_bug_from_sprint(
    sprint_id: int,
    bug_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_sprint_backlog)
):
    bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=404, detail="Bug not found")

    if bug.sprint_id != sprint_id:
        raise HTTPException(status_code=400, detail="Bug not linked to this sprint")

    bug.sprint_id = None
    bug.in_progress_by = None
    bug.status = "open"  # Reset status when removing from sprint
    bug.board_status = "todo"
    db.commit()
    return {"message": f"Bug '{bug.bug_title}' removed from Sprint {sprint_id}"}



@router.get("/sprint/{sprint_id}/bugs")
def get_bugs_in_sprint(sprint_id: int, db: Session = Depends(get_db)):
    bugs = db.query(models.Comment).filter(models.Comment.sprint_id == sprint_id).all()
    return [
        {
            "id": b.id,
            "bug_title": b.bug_title,
            "status": b.status,
            "severity": b.severity,
            "priority": b.priority,
        }
        for b in bugs
    ]





# Add this new endpoint to get tasks for a specific user story that aren't in any sprint
@router.get("/story/{story_id}/available-tasks")
def get_available_tasks_for_story(
    story_id: int,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get tasks from a user story that are NOT yet assigned to any sprint."""
    
    # Verify story exists
    story = db.query(models.UserStory).filter(models.UserStory.id == story_id).first()
    if not story:
        raise HTTPException(status_code=404, detail="User Story not found")
    
    # Get tasks not in any sprint
    query = db.query(models.Task).filter(
        models.Task.user_story_id == story_id,
        models.Task.sprint_id.is_(None)
    )
    
    total = query.count()
    tasks = query.offset(skip).limit(limit).all()
    
    return {
        "story_id": story_id,
        "story_title": story.title,
        "total": total,
        "skip": skip,
        "limit": limit,
        "tasks": [
            {
                "id": t.id,
                "title": t.title,
                "description": t.description,
                "status": t.status,
                "priority": t.priority,
                "assigned_to": t.assigned_to,
                "type": t.type,
                "created_at": t.created_at,
            } for t in tasks
        ],
    }


@router.post("/sprint/{sprint_id}/add-task/{task_id}")
def add_task_to_sprint(
    sprint_id: int,
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_sprint_backlog)
):
    """Add a task directly to sprint."""
    
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if task.sprint_id == sprint_id:
        raise HTTPException(status_code=400, detail="Task already in this sprint")
    
    # Add task to sprint
    task.sprint_id = sprint_id
    # After: task.sprint_id = sprint_id
    # Add this:
    if task.assigned_to:
        snapshot_team_testers_for_task(db, sprint_id, task_id, task.assigned_to)
    db.commit()
    db.refresh(task)
    
    return {
        "message": f"Task '{task.title}' added to Sprint {sprint.name}",
        "task": {
            "id": task.id,
            "title": task.title,
            "sprint_id": task.sprint_id
        }
    }


@router.delete("/sprint/{sprint_id}/remove-task/{task_id}")
def remove_task_from_sprint(
    sprint_id: int,
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_sprint_backlog)
):
    """Remove a task from sprint."""
    
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if task.sprint_id != sprint_id:
        raise HTTPException(status_code=400, detail="Task not linked to this sprint")
    
    task.sprint_id = None
    db.commit()
    
    return {"message": f"Task '{task.title}' removed from Sprint {sprint_id}"}


@router.get("/sprint/{sprint_id}/tasks")
def get_tasks_in_sprint(
    sprint_id: int,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get all tasks in a sprint (not from user stories)."""
    
    query = db.query(models.Task).filter(
        models.Task.sprint_id == sprint_id,
    )
    
    total = query.count()
    tasks = query.offset(skip).limit(limit).all()
    
    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "tasks": [
            {
                "id": t.id,
                "title": t.title,
                "description": t.description,
                "status": t.status,
                "priority": t.priority,
                "assigned_to": t.assigned_to,
                "user_story_id": t.user_story_id,
                "created_at": t.created_at,
            } for t in tasks
        ],
    }
