# SpeakCircle — Open & Scheduled Events Platform

A friendly, real-time audio & video community platform with:
- **Open Events & Scheduled Events** (scheduled events open automatically at their start time even if the host isn't present; empty open events auto-close after 10 minutes with a notification to the host)
- **Dedicated In-Room Speak Request Bell (`🔔`)** for hosts/moderators + Main Notifications Bell (`🔔`)
- **Gmail Registration with 5-Digit Verification Code**
- **Centered Welcome Notice, Website Rules & Simple Onboarding Quiz** (editable from the Admin Panel!)
- **Member Profiles & Public User Pages (`#/u/username`)** with unique usernames, custom profile photos, and bios
- **Full-Control Admin Panel** + **Google Drive (4 TB) Backup & Restore** + **PostgreSQL Persistence**
- **Light & Dark Themes**

## Optional Render Environment Variables

Add any of these in your Render service's **Environment** tab:

| Variable | Purpose |
| --- | --- |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Guarantees your Admin account exists after every deploy |
| `SMTP_USER`, `SMTP_PASS` | Your Gmail address + 16-char Gmail App Password to email real 5-digit verification codes |
| `GDRIVE_CLIENT_ID`, `GDRIVE_CLIENT_SECRET`, `GDRIVE_REFRESH_TOKEN`, `GDRIVE_FOLDER_ID` | Automatic & on-demand backups to your 4 TB Google Drive |
| `DATABASE_URL` | Optional free PostgreSQL URL (e.g. Neon or Supabase) for permanent live storage |
