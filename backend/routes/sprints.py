# from sqlalchemy import or_
# from fastapi import APIRouter, Depends, HTTPException, status
# from sqlalchemy.orm import Session
# from typing import List
# from datetime import datetime

# import models
# import schemas
# from app.database import get_db
# from core.auth import get_admin_and_scrum_master_user, get_current_user, get_admin_user
# from services.notification_helpers import (
#     notify_sprint_started,
#     notify_sprint_completed,
#     get_project_team_members,
#     notify_bug_ready_for_testing,
#     notify_bug_testing_failed,
#     notify_bug_test_completed,
#     get_scrum_master,
#     notify_bug_in_production
# )
# router = APIRouter(prefix="/sprints", tags=["Sprints"])



# @router.post("/", response_model=schemas.SprintResponse)
# def create_sprint(
#     sprint: schemas.SprintCreate,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)  # 🆕 Changed from get_admin_user
# ):
#     """Create a new sprint - Admin or Scrum Master only"""
    
#     # 🆕 NEW: Permission check for Admin or Scrum Master
#     if current_user.role not in [models.UserRole.ADMIN, models.UserRole.SCRUM_MASTER]:
#         raise HTTPException(
#             status_code=status.HTTP_403_FORBIDDEN,
#             detail="Only Admin or Scrum Master can create sprints"
#         )
    
#     # Verify project exists
#     project = db.query(models.Project).filter(models.Project.id == sprint.project_id).first()
#     if not project:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Project not found"
#         )
    
#     # Create the sprint
#     db_sprint = models.Sprint(**sprint.dict())
#     db.add(db_sprint)
#     db.commit()
#     db.refresh(db_sprint)
    
#     return db_sprint


# from typing import List, Optional
# # Treat these board_status values as "completed" for bugs
# BUG_DONE_STATUSES = ["done", "completed", "fixed", "closed"]

# def attach_sprint_progress(db: Session, sprints: List[models.Sprint]):
#     """
#     Enrich each sprint with:
#       - total_task_items  (tasks + bugs)
#       - completed_task_items (completed tasks + done bugs)
#       and also keep:
#       - total_tasks, completed_tasks
#       - total_bugs, completed_bugs
#     """
#     for sprint in sprints:
#         # ----- TASKS -----
#         task_q = db.query(models.Task).filter(
#             models.Task.sprint_id == sprint.id
#         )
#         total_tasks = task_q.count()
#         completed_tasks = task_q.filter(
#             models.Task.status == models.TaskStatus.COMPLETED
#         ).count()

#         # ----- BUGS (COMMENTS) -----
#         bug_q = db.query(models.Comment).filter(
#             models.Comment.sprint_id == sprint.id
#         )
#         total_bugs = bug_q.count()
#         completed_bugs = bug_q.filter(
#             models.Comment.board_status.in_(BUG_DONE_STATUSES)
#         ).count()

#         # expose granular values if you want to use them in UI
#         sprint.total_tasks_only = total_tasks
#         sprint.completed_tasks_only = completed_tasks
#         sprint.total_bugs = total_bugs
#         sprint.completed_bugs = completed_bugs

#         # 🔑 combined values used by frontend progress bar
#         sprint.total_tasks = total_tasks + total_bugs
#         sprint.completed_tasks = completed_tasks + completed_bugs


# @router.get("/")
# def get_sprints(
#     project_id: Optional[int] = None,
#     status: Optional[str] = None,
#     skip: int = 0,
#     limit: int = 10,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     query = db.query(models.Sprint)
#     print("Current user role:", current_user.role.value)
#     print("Current status:", status)

#     # ✅ CLIENT FILTERING - Get only sprints from client's projects
#     if current_user.role == "client":
#         # Get all projects where this user is the client
#         client_projects = db.query(models.Project.id).filter(
#             models.Project.client_id == current_user.id
#         ).all()
#         client_project_ids = [p[0] for p in client_projects]
        
#         if not client_project_ids:
#             return {"count": 0, "sprints": []}
        
#         # Filter sprints by client's projects
#         query = query.filter(models.Sprint.project_id.in_(client_project_ids))
        
#         # If specific project_id provided, verify it belongs to this client
#         if project_id:
#             if project_id not in client_project_ids:
#                 raise HTTPException(
#                     status_code=status.HTTP_403_FORBIDDEN,
#                     detail="You don't have access to this project"
#                 )
#             query = query.filter(models.Sprint.project_id == project_id)
        
#         if status:
#             query = query.filter(models.Sprint.status == status)
        
#         sprints = query.order_by(models.Sprint.start_date.desc()).all()

#     # Original role-based filtering
#     elif project_id:
#         query = query.filter(models.Sprint.project_id == project_id)
        
#         if status:
#             query = query.filter(models.Sprint.status == status)
            
#         sprints = query.order_by(models.Sprint.start_date.desc()).all()

#     elif current_user.role in ["admin", "product_owner", "scrum_master", "tester"]:
#         if status:
#             query = query.filter(models.Sprint.status == status)
#         sprints = query.order_by(models.Sprint.start_date.desc()).all()

#     elif current_user.role == "developer":
#         task_sprint_ids = (
#             db.query(models.Task.sprint_id)
#             .filter(models.Task.assigned_to == current_user.id)
#             .distinct()
#             .all()
#         )
#         task_sprint_ids = [sid[0] for sid in task_sprint_ids]

#         bug_sprint_ids = (
#             db.query(models.Comment.sprint_id)
#             .filter(
#                 models.Comment.in_progress_by == current_user.id,
#                 models.Comment.status != "fixed",
#             )
#             .distinct()
#             .all()
#         )
#         bug_sprint_ids = [sid[0] for sid in bug_sprint_ids]

#         all_sprint_ids = set(task_sprint_ids + bug_sprint_ids)

#         if not all_sprint_ids:
#             return {"count": 0, "sprints": []}

#         query = query.filter(models.Sprint.id.in_(all_sprint_ids))
        
#         if status:
#             query = query.filter(models.Sprint.status == status)
            
#         sprints = query.order_by(models.Sprint.start_date.desc()).all()

#         # Keep your existing per-dev tasks/bugs if you still want them
#         for sprint in sprints:
#             sprint.tasks = (
#                 db.query(models.Task)
#                 .filter(
#                     models.Task.sprint_id == sprint.id,
#                     models.Task.assigned_to == current_user.id,
#                 )
#                 .all()
#             )
#             sprint.bugs = (
#                 db.query(models.Comment)
#                 .filter(
#                     models.Comment.sprint_id == sprint.id,
#                     models.Comment.in_progress_by == current_user.id,
#                     models.Comment.status != "fixed",
#                 )
#                 .all()
#             )

#     else:
#         sprints = []

#     # ✅ NEW: attach progress counts (tasks + bugs)
#     attach_sprint_progress(db, sprints)

#     total = len(sprints)
#     paged = sprints[skip: skip + limit]

#     print("Retrieved sprints count:", total)
#     return {
#         "count": total,
#         "sprints": paged,
#     }


# @router.get("/{sprint_id}", response_model=schemas.SprintResponse)
# def get_sprint(
#     sprint_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Get a single sprint by ID (role-based access)"""
#     sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
#     if not sprint:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Sprint not found"
#         )

#     # ✅ CLIENT ACCESS CHECK
#     if current_user.role == "client":
#         # Verify the sprint's project belongs to this client
#         project = db.query(models.Project).filter(
#             models.Project.id == sprint.project_id
#         ).first()
        
#         if not project or project.client_id != current_user.id:
#             raise HTTPException(
#                 status_code=status.HTTP_403_FORBIDDEN,
#                 detail="You don't have access to this sprint"
#             )
        
#         # Clients can view all tasks and bugs in their project sprints
#         sprint.tasks = (
#             db.query(models.Task)
#             .filter(models.Task.sprint_id == sprint_id)
#             .all()
#         )
        
#         sprint.bugs = (
#             db.query(models.Comment)
#             .filter(
#                 models.Comment.sprint_id == sprint_id,
#                 models.Comment.bug_title.isnot(None)
#             )
#             .all()
#         )
        
#         return sprint

#     # ROLE-BASED PERMISSION CHECKS (existing logic)
#     if current_user.role in ["admin", "product_owner", "scrum_master"]:
#         # Admins & leads can view any sprint - no filtering needed
#         pass

#     elif current_user.role == "developer":
#         # Check if developer has tasks OR bugs in this sprint
#         user_tasks = (
#             db.query(models.Task)
#             .filter(
#                 models.Task.sprint_id == sprint_id,
#                 models.Task.assigned_to == current_user.id,
#             )
#             .all()
#         )

#         user_bugs = (
#             db.query(models.Comment)
#             .filter(
#                 models.Comment.sprint_id == sprint_id,
#                 models.Comment.in_progress_by == current_user.id,
#             )
#             .all()
#         )

#         # If the developer has neither tasks nor bugs, block access
#         if not user_tasks and not user_bugs:
#             raise HTTPException(
#                 status_code=status.HTTP_403_FORBIDDEN,
#                 detail="You don't have access to this sprint (no assigned tasks or bugs)"
#             )

#         # Attach only relevant data to the sprint object
#         sprint.tasks = user_tasks
#         sprint.bugs = user_bugs

#     elif current_user.role == "tester":
#         # Check if there are any tasks in testing phases
#         has_testing_tasks = (
#             db.query(models.Task)
#             .filter(
#                 models.Task.sprint_id == sprint_id,
#                 models.Task.status.in_([
#                     models.TaskStatus.READY_FOR_TESTING,
#                     models.TaskStatus.TESTING,
#                 ]),
#             )
#             .first()
#         )

#         # Check if there are any bugs in testing phases
#         has_testing_bugs = (
#             db.query(models.Comment)
#             .filter(
#                 models.Comment.sprint_id == sprint_id,
#                 models.Comment.bug_title.isnot(None),
#                 models.Comment.board_status.in_([
#                     "ready_for_testing",
#                     "testing"
#                 ]),
#                 models.Comment.status.notin_(["fixed", "verified"]),
#             )
#             .first()
#         )

#         # Fetch all testing tasks and bugs for display
#         testing_tasks = (
#             db.query(models.Task)
#             .filter(
#                 models.Task.sprint_id == sprint_id,
#                 models.Task.status.in_([
#                     models.TaskStatus.READY_FOR_TESTING,
#                     models.TaskStatus.TESTING,
#                 ]),
#             )
#             .all()
#         )

#         testing_bugs = (
#             db.query(models.Comment)
#             .filter(
#                 models.Comment.sprint_id == sprint_id,
#                 models.Comment.bug_title.isnot(None),
#                 models.Comment.board_status.in_([
#                     "ready_for_testing",
#                     "testing"
#                 ]),
#                 models.Comment.status.notin_(["fixed", "verified"]),
#             )
#             .all()
#         )

#         # Attach testing-related data to sprint object
#         sprint.tasks = testing_tasks
#         sprint.bugs = testing_bugs

#     else:
#         raise HTTPException(
#             status_code=status.HTTP_403_FORBIDDEN,
#             detail="You don't have permission to view sprints"
#         )

#     return sprint


# @router.put("/{sprint_id}", response_model=schemas.SprintResponse)
# def update_sprint(
#     sprint_id: int,
#     sprint_update: schemas.SprintUpdate,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_admin_and_scrum_master_user)
# ):
#     """Update a sprint - Admin only"""
#     sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
#     if not sprint:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Sprint not found"
#         )
    
#     update_data = sprint_update.dict(exclude_unset=True)
#     for key, value in update_data.items():
#         setattr(sprint, key, value)
    
#     db.commit()
#     db.refresh(sprint)
#     return sprint


# @router.delete("/{sprint_id}")
# def delete_sprint(
#     sprint_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_admin_and_scrum_master_user)
# ):
#     """Delete a sprint - Admin only"""
#     sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
#     if not sprint:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Sprint not found"
#         )
    
#     task_count = db.query(models.Task).filter(models.Task.sprint_id == sprint_id).count()
#     if task_count > 0:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail=f"Cannot delete sprint with {task_count} tasks. Move or delete tasks first."
#         )
    
#     db.delete(sprint)
#     db.commit()
#     return {"message": "Sprint deleted successfully"}


# from typing import List
# from fastapi import Query

# @router.get("/{sprint_id}/tasks", response_model=schemas.SprintTasksResponse)
# def get_sprint_tasks(
#     sprint_id: int,
#     skip: int = Query(0, ge=0),
#     limit: int = Query(20, ge=1),
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Get paginated tasks in a sprint (role-based)"""
#     sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    
#     has_bugs = db.query(models.Comment).filter(
#         models.Comment.sprint_id == sprint_id
#     ).first()
    
#     if not sprint and not has_bugs:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Sprint not found"
#         )
    
#     # ✅ CLIENT ACCESS CHECK
#     if current_user.role == "client":
#         if sprint:
#             project = db.query(models.Project).filter(
#                 models.Project.id == sprint.project_id
#             ).first()
            
#             if not project or project.client_id != current_user.id:
#                 raise HTTPException(
#                     status_code=status.HTTP_403_FORBIDDEN,
#                     detail="You don't have access to this sprint"
#                 )
        
#         # Clients can see all tasks in their project sprints
#         tasks = db.query(models.Task).filter(
#             models.Task.sprint_id == sprint_id
#         ).all()
    
#     # Original role-based filtering
#     elif current_user.role in ["admin", "product_owner", "scrum_master", "tester"]:
#         tasks = db.query(models.Task).filter(models.Task.sprint_id == sprint_id).all()
    
#     elif current_user.role == "developer":
#         tasks = db.query(models.Task).filter(
#             models.Task.sprint_id == sprint_id,
#             models.Task.assigned_to == current_user.id
#         ).all()
    
#     else:
#         tasks = []

#     total = len(tasks)
#     page_tasks = tasks[skip: skip + limit]

#     # add bug counts per task
#     for task in page_tasks:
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

#     return {
#         "count": total,
#         "tasks": page_tasks,
#     }


# from fastapi import Query

# @router.get("/{sprint_id}/bugs")
# def get_sprint_bugs(
#     sprint_id: int,
#     skip: int = Query(0, ge=0),
#     limit: int = Query(20, ge=1),
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Get paginated bugs (comment-based) assigned to a sprint"""
#     sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
#     if not sprint:
#         raise HTTPException(status_code=404, detail="Sprint not found")

#     # ✅ CLIENT ACCESS CHECK
#     if current_user.role == "client":
#         project = db.query(models.Project).filter(
#             models.Project.id == sprint.project_id
#         ).first()
        
#         if not project or project.client_id != current_user.id:
#             raise HTTPException(
#                 status_code=status.HTTP_403_FORBIDDEN,
#                 detail="You don't have access to this sprint"
#             )

#     bugs_query = db.query(models.Comment).filter(
#         models.Comment.sprint_id == sprint_id,
#         models.Comment.bug_title.isnot(None),
#         models.Comment.status != "fixed"
#     )

#     # ✅ CLIENT: See all bugs in their project sprints
#     if current_user.role == "client":
#         pass  # No additional filtering needed
#     elif current_user.role == "developer":
#         bugs_query = bugs_query.filter(models.Comment.in_progress_by == current_user.id)

#     bugs = bugs_query.order_by(models.Comment.created_at.desc()).all()

#     result = []
#     for b in bugs:
#         reporter = db.query(models.User).filter(models.User.id == b.reported_by).first()
#         assignee = (
#             db.query(models.User).filter(models.User.id == b.in_progress_by).first()
#             if b.in_progress_by else None
#         )

#         result.append({
#             "id": b.id,
#             "title": b.bug_title,
#             "status": b.board_status or "todo",
#             "bug_workflow_status": b.status,
#             "severity": b.severity,
#             "priority": b.priority,
#             "sprint_id": b.sprint_id,
#             "type": "bug",
#             "reported_by_name": reporter.name if reporter else None,
#             "in_progress_by_name": assignee.name if assignee else None,
#             "bug_reported_date": b.bug_reported_date,
#         })

#     total = len(result)
#     page_bugs = result[skip: skip + limit]

#     return {
#         "count": total,
#         "bugs": page_bugs,
#     }

# @router.patch("/{sprint_id}/bugs/{bug_id}/board-status")
# async def update_bug_board_status(
#     sprint_id: int,
#     bug_id: int,
#     status_update: dict,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Update bug's kanban board status + trigger notifications."""
    
#     bug = db.query(models.Comment).filter(
#         models.Comment.id == bug_id,
#         models.Comment.sprint_id == sprint_id
#     ).first()

#     if not bug:
#         raise HTTPException(status_code=404, detail="Bug not found in this sprint")

#     new_status = status_update.get("status")
#     valid_status = [
#         "todo", "in_progress", "ready_for_testing",
#         "testing", "testing_failed", "deployment", 
#         "completed","production"  # ✅ Removed "production" - stay at completed
#     ]

#     if new_status not in valid_status:
#         raise HTTPException(status_code=400, detail="Invalid board status")

#     old_board_status = bug.board_status
    
#     # ✅ If trying to move to production, keep it as completed
#     if new_status == "production":
#         new_status = "completed"
    
#     bug.board_status = new_status
    
#     # Update status based on board_status
#     bug.status = (
#         "verified" if new_status == "completed"
#         else "open" if new_status == "testing_failed"
#         else "in_progress" if new_status == "in_progress" 
#         else bug.status
#     )

#     bug.updated_at = datetime.utcnow()
#     db.commit()
#     db.refresh(bug)

#     # -----------------------------
#     # NOTIFICATIONS BASED ON STATUS
#     # -----------------------------

#     role = current_user.role.value.lower()

#     # 1️⃣ Developer → READY FOR TESTING → Notify testers
#     if new_status == "ready_for_testing" and role == "developer":
#         testers = db.query(models.User).filter(models.User.role == models.UserRole.TESTER).all()
#         tester_ids = [t.id for t in testers]
#         await notify_bug_ready_for_testing(db, bug, current_user, tester_ids)

#     # 2️⃣ Tester → TESTING FAILED → notify dev + scrum master + admin
#     if new_status == "testing_failed" and role == "tester":
#         notify_users = []

#         # Developer who fixed it
#         if bug.resolved_by:
#             notify_users.append(bug.resolved_by)

#         # All Scrum masters
#         notify_users.extend(get_scrum_master(db, bug.project_id))

#         # All Admins
#         admins = db.query(models.User).filter(models.User.role == models.UserRole.ADMIN).all()
#         notify_users.extend([a.id for a in admins])

#         await notify_bug_testing_failed(db, bug, current_user, list(set(notify_users)))

#     # 3️⃣ Tester → COMPLETED → notify dev + scrum master + admin (only on first completion)
#     if new_status == "completed" and old_board_status == "production":
#         notify_users = []

#         if bug.resolved_by:
#             notify_users.append(bug.resolved_by)

#         notify_users.extend(get_scrum_master(db, bug.project_id))

#         admins = db.query(models.User).filter(models.User.role == models.UserRole.ADMIN).all()
#         notify_users.extend([a.id for a in admins])

#         await notify_bug_test_completed(db, bug, current_user, list(set(notify_users)))

#     return {
#         "message": "Bug board status updated successfully",
#         "bug_id": bug_id,
#         "board_status": bug.board_status,  # Will always be "completed", never "production"
#         "status": bug.status
#     }

# @router.get("/{sprint_id}/stats")
# def get_sprint_stats(
#     sprint_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Get sprint statistics and progress - includes both tasks and bugs"""
#     sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
#     if not sprint:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Sprint not found"
#         )
    
#     # ✅ CLIENT ACCESS CHECK
#     if current_user.role == "client":
#         project = db.query(models.Project).filter(
#             models.Project.id == sprint.project_id
#         ).first()
        
#         if not project or project.client_id != current_user.id:
#             raise HTTPException(
#                 status_code=status.HTTP_403_FORBIDDEN,
#                 detail="You don't have access to this sprint"
#             )
        
#         # Clients see all tasks and bugs in their project sprints
#         tasks = db.query(models.Task).filter(models.Task.sprint_id == sprint_id).all()
#         bugs = db.query(models.Comment).filter(models.Comment.sprint_id == sprint_id).all()
    
#     # Original role-based filtering
#     elif current_user.role == "admin" or current_user.role == "product_owner" or current_user.role == "scrum_master":
#         tasks = db.query(models.Task).filter(models.Task.sprint_id == sprint_id).all()
#         bugs = db.query(models.Comment).filter(models.Comment.sprint_id == sprint_id).all()
        
#     elif current_user.role == "developer":
#         tasks = db.query(models.Task).filter(
#             models.Task.sprint_id == sprint_id,
#             models.Task.assigned_to == current_user.id
#         ).all()
#         # Get bugs assigned to or in progress by this developer
#         bugs = db.query(models.Comment).filter(
#             models.Comment.sprint_id == sprint_id,
#             or_(
#                 models.Comment.assigned_to == current_user.id,
#                 models.Comment.in_progress_by == current_user.id
#             )
#         ).all()
        
#     elif current_user.role == "tester":
#         tasks = db.query(models.Task).filter(
#             models.Task.sprint_id == sprint_id,
#             models.Task.status.in_([
#                 models.TaskStatus.READY_FOR_TESTING,
#                 models.TaskStatus.TESTING
#             ])
#         ).all()
#         # Get bugs in testing states
#         bugs = db.query(models.Comment).filter(
#             models.Comment.sprint_id == sprint_id,
#             models.Comment.board_status.in_([
#                 'ready_for_testing',
#                 'testing',
#                 'in_testing'
#             ])
#         ).all()
#     else:
#         tasks = []
#         bugs = []
    
#     # ========== TASKS STATISTICS ==========
#     total_tasks = len(tasks)
#     total_story_points = sum([t.story_points or 0 for t in tasks])
    
#     # Count tasks by status
#     task_status_counts = {}
#     completed_story_points = 0
#     completed_tasks = 0
#     in_progress_tasks = 0
#     testing_tasks = 0
    
#     for task in tasks:
#         status = task.status.value if hasattr(task.status, 'value') else task.status
#         task_status_counts[status] = task_status_counts.get(status, 0) + 1
        
#         if task.status == models.TaskStatus.COMPLETED:
#             completed_story_points += (task.story_points or 0)
#             completed_tasks += 1
#         elif task.status == models.TaskStatus.IN_PROGRESS:
#             in_progress_tasks += 1
#         elif task.status in [models.TaskStatus.TESTING, models.TaskStatus.READY_FOR_TESTING]:
#             testing_tasks += 1
    
#     # ========== BUGS STATISTICS ==========
#     total_bugs = len(bugs)
#     completed_bugs = 0
#     in_progress_bugs = 0
#     testing_bugs = 0
    
#     bug_status_counts = {}
    
#     for bug in bugs:
#         status = bug.board_status or 'open'
#         bug_status_counts[status] = bug_status_counts.get(status, 0) + 1
        
#         if status == 'completed' or status == 'verified':
#             completed_bugs += 1
#         elif status in ['in_progress', 'fixing']:
#             in_progress_bugs += 1
#         elif status in ['ready_for_testing', 'testing', 'in_testing']:
#             testing_bugs += 1
    
#     # ========== COMBINED STATISTICS ==========
#     # Total items = tasks + bugs
#     total_items = total_tasks + total_bugs
#     completed_items = completed_tasks + completed_bugs
#     in_progress_items = in_progress_tasks + in_progress_bugs
#     testing_items = testing_tasks + testing_bugs
    
#     # Calculate progress based on completed items
#     progress_percentage = (completed_items / total_items * 100) if total_items > 0 else 0
    
#     # Days remaining
#     today = datetime.utcnow()
#     days_remaining = (sprint.end_date - today).days if sprint.end_date > today else 0
#     days_elapsed = (today - sprint.start_date).days if today > sprint.start_date else 0
#     total_days = (sprint.end_date - sprint.start_date).days
    
#     # Task type breakdown
#     task_types = {}
#     for task in tasks:
#         task_type = task.type or 'feature'
#         task_types[task_type] = task_types.get(task_type, 0) + 1
    
#     return {
#         "sprint": sprint,
        
#         # ✅ Combined totals (tasks + bugs)
#         "total_items": total_items,
#         "completed_items": completed_items,
#         "in_progress_items": in_progress_items,
#         "testing_items": testing_items,
        
#         # Tasks only
#         "total_tasks": total_tasks,
#         "completed_tasks": completed_tasks,
#         "in_progress_tasks": in_progress_tasks,
#         "testing_tasks": testing_tasks,
#         "total_story_points": total_story_points,
#         "completed_story_points": completed_story_points,
#         "task_statuses": task_status_counts,
#         "task_types": task_types,
        
#         # Bugs only
#         "total_bugs": total_bugs,
#         "completed_bugs": completed_bugs,
#         "in_progress_bugs": in_progress_bugs,
#         "testing_bugs": testing_bugs,
#         "bug_statuses": bug_status_counts,
        
#         # Progress & time
#         "progress_percentage": round(progress_percentage, 2),
#         "days_remaining": max(0, days_remaining),
#         "days_elapsed": max(0, days_elapsed),
#         "total_days": total_days,
        
#         "tasks_by_assignee": _get_tasks_by_assignee(tasks) if current_user.role in ["admin", "client"] else []
#     }

# def _get_tasks_by_assignee(tasks):
#     """Helper function to group tasks by assignee"""
#     assignee_stats = {}
#     for task in tasks:
#         if task.assigned_to:
#             if task.assigned_to not in assignee_stats:
#                 assignee_stats[task.assigned_to] = {
#                     "user_id": task.assigned_to,
#                     "user_name": task.assigned_user.name if task.assigned_user else "Unknown",
#                     "total_tasks": 0,
#                     "completed_tasks": 0,
#                     "story_points": 0
#                 }
#             assignee_stats[task.assigned_to]["total_tasks"] += 1
#             if task.status == models.TaskStatus.COMPLETED:
#                 assignee_stats[task.assigned_to]["completed_tasks"] += 1
#             assignee_stats[task.assigned_to]["story_points"] += (task.story_points or 0)
    
#     return list(assignee_stats.values())


# @router.post("/{sprint_id}/start")
# async def start_sprint(
#     sprint_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_admin_and_scrum_master_user)
# ):
#     print("Starting sprint with ID:", sprint_id)
#     """Start a sprint - Admin only"""
#     sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
#     print("sprint:", sprint.status)
#     if not sprint:
#         raise HTTPException(status_code=404, detail="Sprint not found")
    
#     if sprint.status != "planning":
#         raise HTTPException(
#             status_code=400, 
#             detail=f"Only planned sprints can be started. Current status: {sprint.status}"
#         )
#     print("Checking for active sprints in project:", sprint.project_id)
#     print("No active sprint found, starting sprint now.")
#     sprint.status = "active"
#     db.commit()
#     # 🔔 NOTIFICATION: Sprint started
#     try:
#         team_members = await get_project_team_members(db, sprint.project_id)
#         if team_members:
#             await notify_sprint_started(db, sprint, current_user, team_members)
#     except Exception as e:
#         print(f"Error sending sprint start notification: {e}")
#     db.refresh(sprint)
#     return {"message": "Sprint started successfully", "sprint": sprint}


# @router.post("/{sprint_id}/complete")
# async def complete_sprint(
#     sprint_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_admin_and_scrum_master_user)
# ):
#     """Complete a sprint - Admin only"""
#     sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
#     if not sprint:
#         raise HTTPException(status_code=404, detail="Sprint not found")
    
#     if sprint.status != "active":
#         raise HTTPException(
#             status_code=400, 
#             detail=f"Only active sprints can be completed. Current status: {sprint.status}"
#         )
    
#     # Get incomplete tasks
#     incomplete_tasks = db.query(models.Task).filter(
#         models.Task.sprint_id == sprint_id,
#         models.Task.status != models.TaskStatus.COMPLETED
#     ).all()
    
#     # Move incomplete tasks back to backlog (remove sprint assignment)
#     for task in incomplete_tasks:
#         task.sprint_id = None
    
#     sprint.status = "completed"
#     db.commit()
#     # 🔔 NOTIFICATION: Sprint completed
#     try:
#         team_members = await get_project_team_members(db, sprint.project_id)
#         if team_members:
#             await notify_sprint_completed(db, sprint, current_user, team_members)
#     except Exception as e:
#         print(f"Error sending sprint complete notification: {e}")
#     db.refresh(sprint)
    
#     return {
#         "message": "Sprint completed successfully",
#         "sprint": sprint,
#         "incomplete_tasks_count": len(incomplete_tasks),
#         "incomplete_tasks": [{"id": t.id, "title": t.title} for t in incomplete_tasks]
#     }


# @router.delete("/{sprint_id}/tasks/{task_id}")
# def remove_task_from_sprint(
#     sprint_id: int,
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Remove task from sprint (unassign sprint_id)"""
    
#     # Permission check
#     if current_user.role not in [models.UserRole.ADMIN, models.UserRole.SCRUM_MASTER]:
#         raise HTTPException(
#             status_code=status.HTTP_403_FORBIDDEN,
#             detail="Only Admin or Scrum Master can remove tasks from sprint"
#         )
    
#     # Get the task
#     task = db.query(models.Task).filter(
#         models.Task.id == task_id,
#         models.Task.sprint_id == sprint_id
#     ).first()
    
#     if not task:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Task not found in this sprint"
#         )
    
#     # Remove sprint assignment
#     task.sprint_id = None
#     db.commit()
    
#     return {
#         "message": "Task removed from sprint successfully",
#         "task_id": task_id,
#         "sprint_id": sprint_id
#     }


# @router.delete("/{sprint_id}/bugs/{bug_id}")
# def remove_bug_from_sprint(
#     sprint_id: int,
#     bug_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Remove bug from sprint (unassign sprint_id)"""
    
#     # Permission check
#     if current_user.role not in [models.UserRole.ADMIN, models.UserRole.SCRUM_MASTER, models.UserRole.TESTER]:
#         raise HTTPException(
#             status_code=status.HTTP_403_FORBIDDEN,
#             detail="Only Admin, Scrum Master, or Tester can remove bugs from sprint"
#         )
    
#     # Get the bug
#     bug = db.query(models.Comment).filter(
#         models.Comment.id == bug_id,
#         models.Comment.sprint_id == sprint_id,
#         models.Comment.bug_title.isnot(None)
#     ).first()
    
#     if not bug:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Bug not found in this sprint"
#         )
    
#     # Remove sprint assignment
#     bug.sprint_id = None
#     bug.board_status = None  # Reset board status
#     db.commit()
    
#     return {
#         "message": "Bug removed from sprint successfully",
#         "bug_id": bug_id,
#         "sprint_id": sprint_id
#     }


from sqlalchemy import or_
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

import models
import schemas
from app.database import get_db
from core.auth import get_admin_and_scrum_master_user, get_current_user, get_admin_user
from services.notification_helpers import (
    notify_sprint_started,
    notify_sprint_completed,
    get_project_team_members,
    notify_bug_ready_for_testing,
    notify_bug_testing_failed,
    notify_bug_test_completed,
    get_scrum_master,
    notify_bug_in_production
)
from utils.sprints_helpers import get_snapshotted_testers_for_task
router = APIRouter(prefix="/sprints", tags=["Sprints"])
from services import calendar_service
from datetime import timedelta



@router.post("/", response_model=schemas.SprintResponse)
def create_sprint(
    sprint: schemas.SprintCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Create a new sprint - Admin or Scrum Master only"""
    
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.SCRUM_MASTER]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin or Scrum Master can create sprints"
        )
    
    project = db.query(models.Project).filter(models.Project.id == sprint.project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    db_sprint = models.Sprint(**sprint.dict())
    db.add(db_sprint)
    db.commit()
    db.refresh(db_sprint)
    # Create corresponding calendar event for the sprint (non-blocking)
    try:
        payload = schemas.CalendarCreate(
            event_title=f"Sprint: {db_sprint.name}",
            event_description=db_sprint.goal or None,
            event_type=schemas.CalendarEventType.SPRINT,
            start_datetime=db_sprint.start_date,
            end_datetime=db_sprint.end_date,
            project_id=db_sprint.project_id,
            sprint_id=db_sprint.id,
        )
        # Use calendar service to create the event
        calendar_service.create_event(db=db, current_user=current_user, payload=payload)
    except Exception as e:
        # Log but don't fail sprint creation
        print(f"Warning: failed to create calendar event for sprint {db_sprint.id}: {e}")

    return db_sprint


from typing import List, Optional
BUG_DONE_STATUSES = ["done", "completed", "fixed", "closed"]

def attach_sprint_progress(db: Session, sprints: List[models.Sprint]):
    """
    Enrich each sprint with:
      - total_task_items  (tasks + bugs)
      - completed_task_items (completed tasks + done bugs)
    """
    for sprint in sprints:
        task_q = db.query(models.Task).filter(
            models.Task.sprint_id == sprint.id
        )
        total_tasks = task_q.count()
        completed_tasks = task_q.filter(
            models.Task.status == models.TaskStatus.COMPLETED
        ).count()

        bug_q = db.query(models.Comment).filter(
            models.Comment.sprint_id == sprint.id
        )
        total_bugs = bug_q.count()
        completed_bugs = bug_q.filter(
            models.Comment.board_status.in_(BUG_DONE_STATUSES)
        ).count()

        sprint.total_tasks_only = total_tasks
        sprint.completed_tasks_only = completed_tasks
        sprint.total_bugs = total_bugs
        sprint.completed_bugs = completed_bugs

        sprint.total_tasks = total_tasks + total_bugs
        sprint.completed_tasks = completed_tasks + completed_bugs


@router.get("/")
def get_sprints(
    project_id: Optional[int] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = db.query(models.Sprint)
    print("Current user role:", current_user.role.value)
    print("Current status:", status)

    if current_user.role == "client":
        client_projects = db.query(models.Project.id).filter(
            models.Project.client_id == current_user.id
        ).all()
        client_project_ids = [p[0] for p in client_projects]
        
        if not client_project_ids:
            return {"count": 0, "sprints": []}
        
        query = query.filter(models.Sprint.project_id.in_(client_project_ids))
        
        if project_id:
            if project_id not in client_project_ids:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You don't have access to this project"
                )
            query = query.filter(models.Sprint.project_id == project_id)
        
        if status:
            query = query.filter(models.Sprint.status == status)
        
        sprints = query.order_by(models.Sprint.start_date.desc()).all()

    elif project_id:
        query = query.filter(models.Sprint.project_id == project_id)
        
        if status:
            query = query.filter(models.Sprint.status == status)
            
        sprints = query.order_by(models.Sprint.start_date.desc()).all()

    elif current_user.role in ["admin", "product_owner", "scrum_master", "tester"]:
        if status:
            query = query.filter(models.Sprint.status == status)
        sprints = query.order_by(models.Sprint.start_date.desc()).all()

    elif current_user.role == "developer":
        task_sprint_ids = (
            db.query(models.Task.sprint_id)
            .filter(models.Task.assigned_to == current_user.id)
            .distinct()
            .all()
        )
        task_sprint_ids = [sid[0] for sid in task_sprint_ids]

        bug_sprint_ids = (
            db.query(models.Comment.sprint_id)
            .filter(
                models.Comment.in_progress_by == current_user.id,
                models.Comment.status != "fixed",
            )
            .distinct()
            .all()
        )
        bug_sprint_ids = [sid[0] for sid in bug_sprint_ids]

        all_sprint_ids = set(task_sprint_ids + bug_sprint_ids)

        if not all_sprint_ids:
            return {"count": 0, "sprints": []}

        query = query.filter(models.Sprint.id.in_(all_sprint_ids))
        
        if status:
            query = query.filter(models.Sprint.status == status)
            
        sprints = query.order_by(models.Sprint.start_date.desc()).all()

        for sprint in sprints:
            sprint.tasks = (
                db.query(models.Task)
                .filter(
                    models.Task.sprint_id == sprint.id,
                    models.Task.assigned_to == current_user.id,
                )
                .all()
            )
            sprint.bugs = (
                db.query(models.Comment)
                .filter(
                    models.Comment.sprint_id == sprint.id,
                    models.Comment.in_progress_by == current_user.id,
                    models.Comment.status != "fixed",
                )
                .all()
            )

    else:
        sprints = []

    attach_sprint_progress(db, sprints)

    total = len(sprints)
    paged = sprints[skip: skip + limit]

    print("Retrieved sprints count:", total)
    return {
        "count": total,
        "sprints": paged,
    }


@router.get("/{sprint_id}", response_model=schemas.SprintResponse)
def get_sprint(
    sprint_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get a single sprint by ID (role-based access)"""
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sprint not found"
        )

    if current_user.role == "client":
        project = db.query(models.Project).filter(
            models.Project.id == sprint.project_id
        ).first()
        
        if not project or project.client_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have access to this sprint"
            )
        
        sprint.tasks = (
            db.query(models.Task)
            .filter(models.Task.sprint_id == sprint_id)
            .all()
        )
        
        sprint.bugs = (
            db.query(models.Comment)
            .filter(
                models.Comment.sprint_id == sprint_id,
                models.Comment.bug_title.isnot(None)
            )
            .all()
        )
        
        return sprint

    if current_user.role in ["admin", "product_owner", "scrum_master"]:
        pass

    elif current_user.role == "developer":
        user_tasks = (
            db.query(models.Task)
            .filter(
                models.Task.sprint_id == sprint_id,
                models.Task.assigned_to == current_user.id,
            )
            .all()
        )

        user_bugs = (
            db.query(models.Comment)
            .filter(
                models.Comment.sprint_id == sprint_id,
                models.Comment.in_progress_by == current_user.id,
            )
            .all()
        )

        if not user_tasks and not user_bugs:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have access to this sprint (no assigned tasks or bugs)"
            )

        sprint.tasks = user_tasks
        sprint.bugs = user_bugs

    elif current_user.role == "tester":
        has_testing_tasks = (
            db.query(models.Task)
            .filter(
                models.Task.sprint_id == sprint_id,
                models.Task.status.in_([
                    models.TaskStatus.READY_FOR_TESTING,
                    models.TaskStatus.TESTING,
                ]),
            )
            .first()
        )

        has_testing_bugs = (
            db.query(models.Comment)
            .filter(
                models.Comment.sprint_id == sprint_id,
                models.Comment.bug_title.isnot(None),
                models.Comment.board_status.in_([
                    "ready_for_testing",
                    "testing"
                ]),
                models.Comment.status.notin_(["fixed", "verified"]),
            )
            .first()
        )

        testing_tasks = (
            db.query(models.Task)
            .filter(
                models.Task.sprint_id == sprint_id,
                models.Task.status.in_([
                    models.TaskStatus.READY_FOR_TESTING,
                    models.TaskStatus.TESTING,
                ]),
            )
            .all()
        )

        testing_bugs = (
            db.query(models.Comment)
            .filter(
                models.Comment.sprint_id == sprint_id,
                models.Comment.bug_title.isnot(None),
                models.Comment.board_status.in_([
                    "ready_for_testing",
                    "testing"
                ]),
                models.Comment.status.notin_(["fixed", "verified"]),
            )
            .all()
        )

        sprint.tasks = testing_tasks
        sprint.bugs = testing_bugs

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view sprints"
        )

    return sprint


@router.put("/{sprint_id}", response_model=schemas.SprintResponse)
def update_sprint(
    sprint_id: int,
    sprint_update: schemas.SprintUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_and_scrum_master_user)
):
    """Update a sprint - Admin only"""
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sprint not found"
        )
    
    update_data = sprint_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(sprint, key, value)
    
    db.commit()
    db.refresh(sprint)
    # Sync calendar event for this sprint (non-blocking)
    try:
        cal_event = db.query(models.CalendarAvarta).filter(models.CalendarAvarta.sprint_id == sprint.id).first()
        if cal_event:
            update_payload = schemas.CalendarUpdate(
                event_title=f"Sprint: {sprint.name}",
                event_description=sprint.goal or None,
                start_datetime=sprint.start_date,
                end_datetime=sprint.end_date,
            )
            calendar_service.update_event(db, cal_event.calendar_id, update_payload)
        else:
            payload = schemas.CalendarCreate(
                event_title=f"Sprint: {sprint.name}",
                event_description=sprint.goal or None,
                event_type=schemas.CalendarEventType.SPRINT,
                start_datetime=sprint.start_date,
                end_datetime=sprint.end_date,
                project_id=sprint.project_id,
                sprint_id=sprint.id,
            )
            calendar_service.create_event(db=db, current_user=current_user, payload=payload)
    except Exception as e:
        print(f"Warning: calendar sync failed for sprint {sprint.id}: {e}")
    return sprint


@router.delete("/{sprint_id}")
def delete_sprint(
    sprint_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_and_scrum_master_user)
):
    """Delete a sprint - Admin only"""
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sprint not found"
        )
    
    task_count = db.query(models.Task).filter(models.Task.sprint_id == sprint_id).count()
    if task_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete sprint with {task_count} tasks. Move or delete tasks first."
        )
    
    db.delete(sprint)
    db.commit()
    return {"message": "Sprint deleted successfully"}


from typing import List
from fastapi import Query

# 🆕 NEW HELPER: Get testers from the same team as assigned user
def get_team_testers(db: Session, assigned_user_id: int) -> List[dict]:
    """
    Get all testers from the same team as the assigned user.
    Returns list of dict with tester info.
    """
    if not assigned_user_id:
        return []
    
    # Get the assigned user's team
    assigned_user = db.query(models.User).filter(models.User.id == assigned_user_id).first()
    if not assigned_user or not assigned_user.team_name:
        return []
    
    # Get all testers from the same team
    testers = db.query(models.User).filter(
        models.User.role == models.UserRole.TESTER,
        models.User.team_name == assigned_user.team_name
    ).all()
    
    return [
        {
            "id": tester.id,
            "name": tester.name,
            "email": tester.email,
            "team_name": tester.team_name
        }
        for tester in testers
    ]


@router.get("/{sprint_id}/tasks", response_model=schemas.SprintTasksResponse)
def get_sprint_tasks(
    sprint_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get paginated tasks in a sprint (role-based) with SNAPSHOTTED team testers"""
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    
    has_bugs = db.query(models.Comment).filter(
        models.Comment.sprint_id == sprint_id
    ).first()
    
    if not sprint and not has_bugs:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sprint not found"
        )
    
    if current_user.role == "client":
        if sprint:
            project = db.query(models.Project).filter(
                models.Project.id == sprint.project_id
            ).first()
            
            if not project or project.client_id != current_user.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You don't have access to this sprint"
                )
        
        tasks = db.query(models.Task).filter(
            models.Task.sprint_id == sprint_id
        ).all()
    
    elif current_user.role in ["admin", "product_owner", "scrum_master", "tester"]:
        tasks = db.query(models.Task).filter(models.Task.sprint_id == sprint_id).all()
    
    elif current_user.role == "developer":
        tasks = db.query(models.Task).filter(
            models.Task.sprint_id == sprint_id,
            models.Task.assigned_to == current_user.id
        ).all()
    
    else:
        tasks = []
    
    total = len(tasks)
    page_tasks = tasks[skip: skip + limit]
    
    # 🆕 Enrich tasks with SNAPSHOTTED team testers and bug counts
    for task in page_tasks:
        # 🆕 GET SNAPSHOTTED TEAM TESTERS (historical, not dynamic query!)
        task.team_testers = get_snapshotted_testers_for_task(db, sprint_id, task.id)
        print("task.team_testers", task.team_testers)
        # Add bug counts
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
        "tasks": page_tasks,
    }


from fastapi import Query

@router.get("/{sprint_id}/bugs")
def get_sprint_bugs(
    sprint_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get paginated bugs (comment-based) assigned to a sprint with team testers"""
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")

    if current_user.role == "client":
        project = db.query(models.Project).filter(
            models.Project.id == sprint.project_id
        ).first()
        
        if not project or project.client_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have access to this sprint"
            )

    bugs_query = db.query(models.Comment).filter(
        models.Comment.sprint_id == sprint_id,
        models.Comment.bug_title.isnot(None),
        models.Comment.status != "fixed"
    )

    if current_user.role == "client":
        pass
    elif current_user.role == "developer":
        bugs_query = bugs_query.filter(models.Comment.in_progress_by == current_user.id)

    bugs = bugs_query.order_by(models.Comment.created_at.desc()).all()

    result = []
    for b in bugs:
        reporter = db.query(models.User).filter(models.User.id == b.reported_by).first()
        assignee = (
            db.query(models.User).filter(models.User.id == b.in_progress_by).first()
            if b.in_progress_by else None
        )
        
        # 🆕 Get team testers for bugs too
        team_testers = []
        if b.in_progress_by:
            team_testers = get_team_testers(db, b.in_progress_by)

        result.append({
            "id": b.id,
            "title": b.bug_title,
            "status": b.board_status or "todo",
            "bug_workflow_status": b.status,
            "severity": b.severity,
            "priority": b.priority,
            "sprint_id": b.sprint_id,
            "type": "bug",
            "reported_by_name": reporter.name if reporter else None,
            "in_progress_by_name": assignee.name if assignee else None,
            "bug_reported_date": b.bug_reported_date,
            "team_testers": team_testers  # 🆕 ADD TEAM TESTERS
        })

    total = len(result)
    page_bugs = result[skip: skip + limit]

    return {
        "count": total,
        "bugs": page_bugs,
    }

@router.patch("/{sprint_id}/bugs/{bug_id}/board-status")
async def update_bug_board_status(
    sprint_id: int,
    bug_id: int,
    status_update: dict,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Update bug's kanban board status + trigger notifications."""
    
    bug = db.query(models.Comment).filter(
        models.Comment.id == bug_id,
        models.Comment.sprint_id == sprint_id
    ).first()

    if not bug:
        raise HTTPException(status_code=404, detail="Bug not found in this sprint")

    new_status = status_update.get("status")
    valid_status = [
        "todo", "in_progress", "ready_for_testing",
        "testing", "testing_failed", "deployment", 
        "completed","production"
    ]

    if new_status not in valid_status:
        raise HTTPException(status_code=400, detail="Invalid board status")

    old_board_status = bug.board_status
    
    if new_status == "production":
        new_status = "completed"
    
    bug.board_status = new_status
    
    bug.status = (
        "verified" if new_status == "completed"
        else "open" if new_status == "testing_failed"
        else "in_progress" if new_status == "in_progress" 
        else bug.status
    )

    bug.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(bug)

    role = current_user.role.value.lower()

    if new_status == "ready_for_testing" and role == "developer":
        testers = db.query(models.User).filter(models.User.role == models.UserRole.TESTER).all()
        tester_ids = [t.id for t in testers]
        await notify_bug_ready_for_testing(db, bug, current_user, tester_ids)

    if new_status == "testing_failed" and role == "tester":
        notify_users = []

        if bug.resolved_by:
            notify_users.append(bug.resolved_by)

        notify_users.extend(get_scrum_master(db, bug.project_id))

        admins = db.query(models.User).filter(models.User.role == models.UserRole.ADMIN).all()
        notify_users.extend([a.id for a in admins])

        await notify_bug_testing_failed(db, bug, current_user, list(set(notify_users)))

    if new_status == "completed" and old_board_status == "production":
        notify_users = []

        if bug.resolved_by:
            notify_users.append(bug.resolved_by)

        notify_users.extend(get_scrum_master(db, bug.project_id))

        admins = db.query(models.User).filter(models.User.role == models.UserRole.ADMIN).all()
        notify_users.extend([a.id for a in admins])

        await notify_bug_test_completed(db, bug, current_user, list(set(notify_users)))

    return {
        "message": "Bug board status updated successfully",
        "bug_id": bug_id,
        "board_status": bug.board_status,
        "status": bug.status
    }

@router.get("/{sprint_id}/stats")
def get_sprint_stats(
    sprint_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get sprint statistics and progress - includes both tasks and bugs"""
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sprint not found"
        )
    
    if current_user.role == "client":
        project = db.query(models.Project).filter(
            models.Project.id == sprint.project_id
        ).first()
        
        if not project or project.client_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have access to this sprint"
            )
        
        tasks = db.query(models.Task).filter(models.Task.sprint_id == sprint_id).all()
        bugs = db.query(models.Comment).filter(models.Comment.sprint_id == sprint_id).all()
    
    elif current_user.role == "admin" or current_user.role == "product_owner" or current_user.role == "scrum_master":
        tasks = db.query(models.Task).filter(models.Task.sprint_id == sprint_id).all()
        bugs = db.query(models.Comment).filter(models.Comment.sprint_id == sprint_id).all()
        
    elif current_user.role == "developer":
        tasks = db.query(models.Task).filter(
            models.Task.sprint_id == sprint_id,
            models.Task.assigned_to == current_user.id
        ).all()
        bugs = db.query(models.Comment).filter(
            models.Comment.sprint_id == sprint_id,
            or_(
                models.Comment.assigned_to == current_user.id,
                models.Comment.in_progress_by == current_user.id
            )
        ).all()
        
    elif current_user.role == "tester":
        tasks = db.query(models.Task).filter(
            models.Task.sprint_id == sprint_id,
            models.Task.status.in_([
                models.TaskStatus.READY_FOR_TESTING,
                models.TaskStatus.TESTING
            ])
        ).all()
        bugs = db.query(models.Comment).filter(
            models.Comment.sprint_id == sprint_id,
            models.Comment.board_status.in_([
                'ready_for_testing',
                'testing',
                'in_testing'
            ])
        ).all()
    else:
        tasks = []
        bugs = []
    
    total_tasks = len(tasks)
    total_story_points = sum([t.story_points or 0 for t in tasks])
    
    task_status_counts = {}
    completed_story_points = 0
    completed_tasks = 0
    in_progress_tasks = 0
    testing_tasks = 0
    
    for task in tasks:
        status = task.status.value if hasattr(task.status, 'value') else task.status
        task_status_counts[status] = task_status_counts.get(status, 0) + 1
        
        if task.status == models.TaskStatus.COMPLETED:
            completed_story_points += (task.story_points or 0)
            completed_tasks += 1
        elif task.status == models.TaskStatus.IN_PROGRESS:
            in_progress_tasks += 1
        elif task.status in [models.TaskStatus.TESTING, models.TaskStatus.READY_FOR_TESTING]:
            testing_tasks += 1
    
    total_bugs = len(bugs)
    completed_bugs = 0
    in_progress_bugs = 0
    testing_bugs = 0
    
    bug_status_counts = {}
    
    for bug in bugs:
        status = bug.board_status or 'open'
        bug_status_counts[status] = bug_status_counts.get(status, 0) + 1
        
        if status == 'completed' or status == 'verified':
            completed_bugs += 1
        elif status in ['in_progress', 'fixing']:
            in_progress_bugs += 1
        elif status in ['ready_for_testing', 'testing', 'in_testing']:
            testing_bugs += 1
    
    total_items = total_tasks + total_bugs
    completed_items = completed_tasks + completed_bugs
    in_progress_items = in_progress_tasks + in_progress_bugs
    testing_items = testing_tasks + testing_bugs
    
    progress_percentage = (completed_items / total_items * 100) if total_items > 0 else 0
    
    today = datetime.utcnow()
    days_remaining = (sprint.end_date - today).days if sprint.end_date > today else 0
    days_elapsed = (today - sprint.start_date).days if today > sprint.start_date else 0
    total_days = (sprint.end_date - sprint.start_date).days
    
    task_types = {}
    for task in tasks:
        task_type = task.type or 'feature'
        task_types[task_type] = task_types.get(task_type, 0) + 1
    
    return {
        "sprint": sprint,
        
        "total_items": total_items,
        "completed_items": completed_items,
        "in_progress_items": in_progress_items,
        "testing_items": testing_items,
        
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "in_progress_tasks": in_progress_tasks,
        "testing_tasks": testing_tasks,
        "total_story_points": total_story_points,
        "completed_story_points": completed_story_points,
        "task_statuses": task_status_counts,
        "task_types": task_types,
        
        "total_bugs": total_bugs,
        "completed_bugs": completed_bugs,
        "in_progress_bugs": in_progress_bugs,
        "testing_bugs": testing_bugs,
        "bug_statuses": bug_status_counts,
        
        "progress_percentage": round(progress_percentage, 2),
        "days_remaining": max(0, days_remaining),
        "days_elapsed": max(0, days_elapsed),
        "total_days": total_days,
        
        "tasks_by_assignee": _get_tasks_by_assignee(tasks) if current_user.role in ["admin", "client"] else []
    }

def _get_tasks_by_assignee(tasks):
    """Helper function to group tasks by assignee"""
    assignee_stats = {}
    for task in tasks:
        if task.assigned_to:
            if task.assigned_to not in assignee_stats:
                assignee_stats[task.assigned_to] = {
                    "user_id": task.assigned_to,
                    "user_name": task.assigned_user.name if task.assigned_user else "Unknown",
                    "total_tasks": 0,
                    "completed_tasks": 0,
                    "story_points": 0
                }
            assignee_stats[task.assigned_to]["total_tasks"] += 1
            if task.status == models.TaskStatus.COMPLETED:
                assignee_stats[task.assigned_to]["completed_tasks"] += 1
            assignee_stats[task.assigned_to]["story_points"] += (task.story_points or 0)
    
    return list(assignee_stats.values())


@router.post("/{sprint_id}/start")
async def start_sprint(
    sprint_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_and_scrum_master_user)
):
    print("Starting sprint with ID:", sprint_id)
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    print("sprint:", sprint.status)
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    if sprint.status != "planning":
        raise HTTPException(
            status_code=400, 
            detail=f"Only planned sprints can be started. Current status: {sprint.status}"
        )
    print("Checking for active sprints in project:", sprint.project_id)
    print("No active sprint found, starting sprint now.")
    sprint.status = "active"
    db.commit()
    
    try:
        team_members = await get_project_team_members(db, sprint.project_id)
        if team_members:
            await notify_sprint_started(db, sprint, current_user, team_members)
    except Exception as e:
        print(f"Error sending sprint start notification: {e}")
    
    db.refresh(sprint)
    return {"message": "Sprint started successfully", "sprint": sprint}


@router.post("/{sprint_id}/complete")
async def complete_sprint(
    sprint_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_and_scrum_master_user)
):
    """Complete a sprint - Admin only"""
    sprint = db.query(models.Sprint).filter(models.Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    if sprint.status != "active":
        raise HTTPException(
            status_code=400, 
            detail=f"Only active sprints can be completed. Current status: {sprint.status}"
        )
    
    incomplete_tasks = db.query(models.Task).filter(
        models.Task.sprint_id == sprint_id,
        models.Task.status != models.TaskStatus.COMPLETED
    ).all()
    
    for task in incomplete_tasks:
        task.sprint_id = None
    
    sprint.status = "completed"
    db.commit()
    
    try:
        team_members = await get_project_team_members(db, sprint.project_id)
        if team_members:
            await notify_sprint_completed(db, sprint, current_user, team_members)
    except Exception as e:
        print(f"Error sending sprint complete notification: {e}")
    
    db.refresh(sprint)
    
    return {
        "message": "Sprint completed successfully",
        "sprint": sprint,
        "incomplete_tasks_count": len(incomplete_tasks),
        "incomplete_tasks": [{"id": t.id, "title": t.title} for t in incomplete_tasks]
    }


@router.delete("/{sprint_id}/tasks/{task_id}")
def remove_task_from_sprint(
    sprint_id: int,
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Remove task from sprint (unassign sprint_id)"""
    
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.SCRUM_MASTER]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin or Scrum Master can remove tasks from sprint"
        )
    
    task = db.query(models.Task).filter(
        models.Task.id == task_id,
        models.Task.sprint_id == sprint_id
    ).first()
    
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found in this sprint"
        )
    
    task.sprint_id = None
    db.commit()
    
    return {
        "message": "Task removed from sprint successfully",
        "task_id": task_id,
        "sprint_id": sprint_id
    }


@router.delete("/{sprint_id}/bugs/{bug_id}")
def remove_bug_from_sprint(
    sprint_id: int,
    bug_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Remove bug from sprint (unassign sprint_id)"""
    
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.SCRUM_MASTER, models.UserRole.TESTER]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin, Scrum Master, or Tester can remove bugs from sprint"
        )
    
    bug = db.query(models.Comment).filter(
        models.Comment.id == bug_id,
        models.Comment.sprint_id == sprint_id,
        models.Comment.bug_title.isnot(None)
    ).first()
    
    if not bug:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bug not found in this sprint"
        )
    
    bug.sprint_id = None
    bug.board_status = None
    db.commit()
    
    return {
        "message": "Bug removed from sprint successfully",
        "bug_id": bug_id,
        "sprint_id": sprint_id
    }