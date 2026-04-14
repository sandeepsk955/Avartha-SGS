# services/email_templates.py
from typing import Dict, Any

class EmailTemplates:
    
    @staticmethod
    def user_story_created(data: Dict[str, Any]) -> tuple[str, str]:
        """
        Email template for new user story creation.
        Returns: (plain_text_body, html_body)
        """
        subject = f"📝 New User Story Needs Approval: {data['story_title']}"
        
        plain_text = f"""
Hello {data['po_name']},

A new user story has been created and requires your approval:

Title: {data['story_title']}
Project: {data['project_name']}
Created By: {data['creator_name']}
Priority: {data['priority']}
Story Points: {data['story_points']}

Description:
{data['description']}

Please review and approve/reject this user story in the system.

View Details: {data['story_url']}

Best regards,
Project Management System
        """
        
        html_body = f"""
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #4CAF50; color: white; padding: 20px; border-radius: 5px; }}
        .content {{ background-color: #f9f9f9; padding: 20px; margin-top: 20px; border-radius: 5px; }}
        .detail {{ margin: 10px 0; }}
        .label {{ font-weight: bold; color: #555; }}
        .button {{ 
            display: inline-block; 
            padding: 12px 24px; 
            margin: 20px 0; 
            background-color: #4CAF50; 
            color: white; 
            text-decoration: none; 
            border-radius: 5px; 
        }}
        .footer {{ margin-top: 20px; font-size: 12px; color: #888; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>📝 New User Story Needs Approval</h2>
        </div>
        
        <div class="content">
            <p>Hello <strong>{data['po_name']}</strong>,</p>
            
            <p>A new user story has been created and requires your approval:</p>
            
            <div class="detail">
                <span class="label">Title:</span> {data['story_title']}
            </div>
            <div class="detail">
                <span class="label">Project:</span> {data['project_name']}
            </div>
            <div class="detail">
                <span class="label">Created By:</span> {data['creator_name']}
            </div>
            <div class="detail">
                <span class="label">Priority:</span> {data['priority']}
            </div>
            <div class="detail">
                <span class="label">Story Points:</span> {data['story_points']}
            </div>
            
            <div class="detail" style="margin-top: 20px;">
                <span class="label">Description:</span>
                <p>{data['description']}</p>
            </div>
            
            <a href="{data['story_url']}" class="button">View & Review Story</a>
        </div>
        
        <div class="footer">
            <p>This is an automated notification from your Project Management System.</p>
        </div>
    </div>
</body>
</html>
        """
        
        return subject, plain_text, html_body
    
    @staticmethod
    def user_story_approved(data: Dict[str, Any]) -> tuple[str, str]:
        """Email template for user story approval."""
        subject = f"✅ User Story Approved: {data['story_title']}"
        
        plain_text = f"""
Hello {data['recipient_name']},

Good news! A user story has been approved:

Title: {data['story_title']}
Project: {data['project_name']}
Approved By: {data['approver_name']}

This user story is now ready for sprint planning.

View Details: {data['story_url']}

Best regards,
Project Management System
        """
        
        html_body = f"""
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #4CAF50; color: white; padding: 20px; border-radius: 5px; }}
        .content {{ background-color: #f9f9f9; padding: 20px; margin-top: 20px; border-radius: 5px; }}
        .success {{ color: #4CAF50; font-weight: bold; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>✅ User Story Approved</h2>
        </div>
        
        <div class="content">
            <p>Hello <strong>{data['recipient_name']}</strong>,</p>
            
            <p class="success">Good news! A user story has been approved:</p>
            
            <p><strong>Title:</strong> {data['story_title']}</p>
            <p><strong>Project:</strong> {data['project_name']}</p>
            <p><strong>Approved By:</strong> {data['approver_name']}</p>
            
            <p>This user story is now ready for sprint planning.</p>
            
            <a href="{data['story_url']}" style="display: inline-block; padding: 12px 24px; margin: 20px 0; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px;">
                View Details
            </a>
        </div>
    </div>
</body>
</html>
        """
        
        return subject, plain_text, html_body
    
    @staticmethod
    def user_story_rejected(data: Dict[str, Any]) -> tuple[str, str]:
        """Email template for user story rejection."""
        subject = f"❌ User Story Rejected: {data['story_title']}"
        
        plain_text = f"""
Hello {data['recipient_name']},

A user story has been rejected:

Title: {data['story_title']}
Project: {data['project_name']}
Rejected By: {data['rejector_name']}

Reason for Rejection:
{data['rejection_reason']}

Please review the feedback and make necessary changes before resubmitting.

View Details: {data['story_url']}

Best regards,
Project Management System
        """
        
        html_body = f"""
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #f44336; color: white; padding: 20px; border-radius: 5px; }}
        .content {{ background-color: #f9f9f9; padding: 20px; margin-top: 20px; border-radius: 5px; }}
        .rejection-reason {{ background-color: #ffebee; padding: 15px; border-left: 4px solid #f44336; margin: 15px 0; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>❌ User Story Rejected</h2>
        </div>
        
        <div class="content">
            <p>Hello <strong>{data['recipient_name']}</strong>,</p>
            
            <p>A user story has been rejected:</p>
            
            <p><strong>Title:</strong> {data['story_title']}</p>
            <p><strong>Project:</strong> {data['project_name']}</p>
            <p><strong>Rejected By:</strong> {data['rejector_name']}</p>
            
            <div class="rejection-reason">
                <strong>Reason for Rejection:</strong>
                <p>{data['rejection_reason']}</p>
            </div>
            
            <p>Please review the feedback and make necessary changes before resubmitting.</p>
            
            <a href="{data['story_url']}" style="display: inline-block; padding: 12px 24px; margin: 20px 0; background-color: #f44336; color: white; text-decoration: none; border-radius: 5px;">
                View Details
            </a>
        </div>
    </div>
</body>
</html>
        """
        
        return subject, plain_text, html_body\
        
    @staticmethod
    def task_in_production(data: Dict[str, Any]) -> tuple[str, str]:
        """Email template for task deployed to production."""
        subject = f"🚀 Task Deployed to Production: {data['task_title']}"
        
        plain_text = f"""
    Hello {data['recipient_name']},

    Great news! A task has been deployed to production:

    Title: {data['task_title']}
    Project: {data['project_name']}
    Sprint: {data['sprint_name']}
    Deployed By: {data['deployer_name']}

    The feature is now live for users!

    View Details: {data['task_url']}

    Best regards,
    Project Management System
        """
        
        html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background-color: #10b981; color: white; padding: 20px; border-radius: 5px; }}
            .content {{ background-color: #f9f9f9; padding: 20px; margin-top: 20px; border-radius: 5px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h2>🚀 Task Deployed to Production</h2>
            </div>
            
            <div class="content">
                <p>Hello <strong>{data['recipient_name']}</strong>,</p>
                
                <p style="color: #10b981; font-weight: bold;">Great news! A task has been deployed to production:</p>
                
                <p><strong>Title:</strong> {data['task_title']}</p>
                <p><strong>Project:</strong> {data['project_name']}</p>
                <p><strong>Sprint:</strong> {data['sprint_name']}</p>
                <p><strong>Deployed By:</strong> {data['deployer_name']}</p>
                
                <p>The feature is now live for users!</p>
                
                <a href="{data['task_url']}" style="display: inline-block; padding: 12px 24px; margin: 20px 0; background-color: #10b981; color: white; text-decoration: none; border-radius: 5px;">
                    View Details
                </a>
            </div>
        </div>
    </body>
    </html>
        """
        
        return subject, plain_text, html_body
       

    @staticmethod
    def welcome_user(data: dict) -> tuple:
        """
        Welcome email when a new user is registered
        
        data = {
            'user_name': 'John Doe',
            'email': 'john.doe@company.com',
            'password': 'John@123',
            'login_url': 'https://yourapp.com/login',
            'role': 'developer'
        }
        """
        subject = "Welcome to the Team - Your Account Details"
        
        plain_text = f"""
    Hello {data['user_name']},

    Welcome to our project management system! Your account has been successfully created.

    Your login credentials:
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    📧 Email: {data['email']}
    🔑 Password: {data['password']}
    👤 Role: {data['role'].upper()}
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    IMPORTANT SECURITY NOTICE:
    ⚠️  Please change your password after your first login for security purposes.

    You can log in here: {data['login_url']}

    
    If you have any questions or need assistance, please contact your project administrator.

    Best regards,
    The Project Management Team

    ---
    This is an automated message. Please do not reply to this email.
        """
        
        html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            body {{
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                line-height: 1.6;
                color: #333333;
                margin: 0;
                padding: 0;
                background-color: #f5f5f5;
            }}
            .email-container {{
                max-width: 600px;
                margin: 20px auto;
                background-color: #ffffff;
                border-radius: 12px;
                overflow: hidden;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }}
            .header {{
                background: linear-gradient(135deg, #FF3C1F 0%, #E63516 100%);
                padding: 40px 30px;
                text-align: center;
            }}
            .header h1 {{
                color: #ffffff;
                margin: 0;
                font-size: 28px;
                font-weight: 700;
            }}
            .header p {{
                color: rgba(255, 255, 255, 0.9);
                margin: 10px 0 0 0;
                font-size: 16px;
            }}
            .content {{
                padding: 40px 30px;
            }}
            .greeting {{
                font-size: 18px;
                color: #1f2937;
                margin-bottom: 20px;
            }}
            .credentials-box {{
                background: linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%);
                border: 2px solid #e5e7eb;
                border-radius: 10px;
                padding: 25px;
                margin: 25px 0;
            }}
            .credentials-box h2 {{
                color: #FF3C1F;
                margin: 0 0 20px 0;
                font-size: 20px;
                text-align: center;
            }}
            .credential-item {{
                display: flex;
                align-items: center;
                padding: 12px;
                margin: 10px 0;
                background: #ffffff;
                border-radius: 8px;
                border-left: 4px solid #FF3C1F;
            }}
            .credential-icon {{
                font-size: 20px;
                margin-right: 12px;
            }}
            .credential-label {{
                font-weight: 600;
                color: #6b7280;
                margin-right: 8px;
                min-width: 80px;
            }}
            .credential-value {{
                color: #1f2937;
                font-family: 'Courier New', monospace;
                font-weight: 600;
                font-size: 15px;
            }}
            .password-value {{
                color: #FF3C1F;
                font-size: 18px;
                letter-spacing: 1px;
            }}
            .warning-box {{
                background-color: #fef3c7;
                border: 2px solid #fbbf24;
                border-radius: 8px;
                padding: 15px;
                margin: 20px 0;
                display: flex;
                align-items: flex-start;
            }}
            .warning-icon {{
                font-size: 24px;
                margin-right: 12px;
                margin-top: 2px;
            }}
            .warning-text {{
                color: #92400e;
                font-size: 14px;
                line-height: 1.5;
            }}
            .warning-text strong {{
                color: #78350f;
                display: block;
                margin-bottom: 5px;
            }}
            .steps-section {{
                margin: 30px 0;
            }}
            .steps-section h3 {{
                color: #1f2937;
                font-size: 18px;
                margin-bottom: 15px;
            }}
            .step-item {{
                display: flex;
                align-items: flex-start;
                margin: 12px 0;
            }}
            .step-number {{
                background: #FF3C1F;
                color: white;
                width: 28px;
                height: 28px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: 700;
                font-size: 14px;
                margin-right: 12px;
                flex-shrink: 0;
            }}
            .step-text {{
                color: #4b5563;
                padding-top: 4px;
            }}
            .button {{
                display: inline-block;
                background: linear-gradient(135deg, #FF3C1F 0%, #E63516 100%);
                color: #ffffff;
                text-decoration: none;
                padding: 14px 32px;
                border-radius: 8px;
                font-weight: 600;
                font-size: 16px;
                margin: 25px 0;
                text-align: center;
                box-shadow: 0 4px 6px rgba(255, 60, 31, 0.3);
                transition: all 0.3s ease;
            }}
            .button:hover {{
                background: linear-gradient(135deg, #E63516 0%, #D42E0F 100%);
                box-shadow: 0 6px 8px rgba(255, 60, 31, 0.4);
            }}
            .footer {{
                background-color: #f9fafb;
                padding: 25px 30px;
                text-align: center;
                border-top: 1px solid #e5e7eb;
            }}
            .footer p {{
                color: #6b7280;
                font-size: 13px;
                margin: 5px 0;
            }}
            .divider {{
                height: 1px;
                background: linear-gradient(to right, transparent, #e5e7eb, transparent);
                margin: 25px 0;
            }}
        </style>
    </head>
    <body>
        <div class="email-container">
            <div class="header">
                <h1>🎉 Welcome Aboard!</h1>
                <p>Your account is ready to go</p>
            </div>
            
            <div class="content">
                <div class="greeting">
                    Hello <strong>{data['user_name']}</strong>,
                </div>
                
                <p style="color: #4b5563; margin-bottom: 25px;">
                    Welcome to our project management system! Your account has been successfully created, 
                    and you're all set to start collaborating with your team.
                </p>
                
                <div class="credentials-box">
                    <h2>📋 Your Login Credentials</h2>
                    
                    <div class="credential-item">
                        <span class="credential-icon">📧</span>
                        <span class="credential-label">Email:</span>
                        <span class="credential-value">{data['email']}</span>
                    </div>
                    
                    <div class="credential-item">
                        <span class="credential-icon">🔑</span>
                        <span class="credential-label">Password:</span>
                        <span class="credential-value password-value">{data['password']}</span>
                    </div>
                    
                    <div class="credential-item">
                        <span class="credential-icon">👤</span>
                        <span class="credential-label">Role:</span>
                        <span class="credential-value">{data['role'].upper()}</span>
                    </div>
                   
                </div>
                    
                
                
                <p style="color: #22c55e; font-size: 14px; margin-top: 30px;">
                    <a href="{data['login_url']}" class="button">
                        You can log in here: 🚀 Log In Now
                    </a>
                </p>
            </div>
            
            <div class="footer">
                <p><strong>Best regards,</strong></p>
                <p>The Project Management Hub Team</p>
                <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #e5e7eb;">
                    <p style="font-size: 12px; color: #9ca3af;">
                        This is an automated message. Please do not reply to this email.
                    </p>
                </p>
            </div>
        </div>
    </body>
    </html>
        """
        
        return subject, plain_text, html_body