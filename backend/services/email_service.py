# services/email_service.py
import smtplib
from email.message import EmailMessage
from typing import Optional
import os
from dotenv import load_dotenv

load_dotenv()

class EmailService:
    SMTP_HOST = os.getenv("SMTP_HOST", "smtp.office365.com")
    SMTP_PORT = int(os.getenv("SMTP_PORT", 587))
    SMTP_MAIL = os.getenv("SMTP_MAIL")
    EMAIL_HOST_PASSWORD = os.getenv("EMAIL_HOST_PASSWORD")
    
    @staticmethod
    def send_email(
        subject: str,
        body: str,
        to_email: str,
        html_body: Optional[str] = None
    ) -> bool:
        """
        Send email using Office365 SMTP with STARTTLS.
        
        Args:
            subject: Email subject line
            body: Plain text email body
            to_email: Recipient email address
            html_body: Optional HTML version of email body
            
        Returns:
            bool: True if email sent successfully, False otherwise
        """
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = EmailService.SMTP_MAIL
            msg["To"] = to_email
            
            # Set plain text content
            msg.set_content(body)
            
            # Add HTML version if provided
            if html_body:
                msg.add_alternative(html_body, subtype='html')
            
            # Send email
            with smtplib.SMTP(EmailService.SMTP_HOST, EmailService.SMTP_PORT) as server:
                server.ehlo()
                server.starttls()
                server.ehlo()
                server.login(EmailService.SMTP_MAIL, EmailService.EMAIL_HOST_PASSWORD)
                server.send_message(msg)
            
            print(f"✓ Email sent successfully to {to_email}")
            return True
            
        except smtplib.SMTPAuthenticationError as e:
            print(f"✗ Authentication failed: {e}")
            return False
        except Exception as e:
            print(f"✗ Error sending email: {e}")
            return False