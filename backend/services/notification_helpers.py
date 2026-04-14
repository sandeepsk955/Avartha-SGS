"""
Notification Helper Functions
These functions can be imported and called from any route/service to send notifications
"""

from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from services.notification_service import NotificationService
from models import User, Task, Sprint, Comment, UserStory, Project

from services.email_service import EmailService
from services.email_templates import EmailTemplates
import os
from dotenv import load_dotenv

load_dotenv()

APP_URL = os.getenv("APP_URL")
# ============ TASK NOTIFICATIONS ============

async def notify_task_assigned(
    db: Session,
    task: Task,
    assignee: User,
    assigned_by: User
):
    """
    Send notification when a task is assigned to a user
    Call this after: Task creation or task assignment update
    """
    await NotificationService.create_notification(
        db=db,
        user_id=assignee.id,
        notification_type="task_assigned",
        title="New Task Assigned",
        message=f"{assigned_by.name} assigned you to '{task.title}' but wait for start sprint",
        task_id=task.id,
        project_id=task.project_id,
        sprint_id=task.sprint_id
    )


async def notify_task_updated(
    db: Session,
    task: Task,
    updated_by: User,
    update_description: Optional[str] = None
):
    """
    Send notification when a task is updated
    Call this after: Task status change, priority change, etc.
    """
    if task.assigned_to and task.assigned_to != updated_by.id:
        await NotificationService.create_notification(
            db=db,
            user_id=task.assigned_to,
            notification_type="task_updated",
            title="Task Updated",
            message=update_description,
            task_id=task.id,
            project_id=task.project_id,
            sprint_id=task.sprint_id
        )


async def notify_task_completed(
    db: Session,
    task: Task,
    completed_by: User,
    notify_users: List[int]
):
    for user_id in notify_users:
        print("Notifying User ID:", user_id)
        if user_id != completed_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="task_completed",
                title="Task Completed",
                message=f"{completed_by.name} completed '{task.title}'",
                task_id=task.id,
                project_id=task.project_id,
                sprint_id=task.sprint_id,
            )


# ============ BUG NOTIFICATIONS ============

async def notify_bug_assigned(
    db: Session,
    bug: Comment,
    assignee: User,
    assigned_by: User
):
    """
    Send notification when a bug is assigned to a developer
    Call this after: Bug assignment or reassignment
    """
    await NotificationService.create_notification(
        db=db,
        user_id=assignee.id,
        notification_type="bug_reported",
        title="Bug Assigned to You",
        message=f"{assigned_by.name} assigned you to fix '{bug.bug_title}'",
        bug_id=bug.id,
        project_id=bug.project_id,
        sprint_id=bug.sprint_id
    )


async def notify_bug_reported(
    db: Session,
    bug: Comment,
    reporter: User,
    notify_users: List[int]  # Scrum Master, relevant developers
):
    """
    Send notification when a new bug is reported
    Call this after: Bug creation
    """
    for user_id in notify_users:
        if user_id != reporter.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="bug_reported",
                title="New Bug Reported",
                message=f"{reporter.name} reported: '{bug.bug_title}' (Severity: {bug.severity})",
                bug_id=bug.id,
                project_id=bug.project_id,
                sprint_id=bug.sprint_id
            )


async def notify_bug_fixed(
    db: Session,
    bug: Comment,
    fixed_by: User,
    notify_users: List[int]  # Reporter, Scrum Master, Testers
):
    """
    Send notification when a bug is fixed
    Call this after: Bug status changed to 'fixed' or 'resolved'
    """
    for user_id in notify_users:
        if user_id != fixed_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="bug_fixed",
                title="Bug Fixed",
                message=f"{fixed_by.name} fixed '{bug.bug_title}'",
                bug_id=bug.id,
                project_id=bug.project_id,
                sprint_id=bug.sprint_id
            )


# ============ USER STORY NOTIFICATIONS ============


async def notify_user_story_created(
    db: Session,
    user_story: UserStory,
    created_by: User,
    product_owner_id: list
):
    """
    Send notification AND email to each Product Owner when a new user story is created.
    """
    # Get project details for email
    project = db.query(Project).filter(Project.id == user_story.project_id).first()
    
    for owner_id in product_owner_id:
        # Skip notifying the creator themselves
        if owner_id == created_by.id:
            continue
        
        # Get PO user details
        po_user = db.query(User).filter(User.id == owner_id).first()
        if not po_user:
            continue
        
        # Send in-app notification
        await NotificationService.create_notification(
            db=db,
            user_id=owner_id,
            notification_type="user_story_approved",
            title="New User Story Needs Approval",
            message=f"{created_by.name} created user story: '{user_story.title}'",
            user_story_id=user_story.id,
            project_id=user_story.project_id
        )
        
        # Send email notification
        try:
            # Prepare email data
            email_data = {
                'po_name': po_user.name,
                'story_title': user_story.title,
                'project_name': project.title if project else "Unknown Project",
                'creator_name': created_by.name,
                'priority': user_story.priority,
                'story_points': user_story.story_points or "Not set",
                'description': user_story.description or "No description provided",
                'story_url': f"{APP_URL}/product-backlog/{user_story.id}"  # Update with your actual URL
            }
            print("email_data", email_data)
            subject, plain_text, html_body = EmailTemplates.user_story_created(email_data)
            print("subject, plain_text, html_body", subject, plain_text, html_body)
            # Send email (non-blocking)
            if po_user.email:
                EmailService.send_email(
                    subject=subject,    
                    body=plain_text,
                    to_email=po_user.email,
                    html_body=html_body
                )
        except Exception as e:
            print(f"Error sending email to {po_user.email}: {e}")
            # Continue even if email fails - in-app notification already sent

async def notify_user_story_approved(
    db: Session,
    user_story: UserStory,
    approved_by: User,
    notify_users: List[int]
):
    """
    Send notification AND email when a user story is approved.
    """
    project = db.query(Project).filter(Project.id == user_story.project_id).first()
    
    for user_id in notify_users:
        if user_id == approved_by.id:
            continue
        
        recipient = db.query(User).filter(User.id == user_id).first()
        if not recipient:
            continue
        
        # Send in-app notification
        await NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type="user_story_approved",
            title="User Story Approved",
            message=f"{approved_by.name} approved '{user_story.title}'",
            user_story_id=user_story.id,
            project_id=user_story.project_id
        )
        
        # Send email
        try:
            email_data = {
                'recipient_name': recipient.name,
                'story_title': user_story.title,
                'project_name': project.title if project else "Unknown Project",
                'approver_name': approved_by.name,
                'story_url': f"{APP_URL}/product-backlog/{user_story.id}"
            }
            
            subject, plain_text, html_body = EmailTemplates.user_story_approved(email_data)
            
            if recipient.email:
                EmailService.send_email(
                    subject=subject,
                    body=plain_text,
                    to_email=recipient.email,
                    html_body=html_body
                )
        except Exception as e:
            print(f"Error sending approval email to {recipient.email}: {e}")


async def notify_user_story_rejected(
    db: Session,
    user_story: UserStory,
    rejected_by: User,
    notify_users: List[int],
    rejection_reason: str
):
    """
    Send notification AND email when a user story is rejected.
    """
    project = db.query(Project).filter(Project.id == user_story.project_id).first()
    
    for user_id in notify_users:
        if user_id == rejected_by.id:
            continue
        
        recipient = db.query(User).filter(User.id == user_id).first()
        if not recipient:
            continue
        
        # Send in-app notification
        await NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type="user_story_rejected",
            title="User Story Rejected",
            message=f"{rejected_by.name} rejected '{user_story.title}': {rejection_reason}",
            user_story_id=user_story.id,
            project_id=user_story.project_id
        )
        
        # Send email
        try:
            email_data = {
                'recipient_name': recipient.name,
                'story_title': user_story.title,
                'project_name': project.title if project else "Unknown Project",
                'rejector_name': rejected_by.name,
                'rejection_reason': rejection_reason,
                'story_url': f"{APP_URL}/product-backlog/{user_story.id}"
            }
            
            subject, plain_text, html_body = EmailTemplates.user_story_rejected(email_data)
            
            if recipient.email:
                EmailService.send_email(
                    subject=subject,
                    body=plain_text,
                    to_email=recipient.email,
                    html_body=html_body
                )
        except Exception as e:
            print(f"Error sending rejection email to {recipient.email}: {e}")


# ============ SPRINT NOTIFICATIONS ============

async def notify_sprint_started(
    db: Session,
    sprint: Sprint,
    started_by: User,
    team_members: List[int]
):
    """
    Send notification to all team members when a sprint starts
    Call this after: Sprint status changed to 'active'
    """
    for user_id in team_members:
        if user_id != started_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="sprint_started",
                title="Sprint Started",
                message=f"{started_by.name} started '{sprint.name}'",
                sprint_id=sprint.id,
                project_id=sprint.project_id
            )


async def notify_sprint_ending(
    db: Session,
    sprint: Sprint,
    team_members: List[int],
    days_left: int
):
    """
    Send notification when a sprint is ending soon
    Call this from: Scheduled task/cron job
    """
    for user_id in team_members:
        await NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type="sprint_ending",
            title="Sprint Ending Soon",
            message=f"'{sprint.name}' ends in {days_left} day{'s' if days_left != 1 else ''}",
            sprint_id=sprint.id,
            project_id=sprint.project_id
        )


async def notify_sprint_completed(
    db: Session,
    sprint: Sprint,
    completed_by: User,
    team_members: List[int]
):
    """
    Send notification when a sprint is completed
    Call this after: Sprint status changed to 'completed'
    """
    for user_id in team_members:
        if user_id != completed_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="sprint_completed",
                title="Sprint Completed",
                message=f"{completed_by.name} completed '{sprint.name}'",
                sprint_id=sprint.id,
                project_id=sprint.project_id
            )


# ============ FEEDBACK NOTIFICATIONS ============

async def notify_feedback_received(
    db: Session,
    project_id: int,
    sprint_id: Optional[int],
    feedback_message: str,
    client_name: str,
    notify_users: List[int]  # Scrum Master, Product Owner, team leads
):
    """
    Send notification when client provides feedback
    Call this after: Feedback creation
    """
    for user_id in notify_users:
        await NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type="feedback_received",
            title="Client Feedback Received",
            message=f"{client_name}: {feedback_message[:100]}...",
            project_id=project_id,
            sprint_id=sprint_id
        )


# ============ COMMENT/MENTION NOTIFICATIONS ============

async def notify_comment_added(
    db: Session,
    task_id: Optional[int],
    bug_id: Optional[int],
    commenter: User,
    comment_text: str,
    notify_users: List[int]
):
    """
    Send notification when someone adds a comment
    Call this after: Comment creation
    """
    for user_id in notify_users:
        if user_id != commenter.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="comment_added",
                title="New Comment",
                message=f"{commenter.name} commented: {comment_text[:100]}...",
                task_id=task_id,
                bug_id=bug_id
            )


async def notify_mentioned(
    db: Session,
    mentioned_user_id: int,
    mentioned_by: User,
    context: str,  # "task", "bug", "comment"
    entity_id: int,
    entity_title: str
):
    """
    Send notification when a user is mentioned
    Call this after: Parsing comment/description for @mentions
    """
    await NotificationService.create_notification(
        db=db,
        user_id=mentioned_user_id,
        notification_type="mention",
        title="You Were Mentioned",
        message=f"{mentioned_by.name} mentioned you in {context}: {entity_title}",
        task_id=entity_id if context == "task" else None,
        bug_id=entity_id if context == "bug" else None
    )

async def notify_project_created(
    db: Session,
    project,
    created_by,
    team_members: List[int]
):
    """
    Send notification when a new project is created
    Call this after: Project creation
    """
    for user_id in team_members:
        if user_id != created_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="project_created",
                title="New Project Created",
                message=f"{created_by.name} created project '{project.title}'",
                project_id=project.id
            )

# ============ DEADLINE NOTIFICATIONS ============

async def notify_deadline_approaching(
    db: Session,
    task: Optional[Task],
    sprint: Optional[Sprint],
    days_until_deadline: int,
    notify_users: List[int]
):
    """
    Send notification when a deadline is approaching
    Call this from: Scheduled task/cron job
    """
    if task:
        title = "Task Deadline Approaching"
        message = f"'{task.title}' is due in {days_until_deadline} day{'s' if days_until_deadline != 1 else ''}"
        task_id = task.id
        sprint_id = task.sprint_id
        project_id = task.project_id
    elif sprint:
        title = "Sprint Deadline Approaching"
        message = f"'{sprint.name}' ends in {days_until_deadline} day{'s' if days_until_deadline != 1 else ''}"
        task_id = None
        sprint_id = sprint.id
        project_id = sprint.project_id
    else:
        return
    
    for user_id in notify_users:
        await NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type="deadline_approaching",
            title=title,
            message=message,
            task_id=task_id,
            sprint_id=sprint_id,
            project_id=project_id
        )

# ============================================
# NEW — BUG BOARD STATUS NOTIFICATION HELPERS
# ============================================

async def notify_bug_ready_for_testing(db, bug, moved_by: User, testers: List[int]):
    """Notify testers when developer moves bug to ready_for_testing."""
    for user_id in testers:
        if user_id != moved_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="bug_ready_for_testing",
                title="Bug Ready for Testing",
                message=f"{moved_by.name} marked bug '{bug.bug_title}' as Ready for Testing",
                bug_id=bug.id,
                project_id=bug.project_id,
                sprint_id=bug.sprint_id
            )


async def notify_bug_testing_failed(db, bug, moved_by: User, notify_users: List[int]):
    """Notify developer + scrummaster + admin when tester marks bug as testing_failed."""
    for user_id in notify_users:
        if user_id != moved_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="bug_testing_failed",
                title="Bug Testing Failed",
                message=f"{moved_by.name} marked bug '{bug.bug_title}' as Testing Failed",
                bug_id=bug.id,
                project_id=bug.project_id,
                sprint_id=bug.sprint_id
            )


async def notify_bug_test_completed(db, bug, moved_by: User, notify_users: List[int]):
    """Notify dev + scrummaster + admin when tester marks bug as completed."""
    for user_id in notify_users:
        if user_id != moved_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="bug_test_completed",
                title="Bug Testing Completed",
                message=f"{moved_by.name} marked bug '{bug.bug_title}' as Completed",
                bug_id=bug.id,
                project_id=bug.project_id,
                sprint_id=bug.sprint_id
            )

# ============================================
# NEW — TASK BOARD STATUS NOTIFICATION HELPERS
# ============================================

async def notify_task_ready_for_testing(db, task, moved_by: User, testers: List[int]):
    """Notify testers when developer moves a task to ready_for_testing."""
    for user_id in testers:
        if user_id != moved_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="task_ready_for_testing",
                title="Task Ready for Testing",
                message=f"{moved_by.name} marked task '{task.title}' as Ready for Testing",
                task_id=task.id,
                sprint_id=task.sprint_id,
                project_id=task.project_id
            )


async def notify_task_testing_failed(db, task, moved_by: User, notify_users: List[int]):
    """Notify developer + scrum master + admin when tester marks task as testing_failed."""
    for user_id in notify_users:
        if user_id != moved_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="task_testing_failed",
                title="Task Testing Failed",
                message=f"{moved_by.name} marked task '{task.title}' as Testing Failed",
                task_id=task.id,
                sprint_id=task.sprint_id,
                project_id=task.project_id
            )


async def notify_task_test_completed(db, task, moved_by: User, notify_users: List[int]):
    """Notify dev + scrum master + admin when tester marks task as completed."""
    for user_id in notify_users:
        if user_id != moved_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="task_test_completed",
                title="Task Testing Completed",
                message=f"{moved_by.name} marked task '{task.title}' as Completed",
                task_id=task.id,
                sprint_id=task.sprint_id,
                project_id=task.project_id
            )


async def notify_task_in_production(db, task, moved_by: User, notify_users: List[int]):
    """Notify stakeholders when task is deployed to production."""
    for user_id in notify_users:
        if user_id != moved_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="task_in_production",
                title="Task Deployed to Production",
                message=f"{moved_by.name} deployed task '{task.title}' to Production",
                task_id=task.id,
                sprint_id=task.sprint_id,
                project_id=task.project_id
            )


async def notify_bug_in_production(db, bug, moved_by: User, notify_users: List[int]):
    """Notify stakeholders when bug fix is deployed to production."""
    for user_id in notify_users:
        if user_id != moved_by.id:
            await NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type="bug_in_production",
                title="Bug Fix Deployed to Production",
                message=f"{moved_by.name} deployed bug fix '{bug.bug_title}' to Production",
                bug_id=bug.id,
                project_id=bug.project_id,
                sprint_id=bug.sprint_id
            )

# ============ UTILITY FUNCTIONS ============

async def get_project_team_members(db: Session, project_id: int) -> List[int]:
    """
    Get all team members (developers, testers) for a project
    Useful for bulk notifications
    """
    from models import User, UserRole
    users = db.query(User).filter(
        User.role.in_([UserRole.DEVELOPER, UserRole.TESTER, UserRole.SCRUM_MASTER])
    ).all()
    return [user.id for user in users]


def get_product_owner(db: Session, project_id: int) -> List[int]:
    from models import User, UserRole  # or: import app.models as models

    """Return ALL Product Owners (by id) for now (you can filter by project later)"""
    pos = db.query(User).filter(User.role == UserRole.PRODUCT_OWNER).all()
    return [po.id for po in pos]




def get_scrum_master(db: Session, project_id: int) -> List[int]:
    """
    Get ALL Scrum Masters for a project (currently ignoring project_id filter)
    Returns: list of user IDs
    """
    from models import User, UserRole  # or: import app.models as models

    scrums = db.query(User).filter(User.role == UserRole.SCRUM_MASTER).all()
    return [sm.id for sm in scrums]

