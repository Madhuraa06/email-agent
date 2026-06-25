# Email Agent Frontend

This is the React frontend for the Email Agent project. It provides a polished workspace for drafting emails, reviewing a live Gmail inbox, generating replies from selected messages, summarizing emails, extracting tasks, and sending messages through Gmail API or SMTP.

The app is designed as a command center with separate sections for the main workflow:

- Overview for the landing dashboard
- Agent Studio for general email drafting and tone adjustments
- Inbox for message-specific actions like reply, summarize, and task extraction
- Send for direct Gmail API and SMTP delivery
- History for saved local activity

## Features

### Overview dashboard

- Clean landing page with a large hero panel
- Live summary cards for unread mail, saved history items, and visible sections
- Quick navigation buttons to the Inbox and Agent Studio

### Agent Studio

- Generate a new email draft from a prompt
- Improve tone for an existing draft
- Keeps the Agent Studio focused on general composition instead of inbox-specific actions

### Inbox workflow

- Pulls the latest Gmail messages from the backend
- Lets you select a message and work from that context
- Generate a reply draft from the original message and your intent
- Confirm and send the reply only after reviewing the draft
- Summarize the selected message
- Extract tasks and deadlines from the selected message

### Send options

- Gmail API sending
- SMTP sending with sender credentials

### History

- Stores recent actions in local storage
- Shows task type, subject, body, status, and timestamp

### Gmail connection

- Connects to Gmail through the backend OAuth flow
- Refreshes inbox data automatically every 30 seconds

## Tech Stack

- React 18
- React Router
- React Scripts
- React Toastify
- React Spinners
- React Top Loading Bar
- http-proxy-middleware

## Prerequisites

- Node.js 18 or newer
- npm
- The backend API running on `http://localhost:8000`, or a custom backend URL set through `REACT_APP_BACKEND_URL`

## Setup

1. Open a terminal in the `email-agent-frontend` directory.
2. Install dependencies:

```bash
npm install
```

3. Start the frontend:

```bash
npm start
```

The app runs in development mode and opens in the browser.

## Environment Variables

You can override the backend URL with:

```bash
REACT_APP_BACKEND_URL=http://localhost:8000
```

If this variable is not set, the frontend defaults to `http://localhost:8000`.

## Backend API Dependencies

This frontend expects the backend to expose these routes:

- `GET /gmail/inbox`
- `POST /gmail/reply`
- `POST /gmail/summarise`
- `POST /gmail/send`
- `POST /smtp/send`
- `POST /email-agent`
- `GET /auth/gmail`

The reply flow uses `message_id` from the selected inbox message, generates a draft from the email content and your intent, then sends only after confirmation.

## How to Use

### Overview

Use this as the starting page to see the current workspace status and navigate quickly to the inbox or agent studio.

### Agent Studio

Use Agent Studio when you want to create a fresh email draft or adjust the tone of an email.

### Inbox

Use Inbox when you want to act on a specific email. Select a message and then:

- Generate a reply draft
- Confirm and send the reply
- Summarize the email
- Extract tasks from the email

### Send

Use Send when you want to send a message directly through Gmail API or SMTP.

### History

Use History to review what the app generated or sent previously.

## Project Structure

```text
src/
	App.js              Main application shell and all sections
	components/
		EmailForm.jsx      Reusable email form component
		Loader.jsx         Loading indicator component
		Navbar.jsx         Top navigation bar
		ResultDisplay.jsx   Result card component
	pages/
		History.jsx        Local history page component
		Home.jsx           Home page component
	services/
		api.js             Frontend API wrapper
	styles/
		App.css            Main app styling
		Form.css           Form styles
		Result.css         Result card styles
```

## Notes

- The Settings tab has been removed from the main navigation.
- The Agent Studio now focuses on draft generation and tone changes.
- Reply, summarize, and extract tasks are handled from the Inbox for the selected email.

## Build

To create a production build:

```bash
npm run build
```

## Troubleshooting

- If Gmail actions fail, confirm the backend is running and authenticated.
- If the inbox does not load, verify the backend token and Gmail OAuth flow.
- If the app cannot reach the backend, confirm `REACT_APP_BACKEND_URL` is correct.
