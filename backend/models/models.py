from sqlalchemy import Column, Integer, BigInteger, String, DateTime, Numeric, Boolean, ForeignKey, Text, Enum as SQLEnum, Index, UniqueConstraint
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

Base = declarative_base()

# ---------------- Enums ---------------- #
class UserRole(str, enum.Enum):
    ADMIN = "admin"
    SCRUM_MASTER = "scrum_master"
    PRODUCT_OWNER = "product_owner"
    DEVELOPER = "developer"
    TESTER = "tester"
    CLIENT = "client"   # 🆕 Add this line

# class TaskStatus(str, enum.Enum):
#     TODO = "todo"
#     IN_PROGRESS = "in_progress"
#     READY_FOR_TESTING = "ready_for_testing"
#     TESTING = "testing"
#     BUG_REPORTED = "bug_reported"
#     COMPLETED = "completed"
class TaskStatus(str, enum.Enum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    DEPLOYMENT = "deployment"  # 🆕 ADD THIS
    READY_FOR_TESTING = "ready_for_testing"
    TESTING_FAILED = "testing_failed"  # 🆕 ADD THIS
    TESTING = "testing"
    PRODUCTION = "production"  # 🆕 ADD THIS
    BUG_REPORTED = "bug_reported"
    COMPLETED = "completed"
class TaskType(str, enum.Enum):
    DEVELOPMENT = "development"
    TESTING = "testing"
    BUG_FIX = "bug_fix"

class BacklogStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

# ---------------- Calendar Enums ---------------- #
class CalendarEventType(str, enum.Enum):
    PROJECT = "PROJECT"
    EPIC = "EPIC"
    FEATURE = "FEATURE"
    USER_STORY = "USER_STORY"
    SPRINT = "SPRINT"
    TASK = "TASK"
    SUB_TASK = "SUB_TASK"
    BUG = "BUG"
    TESTING_TASK = "TESTING_TASK"
    MEETING = "MEETING"
    RELEASE = "RELEASE"
    LEAVE = "LEAVE"
    DEADLINE = "DEADLINE"
    OTHER = "OTHER"


class CalendarStatus(str, enum.Enum):
    SCHEDULED = "SCHEDULED"       
    UPCOMING = "UPCOMING"          
    IN_PROGRESS = "IN_PROGRESS"  
    ON_HOLD = "ON_HOLD"           
    COMPLETED = "COMPLETED"        
    CANCELLED = "CANCELLED"      
# ---------------- Notification Enums ---------------- #
class NotificationType(str, enum.Enum):
    TASK_ASSIGNED = "task_assigned"
    TASK_UPDATED = "task_updated"
    TASK_COMPLETED = "task_completed"
    BUG_REPORTED = "bug_reported"
    BUG_FIXED = "bug_fixed"
    SPRINT_STARTED = "sprint_started"
    SPRINT_ENDING = "sprint_ending"
    SPRINT_COMPLETED = "sprint_completed"
    FEEDBACK_RECEIVED = "feedback_received"
    COMMENT_ADDED = "comment_added"
    USER_STORY_APPROVED = "user_story_approved"
    USER_STORY_REJECTED = "user_story_rejected"
    DEADLINE_APPROACHING = "deadline_approaching"
    MENTION = "mention"
    PROJECT_CREATED = "project_created"
    # Task testing flow
    TASK_READY_FOR_TESTING = "task_ready_for_testing"
    TASK_TESTING_FAILED = "task_testing_failed"
    TASK_TEST_COMPLETED = "task_test_completed"
    # Bug testing flow
    BUG_READY_FOR_TESTING = "bug_ready_for_testing"
    BUG_TESTING_FAILED = "bug_testing_failed"
    BUG_TEST_COMPLETED = "bug_test_completed"
    # 🆕 Production deployment
    TASK_IN_PRODUCTION = "task_in_production"
    BUG_IN_PRODUCTION = "bug_in_production"
    
# ---------------- User ---------------- #
class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    password = Column(String(255), nullable=False)
    role = Column(SQLEnum(UserRole), default=UserRole.DEVELOPER, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    bio = Column(Text, nullable=True)
    phone = Column(String(20), nullable=True)
    team_name = Column(String(255), nullable=True)  # Add this line
    current_jti = Column(String(255), nullable=True, index=True)
    # 🆕 Account locking fields
    failed_login_attempts = Column(Integer, default=0)
    account_locked_until = Column(DateTime, nullable=True)  
    last_failed_login = Column(DateTime, nullable=True)
    # Relationships
    owned_projects = relationship("Project", back_populates="owner", foreign_keys="Project.owner_id")
    assigned_tasks = relationship("Task", back_populates="assigned_user", foreign_keys="Task.assigned_to")
    created_tasks = relationship("Task", back_populates="creator", foreign_keys="Task.created_by")

    comments = relationship(
        "Comment",
        foreign_keys="Comment.user_id",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    approved_user_stories = relationship(
        "UserStory",
        foreign_keys="UserStory.approved_by",
        back_populates="approver"
    )
    feedbacks = relationship("Feedback", back_populates="client")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")


# ---------------- Project ---------------- #
class Project(Base):
    __tablename__ = "projects"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    client_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime)
    status = Column(String(50), default="active")
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    owner = relationship("User", back_populates="owned_projects", foreign_keys=[owner_id])
    tasks = relationship("Task", back_populates="project", cascade="all, delete-orphan")
    sprints = relationship("Sprint", back_populates="project", cascade="all, delete-orphan")
    # product_backlogs = relationship("UserStory", back_populates="project", cascade="all, delete-orphan")
    user_stories = relationship("UserStory", back_populates="project", cascade="all, delete-orphan")
    features = relationship("Feature", back_populates="project", cascade="all, delete-orphan")
    epics = relationship("Epic", back_populates="project", cascade="all, delete-orphan")
    feedbacks = relationship("Feedback", back_populates="project")
    notifications = relationship("Notification", back_populates="project", cascade="all, delete-orphan")

# ---------------- Sprint ---------------- #
class Sprint(Base):
    __tablename__ = "sprints"
    
    # id = Column(Integer, primary_key=True, index=True)
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(200), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    goal = Column(Text)
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
    status = Column(String(50), default="planning")  # planning, active, completed
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    project = relationship("Project", back_populates="sprints")
    tasks = relationship("Task", back_populates="sprint")
    sprint_backlog_items = relationship("SprintBacklog", back_populates="sprint", cascade="all, delete-orphan")
    feedbacks = relationship("Feedback", back_populates="sprint")
    bugs = relationship("Comment", back_populates="sprint")
    notifications = relationship("Notification", back_populates="sprint", cascade="all, delete-orphan")


class SprintBacklog(Base):
    __tablename__ = "sprint_backlog"

    id = Column(Integer, primary_key=True, index=True)
    sprint_id = Column(Integer, ForeignKey("sprints.id"), nullable=False)
    user_story_id = Column(Integer, ForeignKey("user_stories.id"), nullable=False)

    added_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(String(20), default="todo")
    added_at = Column(DateTime, default=datetime.utcnow)

    sprint = relationship("Sprint", back_populates="sprint_backlog_items")
    user_story = relationship("UserStory", back_populates="sprint_backlog_items")
    added_by_user = relationship("User")

# ---------------- Task ---------------- #
class Task(Base):
    __tablename__ = "tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    sprint_id = Column(Integer, ForeignKey("sprints.id"))
    # backlog_id = Column(Integer, ForeignKey("product_backlog.id"), nullable=True)
    assigned_to = Column(Integer, ForeignKey("users.id"))
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    type = Column(SQLEnum(TaskType), default=TaskType.DEVELOPMENT, nullable=False)
    status = Column(SQLEnum(TaskStatus), default=TaskStatus.TODO, nullable=False)
    priority = Column(String(20), default="medium")
    story_points = Column(Integer)
    estimated_hours = Column(Integer)
    actual_hours = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    completed_at = Column(DateTime)
    user_story_id = Column(Integer, ForeignKey("user_stories.id"), nullable=True)

    user_story = relationship("UserStory", back_populates="tasks")

    # Relationships
    project = relationship("Project", back_populates="tasks")
    sprint = relationship("Sprint", back_populates="tasks")
    # backlog = relationship("ProductBacklog")
    assigned_user = relationship("User", back_populates="assigned_tasks", foreign_keys=[assigned_to])
    creator = relationship("User", back_populates="created_tasks", foreign_keys=[created_by])
    subtasks = relationship("SubTask", back_populates="parent_task", cascade="all, delete-orphan")
    activity_logs = relationship("ActivityLog", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="task", cascade="all, delete-orphan")


class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # 🆕 link to sprint
    sprint_id = Column(Integer, ForeignKey("sprints.id"), nullable=True)  # ✅ new

    bug_title = Column(String(255), nullable=True)
    steps_to_reproduce = Column(Text, nullable=True)
    actual_result = Column(Text, nullable=True)
    expected_result = Column(Text, nullable=True)
    severity = Column(String(50), default="medium")
    priority = Column(String(50), default="medium")
    module_name = Column(String(255), nullable=False)
    status = Column(String(50), default="open")

    reported_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    resolved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    in_progress_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    started_at = Column(DateTime, nullable=True)

    attachment_url = Column(String(500), nullable=True)
    attachment_name = Column(String(255), nullable=True)
    bug_reported_date = Column(DateTime, default=datetime.utcnow)
    bug_closed_date = Column(DateTime, nullable=True)
    dev_comments = Column(Text, nullable=True)
    dev_status = Column(String(50), nullable=True)
    estimated_fix_date = Column(DateTime, nullable=True)
    deployment_date = Column(DateTime, nullable=True)
    retest_date = Column(DateTime, nullable=True)
    retest_result = Column(String(50), nullable=True)
    board_status = Column(String(50), default="todo", nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    project = relationship("Project")
    user = relationship("User", foreign_keys=[user_id])
    reporter = relationship("User", foreign_keys=[reported_by])
    resolver = relationship("User", foreign_keys=[resolved_by])
    notifications = relationship("Notification", back_populates="comments", cascade="all, delete-orphan")

    # 🆕 relationship with Sprint
    sprint = relationship("Sprint", back_populates="bugs")

# SubTask Model
class SubTask(Base):
    __tablename__ = "subtasks"
    
    id = Column(Integer, primary_key=True, index=True)
    parent_task_id = Column(Integer, ForeignKey("tasks.id"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    estimated_hours = Column(Numeric(5, 2), default=0)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    completed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    parent_task = relationship("Task", back_populates="subtasks")
    assigned_user = relationship("User")

# ActivityLog Model
class ActivityLog(Base):
    __tablename__ = "activity_log"
    
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    task = relationship("Task", back_populates="activity_logs")
    user = relationship("User")

class Epic(Base):
    __tablename__ = "epics"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    project = relationship("Project", back_populates="epics")
    user_stories = relationship("UserStory", back_populates="epic", cascade="all, delete-orphan")


class UserStory(Base):
    __tablename__ = "user_stories"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    epic_id = Column(Integer, ForeignKey("epics.id"), nullable=True)
    feature_id = Column(Integer, ForeignKey("features.id"), nullable=True)

    title = Column(String(200), nullable=False)
    description = Column(Text)
    acceptance_criteria = Column(Text)
    story_points = Column(Integer)
    priority = Column(String(20), default="medium")

    approval_status = Column(SQLEnum(BacklogStatus), default=BacklogStatus.PENDING, nullable=False)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    approved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    approval_date = Column(DateTime, nullable=True)
    rejection_reason = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    project = relationship("Project", back_populates="user_stories")
    epic = relationship("Epic", back_populates="user_stories")
    feature = relationship("Feature", back_populates="user_stories")
    notifications = relationship("Notification", back_populates="user_story", cascade="all, delete-orphan")

    creator = relationship("User", foreign_keys=[created_by])
    approver = relationship("User", foreign_keys=[approved_by])

    sprint_backlog_items = relationship(
        "SprintBacklog",
        back_populates="user_story",
        cascade="all, delete-orphan"
    )

    tasks = relationship(
        "Task",
        back_populates="user_story",
        cascade="all, delete-orphan"
    )


class Feature(Base):
    __tablename__ = "features"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    
    project_id = Column(Integer, ForeignKey("projects.id"))
    epic_id = Column(Integer, nullable=True)
    
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)

    # relationships
    project = relationship("Project", back_populates="features")
    user_stories = relationship("UserStory", back_populates="feature")

class Feedback(Base):
    __tablename__ = "feedbacks"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=True)
    sprint_id = Column(Integer, ForeignKey("sprints.id", ondelete="CASCADE"), nullable=True)
    rating = Column(Integer, nullable=False)  # 1–5 stars
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    client = relationship("User", back_populates="feedbacks")
    project = relationship("Project", back_populates="feedbacks")
    sprint = relationship("Sprint", back_populates="feedbacks")


# # ---------------- Notification Model ---------------- #
class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    type = Column(SQLEnum(NotificationType), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    
    # Optional links to related entities
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    sprint_id = Column(Integer, ForeignKey("sprints.id"), nullable=True)
    bug_id = Column(Integer, ForeignKey("comments.id"), nullable=True)
    user_story_id = Column(Integer, ForeignKey("user_stories.id"), nullable=True)
    
    # Notification metadata
    read = Column(Boolean, default=False, index=True)
    read_at = Column(DateTime, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Relationships
    user = relationship("User", back_populates="notifications")
    task = relationship("Task", back_populates="notifications", uselist=False)
    project = relationship("Project", back_populates="notifications", uselist=False)
    sprint = relationship("Sprint", back_populates="notifications", uselist=False)
    comments = relationship("Comment", back_populates="notifications", uselist=False)
    user_story = relationship("UserStory", back_populates="notifications", uselist=False)


class CalendarAvarta(Base):
    """
    Calendar-visible events across sprints, tasks, bugs, meetings, etc.
    Mirrors the ERD-provided calendar_avarta table with optimized indexes for
    weekly/monthly range queries.
    """
    __tablename__ = "calendar_avarta"

    calendar_id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)

    # Event identity
    event_title = Column(String(255), nullable=False)
    event_description = Column(Text, nullable=True)
    event_type = Column(SQLEnum(CalendarEventType), nullable=False)

    # Date tracking
    start_datetime = Column(DateTime, nullable=False)
    end_datetime = Column(DateTime, nullable=False)

    # Ownership & assignment
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Links to related entities (optional per event type)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    sprint_id = Column(Integer, ForeignKey("sprints.id"), nullable=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True)
    sub_task_id = Column(Integer, ForeignKey("subtasks.id"), nullable=True)
    bug_id = Column(Integer, ForeignKey("comments.id"), nullable=True)

    # Status tracking
    status = Column(SQLEnum(CalendarStatus), nullable=False, default=CalendarStatus.SCHEDULED)
    is_all_day = Column(Boolean, default=False)
    color_code = Column(String(20), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    creator = relationship("User", foreign_keys=[created_by])
    assignee = relationship("User", foreign_keys=[assigned_to])
    project = relationship("Project")
    sprint = relationship("Sprint")
    task = relationship("Task")
    sub_task = relationship("SubTask")
    bug = relationship("Comment")

    __table_args__ = (
        Index("idx_calendar_start_end", start_datetime, end_datetime),
        Index("idx_calendar_project", project_id),
        Index("idx_calendar_assigned_to", assigned_to),
        Index("idx_calendar_event_type", event_type),
    )

# models/models.py

class BlockedEmail(Base):
    """
    Track and block failed login attempts for non-existent emails
    Prevents account enumeration attacks
    """
    __tablename__ = "blocked_emails"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(100), index=True, nullable=False)
    ip_address = Column(String(45), nullable=False)  # Track which IP attempted
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    blocked_until = Column(DateTime, nullable=True, index=True)
    is_blocked = Column(Boolean, default=False, index=True)
    
    # For debugging/auditing
    def __repr__(self):
        return f"<BlockedEmail {self.email} blocked={self.is_blocked}>"



class SprintTaskTester(Base):
    __tablename__ = "sprint_task_testers"
    
    id = Column(Integer, primary_key=True)
    sprint_id = Column(Integer, ForeignKey("sprints.id", ondelete="CASCADE"))
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="CASCADE"))
    tester_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    assigned_at = Column(DateTime, default=datetime.utcnow)
    
    sprint = relationship("Sprint")
    task = relationship("Task")
    tester = relationship("User", foreign_keys=[tester_id])
    
    __table_args__ = (
        UniqueConstraint('sprint_id', 'task_id', 'tester_id'),
    )
# ---------------- Leave/Attendance Model ---------------- #
class LeaveStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


class LeaveType(str, enum.Enum):
    SICK_LEAVE = "sick_leave"
    CASUAL_LEAVE = "casual_leave"
    VACATION = "vacation"
    PERSONAL = "personal"
    MATERNITY = "maternity"
    PATERNITY = "paternity"
    OTHER = "other"


class Leave(Base):
    """
    Track employee leave requests and approved absences.
    Integrates with Calendar to show who's on leave.
    """
    __tablename__ = "leaves"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    leave_type = Column(SQLEnum(LeaveType), nullable=False)
    status = Column(SQLEnum(LeaveStatus), default=LeaveStatus.PENDING, nullable=False)
    
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
    
    reason = Column(Text, nullable=True)
    approved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    rejection_reason = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    approver = relationship("User", foreign_keys=[approved_by])
    
    __table_args__ = (
        Index("idx_leave_dates", start_date, end_date),
        Index("idx_leave_user_status", user_id, status),
    )


# ════════════════════════════════════════════════════════════════════
# 💬 COMMENTED OUT: IP-based blocking table
# ════════════════════════════════════════════════════════════════════
"""
class IPAttackLog(Base):
    '''
    Track failed login attempts by IP address
    ⚠️ Use with caution in enterprise environments
    '''
    __tablename__ = "ip_attack_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    ip_address = Column(String(45), index=True, nullable=False)
    attempted_email = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    banned_until = Column(DateTime, nullable=True)
    is_banned = Column(Boolean, default=False, index=True)
"""