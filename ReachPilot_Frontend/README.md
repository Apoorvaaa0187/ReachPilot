# ReachPilot

**A personalized founder discovery and cold-outreach platform for Indian startups.**

ReachPilot helps students and early-career developers discover relevant startup founders, identify shared interests, generate personalized outreach emails, and track their networking activity.

## Features

- **User Authentication:** Secure registration and login using JWT and bcrypt.
- **Profile Management:** Save education, skills, interests, experience and professional information.
- **Resume Upload:** Upload PDF resumes and extract basic information.
- **Founder Discovery:** Browse founders and startups from the database.
- **Smart Matching:** Rank founders based on skill, interest and education overlap.
- **Personalized Email Studio:** Generate and edit tailored outreach email drafts.
- **Outreach Tracker:** Save drafts and manually update outreach statuses.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Resume Processing | Multer, pdf-parse |
| Email Draft Generation | Custom JavaScript logic |

## Project Structure

```text
ReachPilot/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── uploads/
│   ├── server.js
│   ├── seedFounders.js
│   └── .env.example
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── data/
│   ├── types/
│   ├── api.ts
│   ├── App.tsx
│   └── styles.css
│
├── package.json
└── README.md
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Apoorvaaa0187/ReachPilot.git
cd ReachPilot
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd backend
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the backend directory.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Never commit your actual `.env` file or credentials.

### 5. Start the backend

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 6. Start the frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the Vite URL displayed in your terminal.

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Authenticate user |
| GET | `/api/auth/me` | Get authenticated user |
| GET | `/api/profile` | Retrieve profile |
| PUT | `/api/profile` | Update profile |
| POST | `/api/profile/resume` | Upload resume |
| GET | `/api/founders` | Retrieve founders |
| GET | `/api/founders/matches` | Get ranked founder matches |
| POST | `/api/outreach/generate` | Generate email draft |
| GET | `/api/outreach` | Retrieve outreach records |
| PUT | `/api/outreach/:id` | Update outreach record |
| DELETE | `/api/outreach/:id` | Delete an outreach record owned by the authenticated user |

Protected endpoints require a valid JWT bearer token.

## Matching Methodology

ReachPilot calculates founder relevance using profile overlap:

- Matching skills: 15 points per match.
- Matching interests: 20 points per match.
- Relevant Computer Science or engineering education: 10 points.
- Final score is capped at 100.

Founders are sorted by their calculated matching score.

## Data Sourcing and Limitations

The current development database includes demonstration founder records for testing the matching and outreach workflow.

These records are placeholders and should not be interpreted as verified real-world founder information.

A production database should use responsibly sourced startup and founder information from publicly available, permitted sources. Contact information should be independently verified before outreach.

## Email Safety

ReachPilot currently generates and stores editable email drafts.

It does not automatically send emails to founders. Outreach statuses are updated manually.

## Security Considerations

- Passwords are hashed using bcrypt.
- Protected API routes use JWT authentication.
- Environment secrets should remain outside version control.
- Resume uploads have file-type and size restrictions.

## Future Improvements

- Expand the verified Indian startup and founder database.
- Improve resume parsing and profile extraction.
- Integrate email verification and test-email delivery.
- Add automated reply tracking.
- Improve matching using richer profile and startup data.

## License

Developed as a project prototype. Add an appropriate open-source license before public distribution.

