# # routes/bugs.py

# from zipfile import Path
# from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, Request  # ✅ Add Request
# from sqlalchemy.orm import Session
# from typing import Optional
# import models
# import schemas
# from app.database import get_db
# from core.auth import get_current_user
# from fastapi.responses import StreamingResponse, FileResponse
# from io import BytesIO
# import pandas as pd
# from datetime import datetime
# import os
# import shutil
# from sqlalchemy import or_, and_
# from services.notification_helpers import (
#     notify_bug_reported,
#     get_scrum_master
# )

# # 🆕 ADD THIS IMPORT
# from security.file_validator import file_validator
# from security.rate_limiter import limiter  # ✅ Add this

# router = APIRouter(prefix="/bugs", tags=["Bugs"])

# # File upload directory
# UPLOAD_DIR = "uploads/bugs"
# os.makedirs(UPLOAD_DIR, exist_ok=True)


# # 🔥 1. CREATE BUG (with SECURE file upload)
# @router.post("/")
# @limiter.limit("10/minute")  # ✅ Rate limiting
# async def create_bug(
#     request: Request,  # ✅ CRITICAL: Add Request as FIRST parameter!
#     project_id: int = Form(...),
#     task_id: Optional[int] = Form(None),
#     module_name: str = Form(...),
#     bug_title: str = Form(...),
#     steps_to_reproduce: str = Form(...),
#     actual_result: str = Form(...),
#     expected_result: str = Form(...),
#     severity: str = Form("medium"),
#     priority: str = Form("medium"),
#     attachment: Optional[UploadFile] = File(None),
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """
#     Create a new bug report with optional file attachment
#     🔒 SECURE: Validates file type, size, and content
#     """
    
#     # Verify project exists
#     project = db.query(models.Project).filter(models.Project.id == project_id).first()
#     if not project:
#         raise HTTPException(status_code=404, detail="Project not found")
    
#     # Handle file upload with SECURITY VALIDATION
#     attachment_url = None
#     attachment_name = None
    
#     if attachment:
#         # 🔒 SECURITY: Validate file before processing
#         await file_validator.validate_file(attachment)
        
#         # 🔒 SECURITY: Sanitize filename
#         safe_base_filename = file_validator.sanitize_filename(attachment.filename)
#         file_extension = os.path.splitext(safe_base_filename)[1]
        
#         # 🔒 SECURITY: Create unique filename with timestamp
#         unique_filename = f"bug_{project_id}_{datetime.now().strftime('%Y%m%d%H%M%S')}_{current_user.id}{file_extension}"
#         file_path = os.path.join(UPLOAD_DIR, unique_filename)
        
#         # Save file
#         with open(file_path, "wb") as buffer:
#             shutil.copyfileobj(attachment.file, buffer)
        
#         # 🔒 SECURITY: Store relative path, not absolute
#         attachment_url = f"/uploads/bugs/{unique_filename}"
#         attachment_name = safe_base_filename
    
#     # Create bug
#     bug = models.Comment(
#         project_id=project_id,
#         user_id=current_user.id,
#         reported_by=current_user.id,
#         bug_title=bug_title,
#         module_name=module_name,
#         steps_to_reproduce=steps_to_reproduce,
#         actual_result=actual_result,
#         expected_result=expected_result,
#         severity=severity,
#         priority=priority,
#         status="open",
#         attachment_url=attachment_url,
#         attachment_name=attachment_name,
#         bug_reported_date=datetime.utcnow()
#     )
    
#     db.add(bug)
#     db.commit()
    
#     # Send notifications
#     try:
#         scrum_master_ids = get_scrum_master(db, bug.project_id)
#         notify_users = [
#             uid for uid in (scrum_master_ids or [])
#             if uid and uid != current_user.id
#         ]

#         if notify_users:
#             await notify_bug_reported(db, bug, current_user, notify_users)
#     except Exception as e:
#         print(f"Error sending bug notification: {e}")
    
#     db.refresh(bug)
    
#     return {
#         "id": bug.id,
#         "message": "Bug created successfully",
#         "bug_title": bug.bug_title,
#         "priority": bug.priority,
#         "attachment": bug.attachment_name
#     }


# @router.get("/")
# def list_bugs(
#     status: Optional[str] = None,
#     role: Optional[str] = None,
#     project_id: Optional[int] = None,
#     page: int = Query(1),
#     limit: int = Query(10),
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     # Debug logging
#     print(f"🔍 API called with: page={page}, limit={limit}, role={role}")
    
#     query = (
#         db.query(
#             models.Comment,
#             models.Project.title.label("project_name")
#         )
#         .select_from(models.Comment)
#         .join(models.Project, models.Comment.project_id == models.Project.id)
#         .filter(models.Comment.bug_title.isnot(None))
#     )

#     if project_id:
#         query = query.filter(models.Comment.project_id == project_id)

#     role_norm = getattr(current_user.role, "value", current_user.role).lower()

#     if role == "developer":
#         query = query.filter(
#             or_(
#                 models.Comment.status.in_(["open", "reopen", "fixed","verified", "in_progress"]),
#                 and_(
#                     models.Comment.status == "in_progress",
#                     models.Comment.in_progress_by == current_user.id
#                 )
#             )
#         )
#     elif role == "tester":
#         query = query.filter(models.Comment.status.in_(["open", "reopen", "fixed", "verified","in_progress"]))
#     elif status:
#         query = query.filter(models.Comment.status == status)
#     else:
#         query = query.filter(models.Comment.status.in_(["open", "reopen", "fixed", "verified", "in_progress"]))

#     total = query.count()
#     offset = (page - 1) * limit
#     print(f"📊 Total bugs: {total}, Offset: {offset}, Limit: {limit}")

#     # paginated = (
#     #     query
#     #     .order_by(models.Comment.created_at.desc(), models.Comment.id.desc())
#     #     .offset(offset)
#     #     .limit(limit)
#     #     .all()
#     # )
#     # ORDER BY updated_at DESC to show recently updated bugs first
#     paginated = (
#         query
#         .order_by(
#             models.Comment.updated_at.desc(),  # 🔥 Primary sort: most recently updated first
#             models.Comment.id.desc()           # Secondary sort: for same timestamp
#         )
#         .offset(offset)
#         .limit(limit)
#         .all()
#     )
#     bug_ids = [comment.id for comment, _ in paginated]
#     print(f"📦 Returning bug IDs: {bug_ids}")

#     bugs_list = []
#     for comment, project_name in paginated:
#         task_name = None

#         reporter = db.query(models.User).filter(models.User.id == comment.reported_by).first()
#         resolver = db.query(models.User).filter(models.User.id == comment.resolved_by).first()
#         assignee = db.query(models.User).filter(models.User.id == comment.in_progress_by).first() if comment.in_progress_by else None

#         bugs_list.append({
#             "id": comment.id,
#             "project_name": project_name,
#             "task_name": task_name,
#             "module_name": comment.module_name or "",
#             "bug_title": comment.bug_title,
#             "steps_to_reproduce": comment.steps_to_reproduce,
#             "actual_result": comment.actual_result,
#             "expected_result": comment.expected_result,
#             "status": comment.status,
#             "severity": comment.severity,
#             "priority": comment.priority,
#             "reported_by_name": reporter.name if reporter else None,
#             "resolved_by_name": resolver.name if resolver else None,
#             "in_progress_by": comment.in_progress_by,
#             "in_progress_by_name": assignee.name if assignee else None,
#             "bug_reported_date": comment.bug_reported_date,
#             "bug_closed_date": comment.bug_closed_date,
#             "dev_comments": comment.dev_comments,
#             "attachment_name": comment.attachment_name,
#             "attachment_url": comment.attachment_url,
#             "created_at": comment.created_at,
#             "updated_at": comment.updated_at  # 🔥 Include in response
#         })

#     pages = (total + limit - 1) // limit
#     print(f"📄 Response: page {page}/{pages}, returning {len(bugs_list)} bugs")

#     return {
#         "data": bugs_list,
#         "total": total,
#         "page": page,
#         "limit": limit,
#         "pages": pages,
#     }

# @router.get("/{bug_id}/comments")
# def get_bug_comments(bug_id: int, db: Session = Depends(get_db)):
#     """
#     Get bug comments and details by bug ID
#     Returns actual result, expected result, dev comments, and attachment URLs
#     """
#     comment = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
#     if not comment:
#         raise HTTPException(status_code=404, detail="Bug not found")
    
#     # Parse attachment URLs if they exist
#     attachment_urls = []
#     if comment.attachment_url:
#         # Handle both single URL and comma-separated URLs
#         urls = comment.attachment_url.split(',') if ',' in comment.attachment_url else [comment.attachment_url]
#         attachment_urls = [url.strip() for url in urls if url.strip()]
    
#     return {
#         "id": comment.id,
#         "actual_result": comment.actual_result,
#         "expected_result": comment.expected_result,
#         "dev_comments": comment.dev_comments,
#         "attachment_urls": attachment_urls,
#         "created_at": comment.created_at,
#         "updated_at": comment.updated_at
#     }
# @router.get("/dashboard/stats")
# def get_dashboard_bug_stats(
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """
#     Simple bug count for dashboard card
#     """
#     role_norm = getattr(current_user.role, "value", current_user.role).lower()
    
#     base_query = db.query(models.Comment).filter(
#         models.Comment.bug_title.isnot(None),
#         models.Comment.board_status.in_(["todo", "in_progress"])
#     )
    
#     if role_norm == "developer":
#         bugs_count = base_query.filter(
#             models.Comment.in_progress_by == current_user.id
#         ).count()
#     else:
#         bugs_count = base_query.count()
    
#     return {
#         "open_bugs": bugs_count
#     }


# @router.post("/upload-sheet")
# @limiter.limit("3/minute")  # ✅ Rate limit bulk uploads
# async def upload_bug_sheet(
#     request: Request,  # ✅ Add Request parameter
#     file: UploadFile = File(...),
#     project_id: Optional[int] = Form(None),
#     task_id: Optional[int] = Form(None),
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """
#     Upload Excel/CSV file and insert bugs into comments table.
#     """

#     if current_user.role not in ["tester", "admin"]:
#         raise HTTPException(status_code=403, detail="Only testers or admins can upload bug sheets")

#     ext = os.path.splitext(file.filename)[1].lower()
#     if ext not in [".xlsx", ".xls", ".csv"]:
#         raise HTTPException(status_code=400, detail="Only Excel or CSV files supported")

#     temp_path = os.path.join(UPLOAD_DIR, f"temp_{datetime.now().timestamp()}{ext}")
#     with open(temp_path, "wb") as buffer:
#         shutil.copyfileobj(file.file, buffer)

#     try:
#         if ext == ".csv":
#             sheets = {"SingleSheet": pd.read_csv(temp_path)}
#         else:
#             sheets = pd.read_excel(temp_path, sheet_name=None)
#     except Exception as e:
#         os.remove(temp_path)
#         raise HTTPException(status_code=400, detail=f"Invalid file format: {str(e)}")

#     allowed_sheets = [
#         "Landing Page", "AI & ML", "Data Science", "Cybersecurity",
#         "Data Steward", "Blockchain", "Data Analysis", "Software Testing", "Data Engineering"
#     ]

#     inserted = 0

#     for sheet_name, df in sheets.items():
#         if sheet_name not in allowed_sheets and len(sheets) > 1:
#             continue

#         df.columns = [c.strip().lower() for c in df.columns]
#         print(f"Processing sheet: {sheet_name} with columns {df.columns.tolist()}")
        
#         colmap = {
#             "bug title": "Bug Title",
#             "severity": "Severity",
#             "steps to reproduce": "Steps to Reproduce",
#             "expected result": "Expected Result",
#             "actual result": "Actual Result",
#             "dev status": "Dev Status",
#             "comments from dev team": "Comments from Dev Team",
#             "comments from dev": "Comments from Dev Team",
#             "comments from dev team.": "Comments from Dev Team",
#             "bug closed date": "Bug Closed Date",
#             "bug closed date.": "Bug Closed Date",
#             "bug closeddate": "Bug Closed Date",
#             "bug reported date": "Bug Reported Date",
#             "bug reported date.": "Bug Reported Date",
#             "bug reporteddate": "Bug Reported Date",
#         }

#         df = df.rename(columns={k: v for k, v in colmap.items() if k in df.columns})
#         print(f"After renaming, columns: {df.columns.tolist()}")
        
#         required = ["Bug Title", "Steps to Reproduce", "Expected Result", "Actual Result", "Severity", "Dev Status"]
#         missing = [c for c in required if c not in df.columns]
#         if missing:
#             print(f"⚠️ Skipping {sheet_name}: missing {missing}")
#             continue

#         print(f"✅ Processing {sheet_name}... columns normalized: {df.columns.tolist()}")

#         for _, row in df.iterrows():
#             dev_status = str(row.get("Dev Status", "")).strip().lower()
#             comment_status = "fixed" if "closed" in dev_status else "open"

#             dev_comments = str(row.get("Comments from Dev Team", "")).strip() or None

#             def safe_parse_date(value):
#                 if pd.isna(value) or value == "":
#                     return None
#                 try:
#                     return pd.to_datetime(value)
#                 except Exception:
#                     return None

#             bug_closed_date = safe_parse_date(row.get("Bug Closed Date"))
#             bug_reported_date = safe_parse_date(row.get("Bug Reported Date")) or datetime.utcnow()

#             bug = models.Comment(
#                 project_id=project_id,
#                 user_id=current_user.id,
#                 reported_by=current_user.id,
#                 bug_title=row["Bug Title"],
#                 steps_to_reproduce=row["Steps to Reproduce"],
#                 expected_result=row["Expected Result"],
#                 actual_result=row["Actual Result"],
#                 severity=str(row.get("Severity", "medium")).lower(),
#                 priority=str(row.get("Priority", "medium")).lower(),
#                 status=comment_status,
#                 dev_comments=dev_comments,
#                 bug_closed_date=bug_closed_date,
#                 bug_reported_date=bug_reported_date,
#             )
#             db.add(bug)
#             inserted += 1

#     db.commit()
#     os.remove(temp_path)

#     return {"message": f"{inserted} bugs uploaded successfully", "count": inserted}


# @router.get("/projects/{project_id}/summary")
# def get_project_bug_summary(
#     project_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """
#     Get bug counts for a specific project
#     """
#     project = db.query(models.Project).filter(models.Project.id == project_id).first()
#     if not project:
#         raise HTTPException(status_code=404, detail="Project not found")
    
#     bugs = db.query(models.Comment).filter(
#         models.Comment.project_id == project_id,
#         models.Comment.bug_title.isnot(None)
#     ).all()
    
#     total = len(bugs)
#     open_bugs = len([b for b in bugs if b.status == "open"])
#     # fixed_bugs = len([b for b in bugs if b.status == "fixed"])
#     reopened_bugs = len([b for b in bugs if b.status == "reopen"])
#     verified_bugs = len([b for b in bugs if b.status == "verified"])
    
#     high_priority = len([b for b in bugs if b.priority == "high"])
#     medium_priority = len([b for b in bugs if b.priority == "medium"])
#     low_priority = len([b for b in bugs if b.priority == "low"])
    
#     return {
#         "project_id": project.id,
#         "project_name": project.title,
#         "total_bugs": total,
#         "open_bugs": open_bugs,
#         # "fixed_bugs": fixed_bugs,
#         "reopened_bugs": reopened_bugs,
#         "verified_bugs": verified_bugs,
#         "high_priority": high_priority,
#         "medium_priority": medium_priority,
#         "low_priority": low_priority
#     }


# @router.get("/reports")
# def get_bug_summary(db: Session = Depends(get_db)):
#     """
#     Returns project-wise bug summary counts
#     """
#     projects = db.query(models.Project).all()
#     results = []

#     for project in projects:
#         bugs = (
#             db.query(models.Comment)
#             .filter(models.Comment.project_id == project.id)
#             .filter(models.Comment.bug_title.isnot(None))
#             .filter(models.Comment.status.in_(["open", "fixed", "reopen", "verified"]))
#             .all()
#         )

#         total = len(bugs)
#         open_bugs = len([b for b in bugs if b.status == "open"])
#         fixed_bugs = len([b for b in bugs if b.status == "verified"])
#         reopened_bugs = len([b for b in bugs if b.status == "reopen"])

#         results.append({
#             "project_id": project.id,
#             "project_name": project.title,
#             "total_bugs": total,
#             "open_bugs": open_bugs,
#             "fixed_bugs": fixed_bugs,
#             "reopened_bugs": reopened_bugs
#         })

#     return results


# @router.get("/reports/download/{project_id}")
# def download_bug_report(
#     project_id: int,
#     status: Optional[str] = Query(None, description="Filter by bug status"),
#     db: Session = Depends(get_db)
# ):
#     """
#     Generates Excel of bugs for a project with optional status filter
    
#     Args:
#         project_id: ID of the project
#         status: Optional status filter (open, in_progress, fixed, verified, reopen, closed)
#     """
#     project = db.query(models.Project).filter(models.Project.id == project_id).first()
#     if not project:
#         raise HTTPException(status_code=404, detail="Project not found")

#     # Base query - get all bugs for this project
#     query = (
#         db.query(models.Comment)
#         .filter(models.Comment.project_id == project_id)
#         .filter(models.Comment.bug_title.isnot(None))
#     )
    
#     # Apply status filter if provided
#     if status:
#         query = query.filter(models.Comment.status == status)
    
#     # Order by most recent first
#     bugs = query.order_by(models.Comment.updated_at.desc()).all()

#     if not bugs:
#         status_msg = f" with status '{status}'" if status else ""
#         raise HTTPException(
#             status_code=404, 
#             detail=f"No bugs found for this project{status_msg}"
#         )

#     data = []
#     for comment in bugs:
#         # Get reporter name
#         reporter_name = ""
#         if comment.reported_by:
#             reporter = db.query(models.User).filter(models.User.id == comment.reported_by).first()
#             reporter_name = reporter.name if reporter else ""
        
#         # Get resolver name
#         resolver_name = ""
#         if comment.resolved_by:
#             resolver = db.query(models.User).filter(models.User.id == comment.resolved_by).first()
#             resolver_name = resolver.name if resolver else ""
        
#         # Get assignee name (in_progress_by)
#         assignee_name = ""
#         if comment.in_progress_by:
#             assignee = db.query(models.User).filter(models.User.id == comment.in_progress_by).first()
#             assignee_name = assignee.name if assignee else ""
        
#         data.append({
#             "Bug ID": comment.id,
#             "Bug Title": comment.bug_title,
#             "Module Name": comment.module_name or "",
#             "Steps to Reproduce": comment.steps_to_reproduce or "",
#             "Actual Result": comment.actual_result or "",
#             "Expected Result": comment.expected_result or "",
#             "Reported By": reporter_name,
#             "Assigned To": assignee_name,
#             "Resolved By": resolver_name,
#             "Status": comment.status or "",
#             "Severity": comment.severity or "",
#             "Priority": comment.priority or "",
#             "Bug Reported Date": comment.bug_reported_date.strftime("%Y-%m-%d") if comment.bug_reported_date else "",
#             "Bug Closed Date": comment.bug_closed_date.strftime("%Y-%m-%d") if comment.bug_closed_date else "",
#             "Retest Result": comment.retest_result or "",
#             "Dev Status": comment.dev_status or "",
#             "Dev Comments": comment.dev_comments or "",
#             "Estimated Fix Date": comment.estimated_fix_date.strftime("%Y-%m-%d") if comment.estimated_fix_date else "",
#             "Deployment Date": comment.deployment_date.strftime("%Y-%m-%d") if comment.deployment_date else "",
#             "Retest Date": comment.retest_date.strftime("%Y-%m-%d") if comment.retest_date else "",
#         })

#     df = pd.DataFrame(data)
#     output = BytesIO()
    
#     # Create Excel with nice formatting
#     with pd.ExcelWriter(output, engine='openpyxl') as writer:
#         df.to_excel(writer, index=False, sheet_name='Bug Report')
        
#         workbook = writer.book
#         worksheet = writer.sheets['Bug Report']
        
#         # Style the header row
#         from openpyxl.styles import Font, PatternFill, Alignment
        
#         header_fill = PatternFill(start_color="FF3C1F", end_color="FF3C1F", fill_type="solid")
#         header_font = Font(bold=True, color="FFFFFF", size=11)
        
#         for cell in worksheet[1]:
#             cell.fill = header_fill
#             cell.font = header_font
#             cell.alignment = Alignment(horizontal="center", vertical="center")
        
#         # Auto-adjust column widths
#         for column in worksheet.columns:
#             max_length = 0
#             column_letter = column[0].column_letter
#             for cell in column:
#                 try:
#                     if len(str(cell.value)) > max_length:
#                         max_length = len(str(cell.value))
#                 except:
#                     pass
#             adjusted_width = min(max_length + 2, 50)
#             worksheet.column_dimensions[column_letter].width = adjusted_width
        
#         # Freeze the header row
#         worksheet.freeze_panes = 'A2'
    
#     output.seek(0)

#     # Generate filename with status filter if applied
#     status_suffix = f"_{status}" if status else "_all"
#     filename = f"{project.title.replace(' ', '_')}{status_suffix}_Bug_Report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
#     headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
    
#     return StreamingResponse(
#         output,
#         media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
#         headers=headers
#     )

# @router.put("/{bug_id}/status")
# def update_bug_status(
#     bug_id: int,
#     payload: schemas.BugStatusUpdate,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
#     if not bug:
#         raise HTTPException(status_code=404, detail="Bug not found")

#     role = getattr(current_user.role, "value", current_user.role).lower()

#     if role == "developer":
#         if payload.status != "fixed":
#             raise HTTPException(status_code=403, detail="Developers can only mark bugs as fixed")
#         if bug.in_progress_by and bug.in_progress_by != current_user.id:
#             raise HTTPException(status_code=403, detail="Only the assigned developer can mark this bug as fixed")
#         if bug.status not in ["in_progress", "reopen", "open"]:
#             raise HTTPException(status_code=400, detail=f"Cannot mark '{bug.status}' as fixed")
#         bug.status = "fixed"
#         bug.resolved_by = current_user.id

#     elif role == "tester" or role == "admin" or role == "scrum_master":
#         if payload.status not in ["reopen", "verified"]:
#             raise HTTPException(status_code=403, detail="Testers can only reopen or verify bugs")
#         bug.status = payload.status
#         bug.board_status = "completed"

#         if payload.status == "verified":
#             bug.bug_closed_date = datetime.utcnow()
#             bug.updated_at = datetime.utcnow()  # 🔥 Update timestamp
#             # bug.in_progress_by = None
#             # bug.started_at = None

#     db.commit()
#     db.refresh(bug)

#     return {
#         "message": "Status updated successfully",
#         "bug_id": bug.id,
#         "new_status": bug.status,
#         "resolved_by": bug.resolved_by,
#     }


# @router.patch("/{bug_id}/dev-comment")
# def update_dev_comment(bug_id: int, payload: dict, db: Session = Depends(get_db)):
#     """
#     Allow developer to add or update their dev comment.
#     """
#     comment = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
#     if not comment:
#         raise HTTPException(status_code=404, detail="Bug not found")

#     dev_comment = payload.get("dev_comments", "").strip()
#     comment.dev_comments = dev_comment
#     comment.updated_at = datetime.utcnow()  # 🔥 Update timestamp
#     db.commit()
#     db.refresh(comment)
#     return {"message": "Developer comment updated successfully", "dev_comments": comment.dev_comments}


# @router.post("/{bug_id}/start")
# def start_bug(
#     bug_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """
#     Developer 'starts' a bug
#     """
#     bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
#     if not bug:
#         raise HTTPException(status_code=404, detail="Bug not found")

#     role = getattr(current_user.role, "value", current_user.role).lower()
#     if role != "developer":
#         raise HTTPException(status_code=403, detail="Only developers can start bugs")

#     if bug.status not in ["open", "reopen", "in_progress"]:
#         raise HTTPException(status_code=400, detail=f"Cannot start bug in '{bug.status}' state")

#     if bug.in_progress_by and bug.in_progress_by != current_user.id:
#         raise HTTPException(status_code=409, detail="Another developer is already working on this bug")

#     bug.status = "in_progress"
#     bug.started_at = bug.started_at or datetime.utcnow()

#     db.commit()
#     db.refresh(bug)

#     dev = db.query(models.User).filter(models.User.id == bug.in_progress_by).first()
#     return {
#         "message": "Bug started",
#         "bug_id": bug.id,
#         "status": bug.status,
#         "in_progress_by": bug.in_progress_by,
#         "in_progress_by_name": dev.name if dev else None
#     }


# @router.put("/{bug_id}")
# # @limiter.limit("10/minute")  # ✅ Rate limiting
# async def edit_bug(
#     request: Request,  # ✅ Add Request parameter
#     bug_id: int,
#     bug_title: str = Form(...),
#     module_name: str = Form(...),
#     steps_to_reproduce: str = Form(...),
#     actual_result: str = Form(...),
#     expected_result: str = Form(...),
#     severity: str = Form("medium"),
#     priority: str = Form("medium"),
#     attachment: Optional[UploadFile] = File(None),
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user),
# ):
#     """
#     Edit bug with SECURE file upload validation
#     """
#     print(f"✏️ Edit bug called for bug_id={bug_id} by user_id={current_user.id}")
#     bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
#     if not bug:
#         raise HTTPException(status_code=404, detail="Bug not found")

#     if current_user.role not in ["tester", "admin"]:
#         raise HTTPException(status_code=403, detail="Only testers/admins can edit bugs")

#     # ---- Handle optional screenshot ----
#     if attachment and attachment.filename:
#         print(f"📎 Processing attachment: {attachment.filename}")
#         # Validate image only if user attached one
#         await file_validator.validate_file(attachment)

#         safe_name = file_validator.sanitize_filename(attachment.filename)
#         # ext = Path(safe_name).suffix
#         ext = os.path.splitext(safe_name)[1]

#         # Delete old screenshot if exists
#         if bug.attachment_url:
#             old = bug.attachment_url.replace("/uploads/bugs/", "")
#             old_path = os.path.join(UPLOAD_DIR, old)
#             if os.path.exists(old_path):
#                 try:
#                     os.remove(old_path)
#                 except Exception:
#                     pass

#         # Save new file
#         new_filename = f"bug_{bug_id}_{datetime.now().timestamp()}{ext}"
#         file_path = os.path.join(UPLOAD_DIR, new_filename)

#         with open(file_path, "wb") as buffer:
#             shutil.copyfileobj(attachment.file, buffer)

#         bug.attachment_name = safe_name
#         bug.attachment_url = f"/uploads/bugs/{new_filename}"
#     print(f"✅ Attachment processed.")
#     bug.bug_title = bug_title
#     bug.module_name = module_name
#     bug.steps_to_reproduce = steps_to_reproduce
#     bug.actual_result = actual_result
#     bug.expected_result = expected_result
#     bug.severity = severity
#     bug.priority = priority
#     bug.updated_at = datetime.utcnow()
#     db.commit()
#     db.refresh(bug)

#     return {"message": "Bug updated successfully", "bug_id": bug.id}


# @router.delete("/{bug_id}")
# def delete_bug(
#     bug_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """
#     Delete bug and clean up associated files
#     """
#     bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
#     if not bug:
#         raise HTTPException(status_code=404, detail="Bug not found")

#     if current_user.role not in ["tester", "admin"]:
#         raise HTTPException(status_code=403, detail="Only testers/admins can delete bugs")

#     # 🔒 SECURITY: Delete associated file
#     if bug.attachment_url:
#         file_path = bug.attachment_url.replace("/uploads/bugs/", "")
#         full_file_path = os.path.join(UPLOAD_DIR, file_path)
#         if os.path.exists(full_file_path):
#             try:
#                 os.remove(full_file_path)
#             except Exception as e:
#                 print(f"Error deleting file: {e}")

#     db.delete(bug)
#     db.commit()
    
#     return {"message": "Bug deleted successfully", "bug_id": bug_id}


# @router.get("/{project_id}/available-bugs")
# def get_unassigned_project_bugs(
#     project_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user),
#     limit: int = Query(50),
#     page: int = Query(1)
# ):
#     """
#     Get all comment-based bugs for a given project that are NOT yet assigned to any sprint.
#     """
#     offset = (page - 1) * limit

#     query = (
#         db.query(models.Comment)
#         .filter(
#             models.Comment.project_id == project_id,
#             models.Comment.bug_title.isnot(None),
#             models.Comment.sprint_id.is_(None),
#             models.Comment.status == "open" ,  # 🔥 added condition here
#             models.Comment.board_status == "todo"   # 🔥 added condition here

#         )
#         .order_by(models.Comment.created_at.desc())
#     )

#     total = query.count()
#     comments = query.offset(offset).limit(limit).all()

#     if not comments:
#         return {"data": [], "total": 0, "message": "No available bugs for this project"}

#     result = []
#     for c in comments:
#         reporter = db.query(models.User).filter(models.User.id == c.reported_by).first()
#         assignee = (
#             db.query(models.User).filter(models.User.id == c.in_progress_by).first()
#             if c.in_progress_by else None
#         )

#         result.append({
#             "id": c.id,
#             "bug_title": c.bug_title,
#             "status": c.status,
#             "severity": c.severity,
#             "priority": c.priority,
#             "reported_by_name": reporter.name if reporter else None,
#             "in_progress_by": c.in_progress_by,
#             "in_progress_by_name": assignee.name if assignee else None,
#             "bug_reported_date": c.bug_reported_date,
#         })

#     return {
#         "data": result,
#         "total": total,
#         "page": page,
#         "limit": limit
#     }


# # 🆕 SECURE FILE DOWNLOAD ENDPOINT
# @router.get("/{bug_id}/attachment")
# async def download_bug_attachment(
#     bug_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """
#     Secure file download with authentication
#     """
#     bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
#     if not bug:
#         raise HTTPException(status_code=404, detail="Bug not found")
    
#     if not bug.attachment_url:
#         raise HTTPException(status_code=404, detail="No attachment found")
    
#     # Verify user has access to this project
#     project = db.query(models.Project).filter(models.Project.id == bug.project_id).first()
#     if not project:
#         raise HTTPException(status_code=404, detail="Project not found")
    
#     # Extract filename from URL
#     filename = bug.attachment_url.replace("/uploads/bugs/", "")
#     file_path = os.path.join(UPLOAD_DIR, filename)
    
#     # Prevent path traversal
#     if not os.path.exists(file_path) or ".." in filename:
#         raise HTTPException(status_code=404, detail="File not found")
    
#     return FileResponse(
#         path=file_path,
#         filename=bug.attachment_name,
#         media_type="application/octet-stream"
#     )


# routes/bugs.py

from zipfile import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, Request
from sqlalchemy.orm import Session
from typing import Optional
import models
import schemas
from app.database import get_db
from core.auth import get_current_user
from fastapi.responses import StreamingResponse, FileResponse
from io import BytesIO
import pandas as pd
from datetime import datetime
import os
import shutil
from sqlalchemy import or_, and_
from services.notification_helpers import (
    notify_bug_reported,
    get_scrum_master
)

from security.file_validator import file_validator
from security.rate_limiter import limiter  # ✅ Add this
from services import calendar_service
from datetime import timedelta

router = APIRouter(prefix="/bugs", tags=["Bugs"])

# File upload directory
UPLOAD_DIR = "uploads/bugs"
os.makedirs(UPLOAD_DIR, exist_ok=True)


# 🔥 1. CREATE BUG (with SECURE file upload)
@router.post("/")
@limiter.limit("10/minute")
async def create_bug(
    request: Request,
    project_id: int = Form(...),
    task_id: Optional[int] = Form(None),
    module_name: str = Form(...),
    bug_title: str = Form(...),
    steps_to_reproduce: str = Form(...),
    actual_result: str = Form(...),
    expected_result: str = Form(...),
    severity: str = Form("medium"),
    priority: str = Form("medium"),
    attachment: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Create a new bug report with optional file attachment
    🔒 SECURE: Validates file type, size, and content
    """
    
    # Verify project exists
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Handle file upload with SECURITY VALIDATION
    attachment_url = None
    attachment_name = None
    
    if attachment:
        await file_validator.validate_file(attachment)
        safe_base_filename = file_validator.sanitize_filename(attachment.filename)
        file_extension = os.path.splitext(safe_base_filename)[1]
        unique_filename = f"bug_{project_id}_{datetime.now().strftime('%Y%m%d%H%M%S')}_{current_user.id}{file_extension}"
        file_path = os.path.join(UPLOAD_DIR, unique_filename)
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(attachment.file, buffer)
        
        attachment_url = f"/uploads/bugs/{unique_filename}"
        attachment_name = safe_base_filename
    
    # Create bug
    bug = models.Comment(
        project_id=project_id,
        user_id=current_user.id,
        reported_by=current_user.id,
        bug_title=bug_title,
        module_name=module_name,
        steps_to_reproduce=steps_to_reproduce,
        actual_result=actual_result,
        expected_result=expected_result,
        severity=severity,
        priority=priority,
        status="open",
        attachment_url=attachment_url,
        attachment_name=attachment_name,
        bug_reported_date=datetime.utcnow()
    )
    
    db.add(bug)
    db.commit()
    
    # Send notifications
    try:
        scrum_master_ids = get_scrum_master(db, bug.project_id)
        notify_users = [
            uid for uid in (scrum_master_ids or [])
            if uid and uid != current_user.id
        ]

        if notify_users:
            await notify_bug_reported(db, bug, current_user, notify_users)
    except Exception as e:
        print(f"Error sending bug notification: {e}")
    
    db.refresh(bug)
    # Create calendar event for bug (non-blocking)
    try:
        start_dt = bug.bug_reported_date or datetime.utcnow()
        end_dt = start_dt + timedelta(days=1)
        payload = schemas.CalendarCreate(
            event_title=f"Bug: {bug.bug_title}",
            event_description=bug.actual_result or None,
            event_type=schemas.CalendarEventType.BUG,
            start_datetime=start_dt,
            end_datetime=end_dt,
            project_id=bug.project_id,
            sprint_id=getattr(bug, 'sprint_id', None),
            bug_id=bug.id,
            assigned_to=bug.in_progress_by,
        )
        calendar_service.create_event(db=db, current_user=current_user, payload=payload)
    except Exception as e:
        print(f"Warning: failed to create calendar event for bug {bug.id}: {e}")

    return {
        "id": bug.id,
        "message": "Bug created successfully",
        "bug_title": bug.bug_title,
        "priority": bug.priority,
        "attachment": bug.attachment_name
    }


@router.get("/")
def list_bugs(
    status: Optional[str] = None,
    role: Optional[str] = None,
    project_id: Optional[int] = None,
    page: int = Query(1),
    limit: int = Query(10),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    print(f"🔍 API called with: page={page}, limit={limit}, role={role}")
    
    query = (
        db.query(
            models.Comment,
            models.Project.title.label("project_name")
        )
        .select_from(models.Comment)
        .join(models.Project, models.Comment.project_id == models.Project.id)
        .filter(models.Comment.bug_title.isnot(None))
    )

    if project_id:
        query = query.filter(models.Comment.project_id == project_id)

    role_norm = getattr(current_user.role, "value", current_user.role).lower()

    if role == "developer":
        query = query.filter(
            or_(
                models.Comment.status.in_(["open", "reopen", "fixed","verified", "in_progress"]),
                and_(
                    models.Comment.status == "in_progress",
                    models.Comment.in_progress_by == current_user.id
                )
            )
        )
    elif role == "tester":
        query = query.filter(models.Comment.status.in_(["open", "reopen", "fixed", "verified","in_progress"]))
    elif status:
        query = query.filter(models.Comment.status == status)
    else:
        query = query.filter(models.Comment.status.in_(["open", "reopen", "fixed", "verified", "in_progress"]))

    total = query.count()
    offset = (page - 1) * limit
    print(f"📊 Total bugs: {total}, Offset: {offset}, Limit: {limit}")

    paginated = (
        query
        .order_by(
            models.Comment.updated_at.desc(),
            models.Comment.id.desc()
        )
        .offset(offset)
        .limit(limit)
        .all()
    )
    
    bug_ids = [comment.id for comment, _ in paginated]
    print(f"📦 Returning bug IDs: {bug_ids}")

    bugs_list = []
    for comment, project_name in paginated:
        task_name = None

        reporter = db.query(models.User).filter(models.User.id == comment.reported_by).first()
        resolver = db.query(models.User).filter(models.User.id == comment.resolved_by).first()
        assignee = db.query(models.User).filter(models.User.id == comment.in_progress_by).first() if comment.in_progress_by else None
        
        # 🆕 GET ASSIGNED BY USER
        assigned_by_user = db.query(models.User).filter(models.User.id == comment.reported_by).first() if comment.reported_by else None

        bugs_list.append({
            "id": comment.id,
            "project_name": project_name,
            "task_name": task_name,
            "module_name": comment.module_name or "",
            "bug_title": comment.bug_title,
            "steps_to_reproduce": comment.steps_to_reproduce,
            "actual_result": comment.actual_result,
            "expected_result": comment.expected_result,
            "status": comment.status,
            "severity": comment.severity,
            "priority": comment.priority,
            "reported_by_name": reporter.name if reporter else None,
            "resolved_by_name": resolver.name if resolver else None,
            "in_progress_by": comment.in_progress_by,
            "in_progress_by_name": assignee.name if assignee else None,
            # 🆕 ADD ASSIGNED BY FIELDS
            "assigned_by": comment.reported_by,
            "assigned_by_name": assigned_by_user.name if assigned_by_user else None,
            "bug_reported_date": comment.bug_reported_date,
            "bug_closed_date": comment.bug_closed_date,
            "dev_comments": comment.dev_comments,
            "attachment_name": comment.attachment_name,
            "attachment_url": comment.attachment_url,
            "created_at": comment.created_at,
            "updated_at": comment.updated_at
        })

    pages = (total + limit - 1) // limit
    print(f"📄 Response: page {page}/{pages}, returning {len(bugs_list)} bugs")

    return {
        "data": bugs_list,
        "total": total,
        "page": page,
        "limit": limit,
        "pages": pages,
    }

@router.get("/{bug_id}/comments")
def get_bug_comments(bug_id: int, db: Session = Depends(get_db)):
    """
    Get bug comments and details by bug ID
    Returns actual result, expected result, dev comments, and attachment URLs
    """
    comment = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Bug not found")
    
    attachment_urls = []
    if comment.attachment_url:
        urls = comment.attachment_url.split(',') if ',' in comment.attachment_url else [comment.attachment_url]
        attachment_urls = [url.strip() for url in urls if url.strip()]
    
    return {
        "id": comment.id,
        "actual_result": comment.actual_result,
        "expected_result": comment.expected_result,
        "dev_comments": comment.dev_comments,
        "attachment_urls": attachment_urls,
        "created_at": comment.created_at,
        "updated_at": comment.updated_at
    }

@router.get("/dashboard/stats")
def get_dashboard_bug_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Simple bug count for dashboard card
    """
    role_norm = getattr(current_user.role, "value", current_user.role).lower()
    
    base_query = db.query(models.Comment).filter(
        models.Comment.bug_title.isnot(None),
        models.Comment.board_status.in_(["todo", "in_progress"])
    )
    
    if role_norm == "developer":
        bugs_count = base_query.filter(
            models.Comment.in_progress_by == current_user.id
        ).count()
    else:
        bugs_count = base_query.count()
    
    return {
        "open_bugs": bugs_count
    }


@router.post("/upload-sheet")
@limiter.limit("3/minute")
async def upload_bug_sheet(
    request: Request,
    file: UploadFile = File(...),
    project_id: Optional[int] = Form(None),
    task_id: Optional[int] = Form(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Upload Excel/CSV file and insert bugs into comments table.
    """

    if current_user.role not in ["tester", "admin"]:
        raise HTTPException(status_code=403, detail="Only testers or admins can upload bug sheets")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".xlsx", ".xls", ".csv"]:
        raise HTTPException(status_code=400, detail="Only Excel or CSV files supported")

    temp_path = os.path.join(UPLOAD_DIR, f"temp_{datetime.now().timestamp()}{ext}")
    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        if ext == ".csv":
            sheets = {"SingleSheet": pd.read_csv(temp_path)}
        else:
            sheets = pd.read_excel(temp_path, sheet_name=None)
    except Exception as e:
        os.remove(temp_path)
        raise HTTPException(status_code=400, detail=f"Invalid file format: {str(e)}")

    allowed_sheets = [
        "Landing Page", "AI & ML", "Data Science", "Cybersecurity",
        "Data Steward", "Blockchain", "Data Analysis", "Software Testing", "Data Engineering"
    ]

    inserted = 0

    for sheet_name, df in sheets.items():
        if sheet_name not in allowed_sheets and len(sheets) > 1:
            continue

        df.columns = [c.strip().lower() for c in df.columns]
        print(f"Processing sheet: {sheet_name} with columns {df.columns.tolist()}")
        
        colmap = {
            "bug title": "Bug Title",
            "severity": "Severity",
            "steps to reproduce": "Steps to Reproduce",
            "expected result": "Expected Result",
            "actual result": "Actual Result",
            "dev status": "Dev Status",
            "comments from dev team": "Comments from Dev Team",
            "comments from dev": "Comments from Dev Team",
            "comments from dev team.": "Comments from Dev Team",
            "bug closed date": "Bug Closed Date",
            "bug closed date.": "Bug Closed Date",
            "bug closeddate": "Bug Closed Date",
            "bug reported date": "Bug Reported Date",
            "bug reported date.": "Bug Reported Date",
            "bug reporteddate": "Bug Reported Date",
        }

        df = df.rename(columns={k: v for k, v in colmap.items() if k in df.columns})
        print(f"After renaming, columns: {df.columns.tolist()}")
        
        required = ["Bug Title", "Steps to Reproduce", "Expected Result", "Actual Result", "Severity", "Dev Status"]
        missing = [c for c in required if c not in df.columns]
        if missing:
            print(f"⚠️ Skipping {sheet_name}: missing {missing}")
            continue

        print(f"✅ Processing {sheet_name}... columns normalized: {df.columns.tolist()}")

        for _, row in df.iterrows():
            dev_status = str(row.get("Dev Status", "")).strip().lower()
            comment_status = "fixed" if "closed" in dev_status else "open"

            dev_comments = str(row.get("Comments from Dev Team", "")).strip() or None

            def safe_parse_date(value):
                if pd.isna(value) or value == "":
                    return None
                try:
                    return pd.to_datetime(value)
                except Exception:
                    return None

            bug_closed_date = safe_parse_date(row.get("Bug Closed Date"))
            bug_reported_date = safe_parse_date(row.get("Bug Reported Date")) or datetime.utcnow()

            bug = models.Comment(
                project_id=project_id,
                user_id=current_user.id,
                reported_by=current_user.id,
                bug_title=row["Bug Title"],
                steps_to_reproduce=row["Steps to Reproduce"],
                expected_result=row["Expected Result"],
                actual_result=row["Actual Result"],
                severity=str(row.get("Severity", "medium")).lower(),
                priority=str(row.get("Priority", "medium")).lower(),
                status=comment_status,
                dev_comments=dev_comments,
                bug_closed_date=bug_closed_date,
                bug_reported_date=bug_reported_date,
            )
            db.add(bug)
            inserted += 1

    db.commit()
    os.remove(temp_path)

    return {"message": f"{inserted} bugs uploaded successfully", "count": inserted}


@router.get("/projects/{project_id}/summary")
def get_project_bug_summary(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Get bug counts for a specific project
    """
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    bugs = db.query(models.Comment).filter(
        models.Comment.project_id == project_id,
        models.Comment.bug_title.isnot(None)
    ).all()
    
    total = len(bugs)
    open_bugs = len([b for b in bugs if b.status == "open"])
    reopened_bugs = len([b for b in bugs if b.status == "reopen"])
    verified_bugs = len([b for b in bugs if b.status == "verified"])
    
    high_priority = len([b for b in bugs if b.priority == "high"])
    medium_priority = len([b for b in bugs if b.priority == "medium"])
    low_priority = len([b for b in bugs if b.priority == "low"])
    
    return {
        "project_id": project.id,
        "project_name": project.title,
        "total_bugs": total,
        "open_bugs": open_bugs,
        "reopened_bugs": reopened_bugs,
        "verified_bugs": verified_bugs,
        "high_priority": high_priority,
        "medium_priority": medium_priority,
        "low_priority": low_priority
    }


@router.get("/reports")
def get_bug_summary(db: Session = Depends(get_db)):
    """
    Returns project-wise bug summary counts
    """
    projects = db.query(models.Project).all()
    results = []

    for project in projects:
        bugs = (
            db.query(models.Comment)
            .filter(models.Comment.project_id == project.id)
            .filter(models.Comment.bug_title.isnot(None))
            .filter(models.Comment.status.in_(["open", "fixed", "reopen", "verified"]))
            .all()
        )

        total = len(bugs)
        open_bugs = len([b for b in bugs if b.status == "open"])
        fixed_bugs = len([b for b in bugs if b.status == "verified"])
        reopened_bugs = len([b for b in bugs if b.status == "reopen"])

        results.append({
            "project_id": project.id,
            "project_name": project.title,
            "total_bugs": total,
            "open_bugs": open_bugs,
            "fixed_bugs": fixed_bugs,
            "reopened_bugs": reopened_bugs
        })

    return results


@router.get("/reports/download/{project_id}")
def download_bug_report(
    project_id: int,
    status: Optional[str] = Query(None, description="Filter by bug status"),
    db: Session = Depends(get_db)
):
    """
    Generates Excel of bugs for a project with optional status filter
    """
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    query = (
        db.query(models.Comment)
        .filter(models.Comment.project_id == project_id)
        .filter(models.Comment.bug_title.isnot(None))
    )
    
    if status:
        query = query.filter(models.Comment.status == status)
    
    bugs = query.order_by(models.Comment.updated_at.desc()).all()

    if not bugs:
        status_msg = f" with status '{status}'" if status else ""
        raise HTTPException(
            status_code=404, 
            detail=f"No bugs found for this project{status_msg}"
        )

    data = []
    for comment in bugs:
        reporter_name = ""
        if comment.reported_by:
            reporter = db.query(models.User).filter(models.User.id == comment.reported_by).first()
            reporter_name = reporter.name if reporter else ""
        
        resolver_name = ""
        if comment.resolved_by:
            resolver = db.query(models.User).filter(models.User.id == comment.resolved_by).first()
            resolver_name = resolver.name if resolver else ""
        
        assignee_name = ""
        if comment.in_progress_by:
            assignee = db.query(models.User).filter(models.User.id == comment.in_progress_by).first()
            assignee_name = assignee.name if assignee else ""
        
        # 🆕 GET ASSIGNED BY NAME
        assigned_by_name = ""
        if comment.assigned_by:
            assigned_by = db.query(models.User).filter(models.User.id == comment.assigned_by).first()
            assigned_by_name = assigned_by.name if assigned_by else ""
        
        data.append({
            "Bug ID": comment.id,
            "Bug Title": comment.bug_title,
            "Module Name": comment.module_name or "",
            "Steps to Reproduce": comment.steps_to_reproduce or "",
            "Actual Result": comment.actual_result or "",
            "Expected Result": comment.expected_result or "",
            "Reported By": reporter_name,
            "Assigned To": assignee_name,
            "Assigned By": assigned_by_name,  # 🆕 ADD TO EXCEL
            "Resolved By": resolver_name,
            "Status": comment.status or "",
            "Severity": comment.severity or "",
            "Priority": comment.priority or "",
            "Bug Reported Date": comment.bug_reported_date.strftime("%Y-%m-%d") if comment.bug_reported_date else "",
            "Bug Closed Date": comment.bug_closed_date.strftime("%Y-%m-%d") if comment.bug_closed_date else "",
            "Retest Result": comment.retest_result or "",
            "Dev Status": comment.dev_status or "",
            "Dev Comments": comment.dev_comments or "",
            "Estimated Fix Date": comment.estimated_fix_date.strftime("%Y-%m-%d") if comment.estimated_fix_date else "",
            "Deployment Date": comment.deployment_date.strftime("%Y-%m-%d") if comment.deployment_date else "",
            "Retest Date": comment.retest_date.strftime("%Y-%m-%d") if comment.retest_date else "",
        })

    df = pd.DataFrame(data)
    output = BytesIO()
    
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Bug Report')
        
        workbook = writer.book
        worksheet = writer.sheets['Bug Report']
        
        from openpyxl.styles import Font, PatternFill, Alignment
        
        header_fill = PatternFill(start_color="FF3C1F", end_color="FF3C1F", fill_type="solid")
        header_font = Font(bold=True, color="FFFFFF", size=11)
        
        for cell in worksheet[1]:
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="center", vertical="center")
        
        for column in worksheet.columns:
            max_length = 0
            column_letter = column[0].column_letter
            for cell in column:
                try:
                    if len(str(cell.value)) > max_length:
                        max_length = len(str(cell.value))
                except:
                    pass
            adjusted_width = min(max_length + 2, 50)
            worksheet.column_dimensions[column_letter].width = adjusted_width
        
        worksheet.freeze_panes = 'A2'
    
    output.seek(0)

    status_suffix = f"_{status}" if status else "_all"
    filename = f"{project.title.replace(' ', '_')}{status_suffix}_Bug_Report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers
    )

@router.put("/{bug_id}/status")
def update_bug_status(
    bug_id: int,
    payload: schemas.BugStatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=404, detail="Bug not found")

    role = getattr(current_user.role, "value", current_user.role).lower()

    if role == "developer":
        if payload.status != "fixed":
            raise HTTPException(status_code=403, detail="Developers can only mark bugs as fixed")
        if bug.in_progress_by and bug.in_progress_by != current_user.id:
            raise HTTPException(status_code=403, detail="Only the assigned developer can mark this bug as fixed")
        if bug.status not in ["in_progress", "reopen", "open"]:
            raise HTTPException(status_code=400, detail=f"Cannot mark '{bug.status}' as fixed")
        bug.status = "fixed"
        bug.resolved_by = current_user.id

    elif role == "tester" or role == "admin" or role == "scrum_master":
        if payload.status not in ["reopen", "verified"]:
            raise HTTPException(status_code=403, detail="Testers can only reopen or verify bugs")
        bug.status = payload.status
        bug.board_status = "completed"

        if payload.status == "verified":
            bug.bug_closed_date = datetime.utcnow()
            bug.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(bug)

    return {
        "message": "Status updated successfully",
        "bug_id": bug.id,
        "new_status": bug.status,
        "resolved_by": bug.resolved_by,
    }


@router.patch("/{bug_id}/dev-comment")
def update_dev_comment(bug_id: int, payload: dict, db: Session = Depends(get_db)):
    """
    Allow developer to add or update their dev comment.
    """
    comment = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Bug not found")

    dev_comment = payload.get("dev_comments", "").strip()
    comment.dev_comments = dev_comment
    comment.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(comment)
    return {"message": "Developer comment updated successfully", "dev_comments": comment.dev_comments}


@router.post("/{bug_id}/start")
def start_bug(
    bug_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Developer 'starts' a bug
    """
    bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=404, detail="Bug not found")

    role = getattr(current_user.role, "value", current_user.role).lower()
    if role != "developer":
        raise HTTPException(status_code=403, detail="Only developers can start bugs")

    if bug.status not in ["open", "reopen", "in_progress"]:
        raise HTTPException(status_code=400, detail=f"Cannot start bug in '{bug.status}' state")

    if bug.in_progress_by and bug.in_progress_by != current_user.id:
        raise HTTPException(status_code=409, detail="Another developer is already working on this bug")

    bug.status = "in_progress"
    bug.started_at = bug.started_at or datetime.utcnow()

    db.commit()
    db.refresh(bug)

    dev = db.query(models.User).filter(models.User.id == bug.in_progress_by).first()
    return {
        "message": "Bug started",
        "bug_id": bug.id,
        "status": bug.status,
        "in_progress_by": bug.in_progress_by,
        "in_progress_by_name": dev.name if dev else None
    }


@router.put("/{bug_id}")
async def edit_bug(
    request: Request,
    bug_id: int,
    bug_title: str = Form(...),
    module_name: str = Form(...),
    steps_to_reproduce: str = Form(...),
    actual_result: str = Form(...),
    expected_result: str = Form(...),
    severity: str = Form("medium"),
    priority: str = Form("medium"),
    attachment: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Edit bug with SECURE file upload validation
    """
    print(f"✏️ Edit bug called for bug_id={bug_id} by user_id={current_user.id}")
    bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=404, detail="Bug not found")

    if current_user.role not in ["tester", "admin"]:
        raise HTTPException(status_code=403, detail="Only testers/admins can edit bugs")

    if attachment and attachment.filename:
        print(f"📎 Processing attachment: {attachment.filename}")
        await file_validator.validate_file(attachment)

        safe_name = file_validator.sanitize_filename(attachment.filename)
        ext = os.path.splitext(safe_name)[1]

        if bug.attachment_url:
            old = bug.attachment_url.replace("/uploads/bugs/", "")
            old_path = os.path.join(UPLOAD_DIR, old)
            if os.path.exists(old_path):
                try:
                    os.remove(old_path)
                except Exception:
                    pass

        new_filename = f"bug_{bug_id}_{datetime.now().timestamp()}{ext}"
        file_path = os.path.join(UPLOAD_DIR, new_filename)

        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(attachment.file, buffer)

        bug.attachment_name = safe_name
        bug.attachment_url = f"/uploads/bugs/{new_filename}"
    
    print(f"✅ Attachment processed.")
    bug.bug_title = bug_title
    bug.module_name = module_name
    bug.steps_to_reproduce = steps_to_reproduce
    bug.actual_result = actual_result
    bug.expected_result = expected_result
    bug.severity = severity
    bug.priority = priority
    bug.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(bug)

    # Sync calendar event for this bug (non-blocking)
    try:
        cal_event = db.query(models.CalendarAvarta).filter(models.CalendarAvarta.bug_id == bug.id).first()
        if cal_event:
            update_payload = schemas.CalendarUpdate(
                event_title=f"Bug: {bug.bug_title}",
                event_description=bug.actual_result or None,
                start_datetime=bug.bug_reported_date or datetime.utcnow(),
                end_datetime=(bug.bug_reported_date or datetime.utcnow()) + timedelta(days=1),
                status=schemas.CalendarStatus.COMPLETED if bug.status in ["fixed", "verified"] else schemas.CalendarStatus.SCHEDULED,
            )
            calendar_service.update_event(db, cal_event.calendar_id, update_payload)
        else:
            payload = schemas.CalendarCreate(
                event_title=f"Bug: {bug.bug_title}",
                event_description=bug.actual_result or None,
                event_type=schemas.CalendarEventType.BUG,
                start_datetime=bug.bug_reported_date or datetime.utcnow(),
                end_datetime=(bug.bug_reported_date or datetime.utcnow()) + timedelta(days=1),
                project_id=bug.project_id,
                sprint_id=getattr(bug, 'sprint_id', None),
                bug_id=bug.id,
                assigned_to=bug.in_progress_by,
            )
            calendar_service.create_event(db=db, current_user=current_user, payload=payload)
    except Exception as e:
        print(f"Warning: calendar sync failed for bug {bug.id}: {e}")

    return {"message": "Bug updated successfully", "bug_id": bug.id}


@router.delete("/{bug_id}")
def delete_bug(
    bug_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Delete bug and clean up associated files
    """
    bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=404, detail="Bug not found")

    if current_user.role not in ["tester", "admin"]:
        raise HTTPException(status_code=403, detail="Only testers/admins can delete bugs")

    if bug.attachment_url:
        file_path = bug.attachment_url.replace("/uploads/bugs/", "")
        full_file_path = os.path.join(UPLOAD_DIR, file_path)
        if os.path.exists(full_file_path):
            try:
                os.remove(full_file_path)
            except Exception as e:
                print(f"Error deleting file: {e}")

    db.delete(bug)
    db.commit()
    # Delete any calendar events linked to this bug (non-blocking)
    try:
        cal_event = db.query(models.CalendarAvarta).filter(models.CalendarAvarta.bug_id == bug_id).first()
        if cal_event:
            calendar_service.delete_event(db, cal_event.calendar_id)
    except Exception as e:
        print(f"Warning: failed to delete calendar event for bug {bug_id}: {e}")

    return {"message": "Bug deleted successfully", "bug_id": bug_id}


@router.get("/{project_id}/available-bugs")
def get_unassigned_project_bugs(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
    limit: int = Query(50),
    page: int = Query(1)
):
    """
    Get all comment-based bugs for a given project that are NOT yet assigned to any sprint.
    """
    offset = (page - 1) * limit

    query = (
        db.query(models.Comment)
        .filter(
            models.Comment.project_id == project_id,
            models.Comment.bug_title.isnot(None),
            models.Comment.sprint_id.is_(None),
            models.Comment.status == "open",
            models.Comment.board_status == "todo"
        )
        .order_by(models.Comment.created_at.desc())
    )

    total = query.count()
    comments = query.offset(offset).limit(limit).all()

    if not comments:
        return {"data": [], "total": 0, "message": "No available bugs for this project"}

    result = []
    for c in comments:
        reporter = db.query(models.User).filter(models.User.id == c.reported_by).first()
        assignee = (
            db.query(models.User).filter(models.User.id == c.in_progress_by).first()
            if c.in_progress_by else None
        )

        result.append({
            "id": c.id,
            "bug_title": c.bug_title,
            "status": c.status,
            "severity": c.severity,
            "priority": c.priority,
            "reported_by_name": reporter.name if reporter else None,
            "in_progress_by": c.in_progress_by,
            "in_progress_by_name": assignee.name if assignee else None,
            "bug_reported_date": c.bug_reported_date,
        })

    return {
        "data": result,
        "total": total,
        "page": page,
        "limit": limit
    }


@router.get("/{bug_id}/attachment")
async def download_bug_attachment(
    bug_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Secure file download with authentication
    """
    bug = db.query(models.Comment).filter(models.Comment.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=404, detail="Bug not found")
    
    if not bug.attachment_url:
        raise HTTPException(status_code=404, detail="No attachment found")
    
    project = db.query(models.Project).filter(models.Project.id == bug.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    filename = bug.attachment_url.replace("/uploads/bugs/", "")
    file_path = os.path.join(UPLOAD_DIR, filename)
    
    if not os.path.exists(file_path) or ".." in filename:
        raise HTTPException(status_code=404, detail="File not found")
    
    return FileResponse(
        path=file_path,
        filename=bug.attachment_name,
        media_type="application/octet-stream"
    )