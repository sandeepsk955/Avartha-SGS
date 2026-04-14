from pydantic import BaseModel, EmailStr, Field, ConfigDict, validator
from typing import Optional, List
from datetime import datetime
from enum import Enum
from typing import Literal

# 🆕 UPDATED: Added Scrum Master and Product Owner roles
class UserRole(str, Enum):
    ADMIN = "admin"
    SCRUM_MASTER = "scrum_master"  # 🆕 NEW
    PRODUCT_OWNER = "product_owner"  # 🆕 NEW
    DEVELOPER = "developer"
    TESTER = "tester"
    CLIENT = "client"                 # 🆕

# class TaskStatus(str, Enum):
#     TODO = "todo"
#     IN_PROGRESS = "in_progress"
#     READY_FOR_TESTING = "ready_for_testing"
#     TESTING = "testing"
#     BUG_REPORTED = "bug_reported"
#     COMPLETED = "completed"
class TaskStatus(str, Enum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    DEPLOYMENT = "deployment"  # 🆕 ADD THIS
    READY_FOR_TESTING = "ready_for_testing"
    TESTING_FAILED = "testing_failed"  # 🆕 ADD THIS
    TESTING = "testing"
    PRODUCTION = "production"  # 🆕 ADD THIS
    BUG_REPORTED = "bug_reported"
    COMPLETED = "completed"
class TaskType(str, Enum):
    DEVELOPMENT = "development"
    TESTING = "testing"
    BUG_FIX = "bug_fix"

# 🆕 NEW: Product Backlog Status
class BacklogStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

class BugStatusUpdate(BaseModel):
    status: Literal["open", "fixed", "verified", "reopen"]

class EpicStatus(str, Enum):
    PLANNED = "planned"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"



# # ---------------- USERS ----------------
# class UserBase(BaseModel):
#     email: EmailStr
#     name: str
#     role: UserRole = UserRole.DEVELOPER
# # schemas.py - Update UserCreate class

# class UserCreate(UserBase):
#     password: str = Field(..., min_length=8, max_length=100)
    
#     @validator('email')
#     def lowercase_email(cls, v):
#         return v.lower()
# class UserUpdate(BaseModel):
#     name: Optional[str]
#     email: Optional[str]
#     password: Optional[str]
#     role: Optional[str]

# class UserCreate(UserBase):
#     password: str

# class UserLogin(BaseModel):
#     email: EmailStr
#     password: str

# class UserResponse(UserBase):
#     id: int
#     created_at: datetime
#     bio: Optional[str] = None
#     phone: Optional[str] = None

#     model_config = ConfigDict(from_attributes=True)

# class UserWithToken(UserResponse):
#     access_token: str
#     token_type: str = "bearer"


# class UserDeleteResponse(BaseModel):
#     detail: str
# schemas.py - Simplified with team_name as string

# ---------------- USERS ----------------
class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: UserRole = UserRole.DEVELOPER
    team_name: Optional[str] = None  # ✅ Simple string field for team name

class UserCreate(UserBase):
    # password: str = Field(..., min_length=8, max_length=100)
    password: Optional[str] = None
    
    @validator('email')
    def lowercase_email(cls, v):
        return v.lower()

class UserUpdate(BaseModel):
    name: Optional[str]
    email: Optional[str]
    password: Optional[str] = None
    role: Optional[str]
    team_name: Optional[str] = None  # ✅ Can update team name

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime
    bio: Optional[str] = None
    phone: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class UserWithToken(UserResponse):
    access_token: str
    token_type: str = "bearer"

class UserDeleteResponse(BaseModel):
    detail: str
# ---------------- PROJECTS ----------------
class ProjectBase(BaseModel):
    title: str
    description: Optional[str] = None
    start_date: datetime
    end_date: Optional[datetime] = None

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[str] = None

class ProjectResponse(ProjectBase):
    id: int
    owner_id: int
    status: str
    created_at: datetime
    owner: Optional[UserResponse] = None

    model_config = ConfigDict(from_attributes=True)


# 🆕 NEW: PRODUCT BACKLOG SCHEMAS
class ProductBacklogBase(BaseModel):
    title: str
    description: Optional[str] = None
    priority: str = "medium"
    story_points: Optional[int] = None

    epic_id: Optional[int] = None
    feature_id: Optional[int] = None
    acceptance_criteria: Optional[str] = None

class ProductBacklogCreate(ProductBacklogBase):
    project_id: int
    
class ProductBacklogUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    story_points: Optional[int] = None

    epic_id: Optional[int] = None
    feature_id: Optional[int] = None
    acceptance_criteria: Optional[str] = None


class ProductBacklogResponse(ProductBacklogBase):
    id: int
    project_id: int
    created_by: int
    approval_status: BacklogStatus
    approved_by: Optional[int] = None
    approval_date: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    # Include creator and approver info
    creator: Optional[UserResponse] = None
    approver: Optional[UserResponse] = None
    
    model_config = ConfigDict(from_attributes=True)

class BacklogRejection(BaseModel):
    reason: str


# ---------------- TASKS ----------------
class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    project_id: int
    sprint_id: Optional[int] = None
    # backlog_id: Optional[int] = None  # 🆕 NEW: Link to approved backlog item
    type: TaskType = TaskType.DEVELOPMENT
    priority: str = "medium"
    story_points: Optional[int] = None
    estimated_hours: Optional[int] = None

    user_story_id: Optional[int] = Field(default=None, alias="user_story_id")  # 🆕 allow linking

    model_config = ConfigDict(use_enum_values=True, populate_by_name=True)  # 🆕 populate alias

class TaskCreate(TaskBase):
    assigned_to: Optional[int] = None
    status: TaskStatus = TaskStatus.TODO

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    assigned_to: Optional[int] = None
    sprint_id: Optional[int] = None
    status: Optional[TaskStatus] = None
    type: Optional[TaskType] = None
    priority: Optional[str] = None
    story_points: Optional[int] = None
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None

    user_story_id: Optional[int] = Field(default=None, alias="product_backlog_id")  # 🆕
    model_config = ConfigDict(use_enum_values=True, populate_by_name=True)
class TaskTesterSnapshot(BaseModel):
    id: int
    name: str
    email: Optional[EmailStr] = None

    model_config = ConfigDict(from_attributes=True)

class TaskResponse(TaskBase):
    id: int
    assigned_to: Optional[int] = None
    created_by: Optional[int] = None
    status: TaskStatus
    actual_hours: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None

    assigned_user: Optional[UserResponse] = None
    creator: Optional[UserResponse] = None
    sprint: Optional['SprintResponse'] = None

    comments_count: Optional[int] = None      # FIXED
    subtasks_count: Optional[int] = None      # FIXED
    # open_bug_comments: Optional[int] = None   # FIXED
    # reopen_bug_comments: Optional[int] = None # FIXED
    open_bug_comments: int = 0
    reopen_bug_comments: int = 0
     # 👇 NEW FIELD
    team_testers: List[TaskTesterSnapshot] = []
    user_story: Optional['UserStoryResponse'] = None


    model_config = ConfigDict(from_attributes=True)

# schemas.py

class ProjectMini(BaseModel):
    id: int
    name: str

    model_config = ConfigDict(from_attributes=True)


class MyTaskResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    project_id: int
    status: TaskStatus
    type: TaskType
    priority: str
    assigned_to: int
    created_by: int
    created_at: datetime
    updated_at: datetime
    # 👇 add this
    project: Optional[ProjectMini] = None
    model_config = ConfigDict(from_attributes=True)
# ---------------- COMMENTS ----------------
class CommentCreate(BaseModel):
    content: str
    status: str = "open"

class CommentOut(BaseModel):
    id: int
    content: str
    status: str
    user_id: int | None
    created_at: datetime

    class Config:
        orm_mode = True

class CommentResponse(BaseModel):
    id: int
    task_id: int
    user_id: int
    content: str
    created_at: datetime
    user: Optional[UserResponse] = None

    model_config = ConfigDict(from_attributes=True)


# ---------------- REPORTS ----------------
class TaskReport(BaseModel):
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    testing_tasks: int
    average_completion_time: Optional[float]
    tasks_by_status: dict
    tasks_by_type: dict

class ProjectReport(BaseModel):
    project: ProjectResponse
    task_report: TaskReport
    team_members: List[UserResponse]


# ---------------- SPRINTS ----------------

class SprintTasksResponse(BaseModel):
    count: int
    tasks: List[TaskResponse]

    class Config:
        orm_mode = True
class SprintBase(BaseModel):
    name: str
    project_id: int
    goal: Optional[str] = None
    start_date: datetime
    end_date: datetime

class SprintCreate(SprintBase):
    pass

class SprintUpdate(BaseModel):
    name: Optional[str] = None
    goal: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[str] = None

class SprintResponse(SprintBase):
    id: int
    goal: Optional[str] = None
    status: str
    created_at: datetime
    project: Optional[ProjectResponse] = None
    
    model_config = ConfigDict(from_attributes=True)


# ---------------- SUBTASKS ----------------
class SubTaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    estimated_hours: Optional[float] = None
    assigned_to: Optional[int] = None

class SubTaskCreate(SubTaskBase):
    parent_task_id: int

class SubTaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    estimated_hours: Optional[float] = None
    assigned_to: Optional[int] = None
    completed: Optional[bool] = None

class SubTaskResponse(SubTaskBase):
    id: int
    parent_task_id: int
    completed: bool
    created_at: datetime
    updated_at: datetime | None = None
    assigned_to_name: str | None = None
    parent_assigned_to: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)


# ---------------- ACTIVITY LOGS ----------------
class ActivityLogCreate(BaseModel):
    task_id: Optional[int] = None
    action: str
    description: str

class ActivityLogResponse(BaseModel):
    id: int
    task_id: Optional[int]
    user_id: int
    user_name: str
    action: str
    description: str
    created_at: datetime
    
    class Config:
        from_attributes = True


# ---------------- BUGS ----------------
class BugCreate(BaseModel):
    task_id: int
    project_id: int
    bug_title: str
    steps_to_reproduce: str
    actual_result: str
    expected_result: str
    severity: str = "medium"
    priority: str = "medium"
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None

class BugUpdate(BaseModel):
    status: Optional[str] = None
    dev_comments: Optional[str] = None
    dev_status: Optional[str] = None
    estimated_fix_date: Optional[datetime] = None
    deployment_date: Optional[datetime] = None
    resolved_by: Optional[int] = None

class BugRetestUpdate(BaseModel):
    status: str
    retest_result: str
    retest_date: Optional[datetime] = None

class BugResponse(BaseModel):
    id: int
    task_id: int
    project_id: int
    task_name: Optional[str] = None
    project_name: Optional[str] = None
    
    bug_title: str
    steps_to_reproduce: Optional[str]
    actual_result: Optional[str]
    expected_result: Optional[str]
    severity: str
    priority: str
    
    status: str
    reported_by: Optional[int]
    reported_by_name: Optional[str]
    resolved_by: Optional[int]
    resolved_by_name: Optional[str]
    
    attachment_url: Optional[str]
    attachment_name: Optional[str]
    
    bug_reported_date: datetime
    bug_closed_date: Optional[datetime]
    
    dev_comments: Optional[str]
    dev_status: Optional[str]
    estimated_fix_date: Optional[datetime]
    deployment_date: Optional[datetime]
    retest_date: Optional[datetime]
    retest_result: Optional[str]
    
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


## ============ EPIC SCHEMAS (NEW) ============
class EpicBase(BaseModel):
    name: str  # Changed from 'title' to 'name' to match model
    description: Optional[str] = None
    priority: str = "medium"
    color: str = "#3B82F6"

class EpicCreate(EpicBase):
    project_id: int

class EpicUpdate(BaseModel):
    name: Optional[str] = None  # Changed from 'title'
    description: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[EpicStatus] = None
    color: Optional[str] = None

# class EpicResponse(EpicBase):
#     id: int
#     project_id: int
#     status: Optional[EpicStatus] = None
#     created_by: Optional[EpicStatus] = None
#     created_at: Optional[EpicStatus] = None
#     updated_at: Optional[EpicStatus] = None
#     creator: Optional[UserResponse] = None
#     user_stories_count: Optional[EpicStatus] = None
#     model_config = ConfigDict(from_attributes=True)
class EpicResponse(EpicBase):
    id: int
    project_id: int
    status: Optional[EpicStatus] = None
    
    created_by: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    creator: Optional[UserResponse] = None
    user_stories_count: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)


class UserStoryBase(BaseModel):
    project_id: int
    epic_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    acceptance_criteria: Optional[str] = None
    effort_points: Optional[int] = None
    priority: str = "medium"

class UserStoryCreate(UserStoryBase): pass

class UserStoryUpdate(BaseModel):
    epic_id: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    acceptance_criteria: Optional[str] = None
    effort_points: Optional[int] = None
    priority: Optional[str] = None
    approval_status: Optional[str] = None
    rejection_reason: Optional[str] = None

class UserStoryResponse(UserStoryBase):
    id: int
    approval_status: str
    created_by: int
    approved_by: Optional[int] = None
    approval_date: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ============ FEATURE SCHEMAS (NEW) ============
class FeatureBase(BaseModel):
    title: str
    description: Optional[str] = None

class FeatureCreate(FeatureBase):
    project_id: int
    epic_id: Optional[int] = None

class FeatureUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    epic_id: Optional[int] = None

class FeatureResponse(FeatureBase):
    id: int
    project_id: int
    epic_id: Optional[int] = None
    created_by: int
    created_at: datetime
    creator: Optional[UserResponse] = None
    user_stories_count: int = 0
    model_config = ConfigDict(from_attributes=True)



class FeedbackBase(BaseModel):
    rating: int
    message: str
    project_id: Optional[int] = None
    sprint_id: Optional[int] = None

class FeedbackCreate(FeedbackBase):
    pass

class FeedbackResponse(BaseModel):
    id: int
    message: str
    rating: int
    created_at: datetime

    # 🧠 Replace IDs with readable names
    client_name: Optional[str]
    project_title: Optional[str]
    sprint_name: Optional[str]

    class Config:
        orm_mode = True
# ---------------- NOTIFICATION SCHEMAS ---------------- #
class NotificationBase(BaseModel):
    title: str
    message: str
    type: str
    task_id: Optional[int] = None
    project_id: Optional[int] = None
    sprint_id: Optional[int] = None
    bug_id: Optional[int] = None
    user_story_id: Optional[int] = None

class NotificationCreate(NotificationBase):
    user_id: int

class NotificationUpdate(BaseModel):
    read: bool

class NotificationResponse(NotificationBase):
    id: int
    user_id: int
    read: bool
    read_at: Optional[datetime] = None
    created_at: datetime
    
    # Helper fields for frontend
    color: Optional[str] = None
    icon: Optional[str] = None
    timestamp: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class NotificationStats(BaseModel):
    total: int
    unread: int
    today: int

# ---------------- CALENDAR SCHEMAS ---------------- #
class CalendarEventType(str, Enum):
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


class CalendarStatus(str, Enum):
    SCHEDULED = "SCHEDULED"
    UPCOMING = "UPCOMING"
    IN_PROGRESS = "IN_PROGRESS"
    ON_HOLD = "ON_HOLD"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class CalendarBase(BaseModel):
    event_title: str
    event_description: Optional[str] = None
    event_type: CalendarEventType
    start_datetime: datetime
    end_datetime: datetime
    assigned_to: Optional[int] = None
    project_id: Optional[int] = None
    sprint_id: Optional[int] = None
    task_id: Optional[int] = None
    sub_task_id: Optional[int] = None
    bug_id: Optional[int] = None
    status: CalendarStatus = CalendarStatus.SCHEDULED
    is_all_day: bool = False
    color_code: Optional[str] = None

    @validator("end_datetime")
    def validate_date_range(cls, v, values):
        start = values.get("start_datetime")
        if start and v < start:
            raise ValueError("end_datetime must be after start_datetime")
        return v


class CalendarCreate(CalendarBase):
    pass


class CalendarUpdate(BaseModel):
    event_title: Optional[str] = None
    event_description: Optional[str] = None
    event_type: Optional[CalendarEventType] = None
    start_datetime: Optional[datetime] = None
    end_datetime: Optional[datetime] = None
    assigned_to: Optional[int] = None
    project_id: Optional[int] = None
    sprint_id: Optional[int] = None
    task_id: Optional[int] = None
    sub_task_id: Optional[int] = None
    bug_id: Optional[int] = None
    status: Optional[CalendarStatus] = None
    is_all_day: Optional[bool] = None
    color_code: Optional[str] = None

    @validator("end_datetime")
    def validate_date_range(cls, v, values):
        start = values.get("start_datetime")
        if start and v and v < start:
            raise ValueError("end_datetime must be after start_datetime")
        return v


class CalendarResponse(CalendarBase):
    calendar_id: int
    created_by: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        orm_mode = True


# ---------------- LEAVE SCHEMAS ---------------- #
class LeaveStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


class LeaveType(str, Enum):
    SICK_LEAVE = "sick_leave"
    CASUAL_LEAVE = "casual_leave"
    VACATION = "vacation"
    PERSONAL = "personal"
    MATERNITY = "maternity"
    PATERNITY = "paternity"
    OTHER = "other"


class LeaveBase(BaseModel):
    leave_type: LeaveType
    start_date: datetime
    end_date: datetime
    reason: Optional[str] = None

    @validator("end_date")
    def validate_date_range(cls, v, values):
        start = values.get("start_date")
        if start and v < start:
            raise ValueError("end_date must be after start_date")
        return v


class LeaveCreate(LeaveBase):
    user_id: Optional[int] = None  # Optional, can be set from current_user


class LeaveUpdate(BaseModel):
    leave_type: Optional[LeaveType] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    reason: Optional[str] = None
    status: Optional[LeaveStatus] = None
    rejection_reason: Optional[str] = None


class LeaveResponse(LeaveBase):
    id: int
    user_id: int
    status: LeaveStatus
    approved_by: Optional[int] = None
    approved_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    # Helper fields
    user_name: Optional[str] = None
    approver_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# schemas.py - SECURED VERSION with comprehensive validation

# from pydantic import (
#     BaseModel, 
#     EmailStr, 
#     Field, 
#     ConfigDict, 
#     validator, 
#     field_validator,
#     model_validator
# )
# from typing import Optional, List, Any
# from datetime import datetime
# from enum import Enum
# import re
# import html

# # ============================================================
# # SECURITY VALIDATORS - Reusable validation functions
# # ============================================================

# def sanitize_html(value: str) -> str:
#     """Remove HTML tags and escape special characters"""
#     if not value:
#         return value
#     # Remove HTML tags
#     value = re.sub(r'<[^>]+>', '', value)
#     # Escape HTML entities
#     value = html.escape(value)
#     return value.strip()

# def validate_no_sql_injection(value: str) -> str:
#     if not value:
#         return value

#     # Very obvious SQL statement patterns
#     dangerous_patterns = [
#         r"(?i)\bUNION\s+SELECT\b",
#         r"(?i)\bDROP\s+TABLE\b",
#         r"(?i)\bINSERT\s+INTO\b",
#         r"(?i)\bDELETE\s+FROM\b",
#         r"(?i)\bUPDATE\s+\w+\s+SET\b",
#         r"(?i)xp_cmdshell",
#     ]

#     # Only treat comment markers as dangerous when they start a line
#     sql_comment_pattern = r"(?m)^\s*(--|#|/\*|\*/)"

#     if re.search(sql_comment_pattern, value):
#         raise ValueError("Potentially malicious SQL comment detected")

#     for pattern in dangerous_patterns:
#         if re.search(pattern, value):
#             raise ValueError("Potentially malicious input detected")

#     return value

# def validate_no_script_tags(value: str) -> str:
#     """Block script tags and common XSS patterns"""
#     if not value:
#         return value
    
#     xss_patterns = [
#         r"<script[^>]*>.*?</script>",
#         # r"javascript:",
#         r"(?i)^javascript:"

#         r"on\w+\s*=",  # onclick, onerror, etc.
#         r"<iframe",
#         r"<object",
#         r"<embed",
#     ]
    
#     for pattern in xss_patterns:
#         if re.search(pattern, value, re.IGNORECASE):
#             raise ValueError("Potentially malicious script detected")
    
#     return value

# def validate_file_path(value: str) -> str:
#     """Prevent directory traversal attacks"""
#     if not value:
#         return value
    
#     dangerous_patterns = [
#         r"\.\.",  # Parent directory
#         r"\/\.\.",
#         r"\.\./",
#         r"\\",  # Windows path separator
#         r"%2e%2e",  # URL encoded ..
#         r"%252e%252e",  # Double encoded ..
#     ]
    
#     for pattern in dangerous_patterns:
#         if re.search(pattern, value, re.IGNORECASE):
#             raise ValueError("Invalid file path")
    
#     return value


# # ============================================================
# # ENUMS
# # ============================================================

# class UserRole(str, Enum):
#     ADMIN = "admin"
#     SCRUM_MASTER = "scrum_master"
#     PRODUCT_OWNER = "product_owner"
#     DEVELOPER = "developer"
#     TESTER = "tester"
#     CLIENT = "client"

# class TaskStatus(str, Enum):
#     TODO = "todo"
#     IN_PROGRESS = "in_progress"
#     DEPLOYMENT = "deployment"
#     READY_FOR_TESTING = "ready_for_testing"
#     TESTING_FAILED = "testing_failed"
#     TESTING = "testing"
#     BUG_REPORTED = "bug_reported"
#     COMPLETED = "completed"

# class TaskType(str, Enum):
#     DEVELOPMENT = "development"
#     TESTING = "testing"
#     BUG_FIX = "bug_fix"

# class BacklogStatus(str, Enum):
#     PENDING = "pending"
#     APPROVED = "approved"
#     REJECTED = "rejected"

# class EpicStatus(str, Enum):
#     PLANNED = "planned"
#     IN_PROGRESS = "in_progress"
#     COMPLETED = "completed"


# # ============================================================
# # USER SCHEMAS - With Security Validation
# # ============================================================

# class UserBase(BaseModel):
#     email: EmailStr = Field(..., max_length=100)
#     name: str = Field(..., min_length=2, max_length=100)
#     role: UserRole = UserRole.DEVELOPER
    
#     @field_validator('name')
#     @classmethod
#     def validate_name(cls, v: str) -> str:
#         """Validate and sanitize name"""
#         if not v or not v.strip():
#             raise ValueError("Name cannot be empty")
        
#         # Check for SQL injection
#         v = validate_no_sql_injection(v)
        
#         # Check for XSS
#         v = validate_no_script_tags(v)
        
#         # Sanitize HTML
#         v = sanitize_html(v)
        
#         # Only allow letters, spaces, hyphens, apostrophes
#         if not re.match(r"^[a-zA-Z\s\-'\.]+$", v):
#             raise ValueError("Name contains invalid characters")
        
#         return v.strip()
    
#     @field_validator('email')
#     @classmethod
#     def validate_email(cls, v: str) -> str:
#         """Normalize and validate email"""
#         if not v:
#             raise ValueError("Email is required")
        
#         # Convert to lowercase
#         v = v.lower().strip()
        
#         # Additional validation beyond EmailStr
#         if len(v) > 100:
#             raise ValueError("Email too long")
        
#         # Block potentially malicious patterns
#         if any(char in v for char in ['<', '>', '"', "'"]):
#             raise ValueError("Email contains invalid characters")
        
#         return v


# class UserCreate(UserBase):
#     password: str = Field(..., min_length=8, max_length=100)
    
#     @field_validator('password')
#     @classmethod
#     def validate_password(cls, v: str) -> str:
#         """Validate password strength"""
#         if len(v) < 8:
#             raise ValueError("Password must be at least 8 characters")
#         if len(v) > 100:
#             raise ValueError("Password too long")
        
#         # Check for required character types
#         if not re.search(r'[A-Z]', v):
#             raise ValueError("Password must contain at least one uppercase letter")
#         if not re.search(r'[a-z]', v):
#             raise ValueError("Password must contain at least one lowercase letter")
#         if not re.search(r'[0-9]', v):
#             raise ValueError("Password must contain at least one digit")
#         if not re.search(r'[!@#$%^&*(),.?":{}|<>]', v):
#             raise ValueError("Password must contain at least one special character")
        
#         return v


# class UserUpdate(BaseModel):
#     name: Optional[str] = Field(None, min_length=2, max_length=100)
#     email: Optional[EmailStr] = Field(None, max_length=100)
#     password: Optional[str] = Field(None, min_length=8, max_length=100)
#     role: Optional[UserRole] = None
#     bio: Optional[str] = Field(None, max_length=500)
#     phone: Optional[str] = Field(None, max_length=20)
    
#     @field_validator('name')
#     @classmethod
#     def validate_name(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         if not re.match(r"^[a-zA-Z\s\-'\.]+$", v):
#             raise ValueError("Name contains invalid characters")
#         return v.strip()
    
#     @field_validator('bio')
#     @classmethod
#     def validate_bio(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         if len(v) > 500:
#             raise ValueError("Bio too long (max 500 characters)")
#         return v.strip()
    
#     @field_validator('phone')
#     @classmethod
#     def validate_phone(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         # Allow only digits, spaces, +, -, (, )
#         if not re.match(r'^[\d\s\+\-\(\)]+$', v):
#             raise ValueError("Invalid phone number format")
#         return v.strip()


# class UserLogin(BaseModel):
#     email: EmailStr = Field(..., max_length=100)
#     password: str = Field(..., min_length=1, max_length=100)


# class UserResponse(UserBase):
#     id: int
#     created_at: datetime
#     bio: Optional[str] = None
#     phone: Optional[str] = None
#     model_config = ConfigDict(from_attributes=True)


# class UserWithToken(UserResponse):
#     access_token: str
#     token_type: str = "bearer"


# class UserDeleteResponse(BaseModel):
#     detail: str


# # ============================================================
# # PROJECT SCHEMAS - With Security Validation
# # ============================================================

# class ProjectBase(BaseModel):
#     title: str = Field(..., min_length=3, max_length=200)
#     description: Optional[str] = Field(None, max_length=10000)
#     start_date: datetime
#     end_date: Optional[datetime] = None
    
#     @field_validator('title')
#     @classmethod
#     def validate_title(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()
    
#     @field_validator('description')
#     @classmethod
#     def validate_description(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         if len(v) > 5000:
#             raise ValueError("Description too long")
#         return v.strip()
    
#     @model_validator(mode='after')
#     def validate_dates(self) -> 'ProjectBase':
#         """Validate date logic"""
#         if self.end_date and self.start_date:
#             if self.end_date < self.start_date:
#                 raise ValueError("End date cannot be before start date")
#         return self


# class ProjectCreate(ProjectBase):
#     client_id: Optional[int] = Field(None, ge=1)


# class ProjectUpdate(BaseModel):
#     title: Optional[str] = Field(None, min_length=3, max_length=200)
#     description: Optional[str] = Field(None, max_length=10000)
#     client_id: Optional[int] = Field(None, ge=1)  # ✅ ADDED - Now client can be updated
#     start_date: Optional[datetime] = None
#     end_date: Optional[datetime] = None
#     status: Optional[str] = Field(None, pattern="^(active|completed|on_hold)$")
    
#     @field_validator('title', 'description')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class ProjectResponse(ProjectBase):
#     id: int
#     owner_id: int
#     status: str
#     created_at: datetime
#     client_id: Optional[int] = None
#     owner: Optional[UserResponse] = None
#     model_config = ConfigDict(from_attributes=True)


# # ============================================================
# # TASK SCHEMAS - With Security Validation
# # ============================================================

# class TaskBase(BaseModel):
#     title: str = Field(..., min_length=3, max_length=200)
#     description: Optional[str] = Field(None, max_length=5000)
#     project_id: int = Field(..., ge=1)
#     sprint_id: Optional[int] = Field(None, ge=1)
#     type: TaskType = TaskType.DEVELOPMENT
#     priority: str = Field("medium", pattern="^(low|medium|high|critical)$")
#     story_points: Optional[int] = Field(None, ge=0, le=100)
#     estimated_hours: Optional[int] = Field(None, ge=0, le=1000)
#     user_story_id: Optional[int] = Field(None, ge=1)
    
#     @field_validator('title')
#     @classmethod
#     def validate_title(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()
    
#     @field_validator('description')
#     @classmethod
#     def validate_description(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()
    
#     model_config = ConfigDict(use_enum_values=True, populate_by_name=True)


# class TaskCreate(TaskBase):
#     assigned_to: Optional[int] = Field(None, ge=1)
#     status: TaskStatus = TaskStatus.TODO


# class TaskUpdate(BaseModel):
#     title: Optional[str] = Field(None, min_length=3, max_length=200)
#     description: Optional[str] = Field(None, max_length=5000)
#     assigned_to: Optional[int] = Field(None, ge=1)
#     sprint_id: Optional[int] = Field(None, ge=1)
#     status: Optional[TaskStatus] = None
#     type: Optional[TaskType] = None
#     priority: Optional[str] = Field(None, pattern="^(low|medium|high|critical)$")
#     story_points: Optional[int] = Field(None, ge=0, le=100)
#     estimated_hours: Optional[int] = Field(None, ge=0, le=1000)
#     actual_hours: Optional[int] = Field(None, ge=0, le=1000)
#     user_story_id: Optional[int] = Field(None, ge=1)
    
#     @field_validator('title', 'description')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()
    
#     model_config = ConfigDict(use_enum_values=True, populate_by_name=True)


# class TaskResponse(TaskBase):
#     id: int
#     assigned_to: Optional[int] = None
#     created_by: Optional[int] = None
#     status: TaskStatus
#     actual_hours: Optional[int] = None
#     created_at: datetime
#     updated_at: datetime
#     completed_at: Optional[datetime] = None
#     assigned_user: Optional[UserResponse] = None
#     creator: Optional[UserResponse] = None
#     sprint: Optional['SprintResponse'] = None
#     comments_count: Optional[int] = 0
#     subtasks_count: Optional[int] = 0
#     open_bug_comments: int = 0
#     reopen_bug_comments: int = 0
#     user_story: Optional['UserStoryResponse'] = None
#     model_config = ConfigDict(from_attributes=True)


# # ============================================================
# # BUG SCHEMAS - With Security Validation
# # ============================================================

# class BugCreate(BaseModel):
#     task_id: int = Field(..., ge=1)
#     project_id: int = Field(..., ge=1)
#     bug_title: str = Field(..., min_length=5, max_length=200)
#     steps_to_reproduce: str = Field(..., min_length=10, max_length=5000)
#     actual_result: str = Field(..., min_length=5, max_length=2000)
#     expected_result: str = Field(..., min_length=5, max_length=2000)
#     severity: str = Field("medium", pattern="^(low|medium|high|critical)$")
#     priority: str = Field("medium", pattern="^(low|medium|high|critical)$")
#     attachment_url: Optional[str] = Field(None, max_length=500)
#     attachment_name: Optional[str] = Field(None, max_length=200)
    
#     @field_validator('bug_title', 'steps_to_reproduce', 'actual_result', 'expected_result')
#     @classmethod
#     def validate_text_fields(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()
    
#     @field_validator('attachment_url')
#     @classmethod
#     def validate_attachment_url(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
        
#         # Validate file path
#         v = validate_file_path(v)
        
#         # Must start with /uploads/
#         if not v.startswith('/uploads/'):
#             raise ValueError("Invalid attachment path")
        
#         return v
    
#     @field_validator('attachment_name')
#     @classmethod
#     def validate_attachment_name(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
        
#         # Sanitize filename
#         v = validate_file_path(v)
#         v = sanitize_html(v)
        
#         # Only allow safe filename characters
#         if not re.match(r'^[a-zA-Z0-9_\-\.]+$', v):
#             raise ValueError("Invalid filename")
        
#         return v


# class BugUpdate(BaseModel):
#     status: Optional[str] = Field(None, pattern="^(open|in_progress|fixed|verified|closed|reopen)$")
#     dev_comments: Optional[str] = Field(None, max_length=2000)
#     dev_status: Optional[str] = Field(None, max_length=100)
#     estimated_fix_date: Optional[datetime] = None
#     deployment_date: Optional[datetime] = None
#     resolved_by: Optional[int] = Field(None, ge=1)
    
#     @field_validator('dev_comments', 'dev_status')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class BugStatusUpdate(BaseModel):
#     status: str = Field(..., pattern="^(open|fixed|verified|reopen)$")


# class BugRetestUpdate(BaseModel):
#     status: str = Field(..., pattern="^(open|fixed|verified|reopen)$")
#     retest_result: str = Field(..., min_length=10, max_length=2000)
#     retest_date: Optional[datetime] = None
    
#     @field_validator('retest_result')
#     @classmethod
#     def validate_retest_result(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class BugResponse(BaseModel):
#     id: int
#     task_id: int
#     project_id: int
#     task_name: Optional[str] = None
#     project_name: Optional[str] = None
#     bug_title: str
#     steps_to_reproduce: Optional[str]
#     actual_result: Optional[str]
#     expected_result: Optional[str]
#     severity: str
#     priority: str
#     status: str
#     reported_by: Optional[int]
#     reported_by_name: Optional[str]
#     resolved_by: Optional[int]
#     resolved_by_name: Optional[str]
#     attachment_url: Optional[str]
#     attachment_name: Optional[str]
#     bug_reported_date: datetime
#     bug_closed_date: Optional[datetime]
#     dev_comments: Optional[str]
#     dev_status: Optional[str]
#     estimated_fix_date: Optional[datetime]
#     deployment_date: Optional[datetime]
#     retest_date: Optional[datetime]
#     retest_result: Optional[str]
#     created_at: datetime
#     updated_at: datetime
#     model_config = ConfigDict(from_attributes=True)


# # ============================================================
# # COMMENT SCHEMAS - With Security Validation
# # ============================================================

# class CommentCreate(BaseModel):
#     content: str = Field(..., min_length=1, max_length=2000)
#     status: str = Field("open", pattern="^(open|resolved)$")
    
#     @field_validator('content')
#     @classmethod
#     def validate_content(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         if not v.strip():
#             raise ValueError("Comment cannot be empty")
#         return v.strip()


# class CommentOut(BaseModel):
#     id: int
#     content: str
#     status: str
#     user_id: Optional[int] = None
#     created_at: datetime
#     model_config = ConfigDict(from_attributes=True)


# class CommentResponse(BaseModel):
#     id: int
#     task_id: int
#     user_id: int
#     content: str
#     created_at: datetime
#     user: Optional[UserResponse] = None
#     model_config = ConfigDict(from_attributes=True)


# # ============================================================
# # SPRINT SCHEMAS - With Security Validation
# # ============================================================

# class SprintBase(BaseModel):
#     name: str = Field(..., min_length=3, max_length=100)
#     project_id: int = Field(..., ge=1)
#     goal: Optional[str] = Field(None, max_length=1000)
#     start_date: datetime
#     end_date: datetime
    
#     @field_validator('name')
#     @classmethod
#     def validate_name(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()
    
#     @field_validator('goal')
#     @classmethod
#     def validate_goal(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()
    
#     @model_validator(mode='after')
#     def validate_dates(self) -> 'SprintBase':
#         if self.end_date < self.start_date:
#             raise ValueError("End date cannot be before start date")
        
#         # Sprint duration should be reasonable (1-30 days)
#         duration = (self.end_date - self.start_date).days
#         if duration < 1:
#             raise ValueError("Sprint must be at least 1 day")
#         if duration > 30:
#             raise ValueError("Sprint cannot exceed 30 days")
        
#         return self


# class SprintCreate(SprintBase):
#     pass


# class SprintUpdate(BaseModel):
#     name: Optional[str] = Field(None, min_length=3, max_length=100)
#     goal: Optional[str] = Field(None, max_length=1000)
#     start_date: Optional[datetime] = None
#     end_date: Optional[datetime] = None
#     status: Optional[str] = Field(None, pattern="^(planned|active|completed)$")
    
#     @field_validator('name', 'goal')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class SprintResponse(SprintBase):
#     id: int
#     status: str
#     created_at: datetime
#     project: Optional[ProjectResponse] = None
#     model_config = ConfigDict(from_attributes=True)


# # ============================================================
# # SUBTASK SCHEMAS - With Security Validation
# # ============================================================

# class SubTaskBase(BaseModel):
#     title: str = Field(..., min_length=3, max_length=200)
#     description: Optional[str] = Field(None, max_length=2000)
#     estimated_hours: Optional[float] = Field(None, ge=0, le=1000)
#     assigned_to: Optional[int] = Field(None, ge=1)
    
#     @field_validator('title')
#     @classmethod
#     def validate_title(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()
    
#     @field_validator('description')
#     @classmethod
#     def validate_description(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class SubTaskCreate(SubTaskBase):
#     parent_task_id: int = Field(..., ge=1)


# class SubTaskUpdate(BaseModel):
#     title: Optional[str] = Field(None, min_length=3, max_length=200)
#     description: Optional[str] = Field(None, max_length=2000)
#     estimated_hours: Optional[float] = Field(None, ge=0, le=1000)
#     assigned_to: Optional[int] = Field(None, ge=1)
#     completed: Optional[bool] = None
    
#     @field_validator('title', 'description')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class SubTaskResponse(SubTaskBase):
#     id: int
#     parent_task_id: int
#     completed: bool
#     created_at: datetime
#     updated_at: Optional[datetime] = None
#     assigned_to_name: Optional[str] = None
#     parent_assigned_to: Optional[int] = None
#     model_config = ConfigDict(from_attributes=True)


# # ============================================================
# # PRODUCT BACKLOG / USER STORY SCHEMAS
# # ============================================================

# class ProductBacklogBase(BaseModel):
#     title: str = Field(..., min_length=5, max_length=200)
#     description: Optional[str] = Field(None, max_length=5000)
#     priority: str = Field("medium", pattern="^(low|medium|high|critical)$")
#     story_points: Optional[int] = Field(None, ge=0, le=100)
#     epic_id: Optional[int] = Field(None, ge=1)
#     feature_id: Optional[int] = Field(None, ge=1)
#     acceptance_criteria: Optional[str] = Field(None, max_length=2000)
    
#     @field_validator('title', 'description', 'acceptance_criteria')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class ProductBacklogCreate(ProductBacklogBase):
#     project_id: int = Field(..., ge=1)


# class ProductBacklogUpdate(BaseModel):
#     title: Optional[str] = Field(None, min_length=5, max_length=200)
#     description: Optional[str] = Field(None, max_length=5000)
#     priority: Optional[str] = Field(None, pattern="^(low|medium|high|critical)$")
#     story_points: Optional[int] = Field(None, ge=0, le=100)
#     epic_id: Optional[int] = Field(None, ge=1)
#     feature_id: Optional[int] = Field(None, ge=1)
#     acceptance_criteria: Optional[str] = Field(None, max_length=2000)
    
#     @field_validator('title', 'description', 'acceptance_criteria')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class ProductBacklogResponse(ProductBacklogBase):
#     id: int
#     project_id: int
#     created_by: int
#     approval_status: BacklogStatus
#     approved_by: Optional[int] = None
#     approval_date: Optional[datetime] = None
#     rejection_reason: Optional[str] = None
#     created_at: datetime
#     updated_at: datetime
#     creator: Optional[UserResponse] = None
#     approver: Optional[UserResponse] = None
#     model_config = ConfigDict(from_attributes=True)


# class BacklogRejection(BaseModel):
#     reason: str = Field(..., min_length=10, max_length=1000)
    
#     @field_validator('reason')
#     @classmethod
#     def validate_reason(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# # ============================================================
# # EPIC SCHEMAS
# # ============================================================

# class EpicBase(BaseModel):
#     name: str = Field(..., min_length=3, max_length=200)
#     description: Optional[str] = Field(None, max_length=2000)
#     priority: str = Field("medium", pattern="^(low|medium|high|critical)$")
#     color: str = Field("#3B82F6", pattern="^#[0-9A-Fa-f]{6}$")
    
#     @field_validator('name', 'description')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class EpicCreate(EpicBase):
#     project_id: int = Field(..., ge=1)


# class EpicUpdate(BaseModel):
#     name: Optional[str] = Field(None, min_length=3, max_length=200)
#     description: Optional[str] = Field(None, max_length=2000)
#     priority: Optional[str] = Field(None, pattern="^(low|medium|high|critical)$")
#     status: Optional[EpicStatus] = None
#     color: Optional[str] = Field(None, pattern="^#[0-9A-Fa-f]{6}$")
    
#     @field_validator('name', 'description')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class EpicResponse(EpicBase):
#     id: int
#     project_id: int
#     priority: Optional[str] = None
#     status: Optional[EpicStatus] = None
#     created_by: Optional[int] = None
#     created_at: Optional[datetime] = None
#     updated_at: Optional[datetime] = None
#     creator: Optional[UserResponse] = None
#     user_stories_count: Optional[int] = None
#     model_config = ConfigDict(from_attributes=True)


# # ============================================================
# # USER STORY SCHEMAS
# # ============================================================

# class UserStoryBase(BaseModel):
#     project_id: int = Field(..., ge=1)
#     epic_id: Optional[int] = Field(None, ge=1)
#     title: str = Field(..., min_length=5, max_length=200)
#     description: Optional[str] = Field(None, max_length=5000)
#     acceptance_criteria: Optional[str] = Field(None, max_length=2000)
#     effort_points: Optional[int] = Field(None, ge=0, le=100)
#     priority: str = Field("medium", pattern="^(low|medium|high|critical)$")
    
#     @field_validator('title', 'description', 'acceptance_criteria')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class UserStoryCreate(UserStoryBase):
#     pass


# class UserStoryUpdate(BaseModel):
#     epic_id: Optional[int] = Field(None, ge=1)
#     title: Optional[str] = Field(None, min_length=5, max_length=200)
#     description: Optional[str] = Field(None, max_length=5000)
#     acceptance_criteria: Optional[str] = Field(None, max_length=2000)
#     effort_points: Optional[int] = Field(None, ge=0, le=100)
#     priority: Optional[str] = Field(None, pattern="^(low|medium|high|critical)$")
#     approval_status: Optional[str] = Field(None, pattern="^(pending|approved|rejected)$")
#     rejection_reason: Optional[str] = Field(None, max_length=1000)
    
#     @field_validator('title', 'description', 'acceptance_criteria', 'rejection_reason')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class UserStoryResponse(UserStoryBase):
#     id: int
#     approval_status: str
#     created_by: int
#     approved_by: Optional[int] = None
#     approval_date: Optional[datetime] = None
#     created_at: datetime
#     model_config = ConfigDict(from_attributes=True)


# # ============================================================
# # FEATURE SCHEMAS
# # ============================================================

# class FeatureBase(BaseModel):
#     title: str = Field(..., min_length=3, max_length=200)
#     description: Optional[str] = Field(None, max_length=2000)
    
#     @field_validator('title', 'description')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class FeatureCreate(FeatureBase):
#     project_id: int = Field(..., ge=1)
#     epic_id: Optional[int] = Field(None, ge=1)


# class FeatureUpdate(BaseModel):
#     title: Optional[str] = Field(None, min_length=3, max_length=200)
#     description: Optional[str] = Field(None, max_length=2000)
#     epic_id: Optional[int] = Field(None, ge=1)
    
#     @field_validator('title', 'description')
#     @classmethod
#     def validate_text_fields(cls, v: Optional[str]) -> Optional[str]:
#         if v is None:
#             return v
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class FeatureResponse(FeatureBase):
#     id: int
#     project_id: int
#     epic_id: Optional[int] = None
#     created_by: int
#     created_at: datetime
#     creator: Optional[UserResponse] = None
#     user_stories_count: int = 0
#     model_config = ConfigDict(from_attributes=True)


# # ============================================================
# # FEEDBACK SCHEMAS
# # ============================================================

# class FeedbackBase(BaseModel):
#     rating: int = Field(..., ge=1, le=5)
#     message: str = Field(..., min_length=10, max_length=2000)
#     project_id: Optional[int] = Field(None, ge=1)
#     sprint_id: Optional[int] = Field(None, ge=1)
    
#     @field_validator('message')
#     @classmethod
#     def validate_message(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class FeedbackCreate(FeedbackBase):
#     pass


# class FeedbackResponse(BaseModel):
#     id: int
#     message: str
#     rating: int
#     created_at: datetime
#     client_name: Optional[str]
#     project_title: Optional[str]
#     sprint_name: Optional[str]
#     model_config = ConfigDict(from_attributes=True)


# # ============================================================
# # NOTIFICATION SCHEMAS
# # ============================================================

# class NotificationBase(BaseModel):
#     title: str = Field(..., min_length=3, max_length=200)
#     message: str = Field(..., min_length=5, max_length=500)
#     type: str
#     task_id: Optional[int] = Field(None, ge=1)
#     project_id: Optional[int] = Field(None, ge=1)
#     sprint_id: Optional[int] = Field(None, ge=1)
#     bug_id: Optional[int] = Field(None, ge=1)
#     user_story_id: Optional[int] = Field(None, ge=1)
    
#     @field_validator('title', 'message')
#     @classmethod
#     def validate_text_fields(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class NotificationCreate(NotificationBase):
#     user_id: int = Field(..., ge=1)


# class NotificationUpdate(BaseModel):
#     read: bool


# class NotificationResponse(NotificationBase):
#     id: int
#     user_id: int
#     read: bool
#     read_at: Optional[datetime] = None
#     created_at: datetime
#     color: Optional[str] = None
#     icon: Optional[str] = None
#     timestamp: Optional[str] = None
#     model_config = ConfigDict(from_attributes=True)


# class NotificationStats(BaseModel):
#     total: int = Field(..., ge=0)
#     unread: int = Field(..., ge=0)
#     today: int = Field(..., ge=0)







# # ============================================================
# # REPORT SCHEMAS
# # ============================================================

# class TaskReport(BaseModel):
#     total_tasks: int = Field(..., ge=0)
#     completed_tasks: int = Field(..., ge=0)
#     in_progress_tasks: int = Field(..., ge=0)
#     testing_tasks: int = Field(..., ge=0)
#     average_completion_time: Optional[float] = Field(None, ge=0)
#     tasks_by_status: dict
#     tasks_by_type: dict


# class ProjectReport(BaseModel):
#     project: ProjectResponse
#     task_report: TaskReport
#     team_members: List[UserResponse]


# class SprintTasksResponse(BaseModel):
#     count: int = Field(..., ge=0)
#     tasks: List[TaskResponse]
#     model_config = ConfigDict(from_attributes=True)


# class MyTaskResponse(BaseModel):
#     id: int
#     title: str
#     description: Optional[str] = None
#     project_id: int
#     status: TaskStatus
#     type: TaskType
#     priority: str
#     assigned_to: int
#     created_by: int
#     created_at: datetime
#     updated_at: datetime
#     model_config = ConfigDict(from_attributes=True)


# class ActivityLogCreate(BaseModel):
#     task_id: Optional[int] = Field(None, ge=1)
#     action: str = Field(..., min_length=3, max_length=100)
#     description: str = Field(..., min_length=3, max_length=500)
    
#     @field_validator('action', 'description')
#     @classmethod
#     def validate_text_fields(cls, v: str) -> str:
#         v = validate_no_sql_injection(v)
#         v = validate_no_script_tags(v)
#         v = sanitize_html(v)
#         return v.strip()


# class ActivityLogResponse(BaseModel):
#     id: int
#     task_id: Optional[int]
#     user_id: int
#     user_name: str
#     action: str
#     description: str
#     created_at: datetime
#     model_config = ConfigDict(from_attributes=True)