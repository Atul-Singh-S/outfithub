"""Sends emails through Gmail SMTP using an App Password.
If Gmail isn't configured, the reset link is printed in the server terminal (dev mode)."""
import asyncio
import html
import os
import smtplib
import ssl
from email.message import EmailMessage


def _ssl_context() -> ssl.SSLContext:
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context()


def _send(to: str, subject: str, text: str, html_body: str) -> None:
    user = os.environ["GMAIL_USER"]
    password = os.environ["GMAIL_APP_PASSWORD"].replace(" ", "")
    msg = EmailMessage()
    msg["From"] = f"OutfitHub <{user}>"
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(text)
    msg.add_alternative(html_body, subtype="html")
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, context=_ssl_context(), timeout=15) as server:
        server.login(user, password)
        server.send_message(msg)


async def send_reset_email(to: str, name: str, link: str) -> None:
    if not (os.getenv("GMAIL_USER") and os.getenv("GMAIL_APP_PASSWORD")):
        print(f"[DEV] Gmail is not configured. Password reset link for {to}:\n{link}")
        return

    first = html.escape(name.split()[0]) if name else "there"
    text = (
        f"Hi {name.split()[0] if name else 'there'},\n\n"
        f"Use this link to choose a new OutfitHub password (valid for 30 minutes):\n{link}\n\n"
        "If you didn't ask for this, you can ignore this email. Your password won't change."
    )
    body = f"""
    <div style="font-family:Georgia,serif;max-width:480px;margin:auto;padding:24px;color:#1f1b16">
      <h2 style="letter-spacing:3px">OUTFITHUB</h2>
      <p>Hi {first},</p>
      <p>Use the button below to choose a new password. The link works for 30 minutes.</p>
      <p><a href="{html.escape(link)}" style="display:inline-block;background:#1f1b16;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none">Reset password</a></p>
      <p style="color:#7a7064;font-size:13px">If you didn't ask for this, ignore this email. Your password won't change.</p>
    </div>"""
    await asyncio.to_thread(_send, to, "Reset your OutfitHub password", text, body)
