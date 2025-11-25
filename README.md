# College Voting Portal - Frontend

React + TypeScript frontend for the College Voting Portal API.

## Features

- **Student Features:**
  - Login and authentication
  - View active and upcoming elections
  - Register as candidate for elections
  - Vote for candidates in active elections
  - Department-based election filtering

- **Admin Features:**
  - Admin dashboard with election overview
  - View election results
  - Manage candidate approvals
  - Monitor voting statistics

- **General:**
  - Responsive design
  - JWT token authentication
  - Real-time election status
  - Department and year-based organization

## Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Configure API URL:**
   - Copy `.env.example` to `.env`
   - Update `VITE_API_BASE_URL` with your backend URL
```bash
cp .env.example .env
```

3. **Start development server:**
```bash
npm run dev
```

4. **Build for production:**
```bash
npm run build
```

## Project Structure

```
src/
├── components/          # React components
│   ├── Login.tsx       # Login form
│   ├── Register.tsx    # Student registration
│   ├── Dashboard.tsx   # Student dashboard
│   ├── AdminDashboard.tsx # Admin dashboard
│   ├── ElectionDetails.tsx # Election voting interface
│   ├── CandidateRegistration.tsx # Candidate registration
│   ├── Results.tsx     # Election results
│   └── Navigation.tsx  # Navigation bar
├── services/           # API service layer
│   └── api.ts         # API endpoints and axios config
├── types/             # TypeScript interfaces
│   └── index.ts       # Type definitions
├── App.tsx            # Main app component
└── main.tsx          # App entry point
```

## API Integration

The frontend integrates with these backend endpoints:

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Student registration

### Elections
- `GET /api/Election/Dashboard` - Admin dashboard data
- `GET /api/Election/Active` - Active elections
- `GET /api/Election/Upcoming` - Upcoming elections
- `GET /api/Election/{id}` - Election details
- `GET /api/Election/{id}/VotingStatus` - Voting status

### Candidates
- `GET /api/Candidate/Election/{electionId}` - Candidates by election
- `POST /api/Candidate/Register` - Register as candidate

### Voting
- `POST /api/Vote` - Cast vote
- `GET /api/Vote/Results/{electionId}` - Election results
- `GET /api/Vote/CanVote/{studentId}/{electionId}` - Check voting eligibility

### Students
- `GET /api/Student/{id}` - Student details
- `GET /api/Student/{studentId}/Voted/{electionId}` - Check if voted

## User Roles & Permissions

### Student (Role: 1)
- Register and login
- View active/upcoming elections
- Register as candidate (during registration period)
- Vote in elections (during voting period)
- View own voting status

### Admin (Role: 0)
- Login to admin dashboard
- View all elections and statistics
- View election results
- Monitor candidate registrations
- Access administrative features

## Environment Variables

```env
VITE_API_BASE_URL=https://localhost:7002/api
VITE_NODE_ENV=development
```

## Department Mapping

- CSE (0): Computer Science & Engineering
- ECE (1): Electronics & Communication
- EEE (2): Electrical & Electronics
- MECH (3): Mechanical Engineering
- CIVIL (4): Civil Engineering
- IT (5): Information Technology

## Year Levels

- First Year (1)
- Second Year (2)
- Third Year (3)
- Fourth Year (4)