# Gather & Build

A real-time community collaboration, chat, and audio/video meetings platform built with Node.js, Express, WebSockets, WebRTC, and PostgreSQL.

## Core Features
- **Strict Language Sections (9 Languages):** English, Uzbek, Russian, Chinese, Turkish, Spanish, French, German, and Arabic (with automatic UI localization and profile-only language switching).
- **Focused Interest Communities (1 Community per Member):** Community creation, applicant-to-leader intro chat & member approval, persistent text/image/file chat, daily meeting streaks, and community goals.
- **Live & Scheduled Voice/Video Meetings:** WebRTC audio/video stage, dedicated in-room Speak Request Bell (`🔔`), automatic scheduled room opening, and 10-minute empty-room auto-close with leader notifications.
- **Community Posts & Leader-to-Leader Collaboration:** Leaders publish updates and connect privately with fellow community leaders.
- **Gmail 5-Digit Verification & Rules Quiz:** Unique `@username` + `@gmail.com` verification (supports Google Apps Script HTTPS Gmail Bridge, Brevo HTTPS API, Resend HTTPS API, and SMTP) followed by the community rules & 5-question onboarding quiz.
- **Full-Control Admin Panel (`#/admin`):** Live user & community moderation, rules/quiz editor, email provider configuration, PostgreSQL persistence, 10-minute keep-alive ping, and Google Drive / JSON backup & restore.

## Environment Variables
| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string for permanent storage |
| `GMAIL_BRIDGE_URL` | Free Google Apps Script HTTPS Web App URL to send 5-digit codes from your Gmail to any `@gmail.com` user |
| `BREVO_API_KEY` | Brevo HTTPS API key (300 free emails/day to any Gmail without a custom domain) |
| `RESEND_API_KEY` | Resend HTTPS API key |
| `GDRIVE_CLIENT_ID`, `GDRIVE_CLIENT_SECRET`, `GDRIVE_REFRESH_TOKEN`, `GDRIVE_FOLDER_ID` | Optional automated backup to Google Drive |
