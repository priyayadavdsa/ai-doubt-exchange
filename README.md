# AI Doubt Exchange

AI Doubt Exchange is a student-focused learning platform where students can ask academic questions, share answers, learn collaboratively, and get AI-powered explanations for their doubts.

## Features

- **Student Authentication:** Secure sign-up and login using Supabase.
- **Ask a Doubt:** Post academic questions for other students.
- **Explore Doubts:** Browse and discover questions shared by students.
- **My Answers:** View answers contributed by the logged-in student.
- **Bookmarks:** Save useful doubts for future reference.
- **AI Learning Assistant:** Get simple explanations and examples using Google Gemini.
- **Leaderboard:** View student contributions and points.
- **Notifications:** Receive updates about new doubts and answers.
- **Search:** Find doubts using search functionality.
- **Student Dashboard:** View learning statistics and activity.
- **Points and Streaks:** Track learning activity and contributions.
- **Student Profile:** View and update profile information.

## Technology Stack

| Part | Technology |
|---|---|
| Frontend | React 19 |
| Build Tool | Vite |
| Styling | CSS |
| Backend | Python, FastAPI |
| Database | Supabase |
| Authentication | Supabase Auth |
| AI Integration | Google Gemini API |
| Version Control | Git and GitHub |

## Project Structure

```text
AI-Doubt-Exchange/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── .env
│   └── .gitignore
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── auth/
│   │   ├── components/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── ai.js
│   │   ├── points.js
│   │   ├── supabase.js
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/priyayadavdsa/ai-doubt-exchange.git
cd ai-doubt-exchange
```

### 2. Frontend Setup

Open a terminal in the project root and run:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` folder and configure:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
VITE_AI_BACKEND_URL=http://127.0.0.1:8000
```

Start the frontend development server:

```bash
npm run dev
```

The frontend will be available at:

`http://localhost:5173`

### 3. Backend Setup

Open another terminal in the project root:

```bash
cd backend
```

Create and activate a Python virtual environment:

```bash
python -m venv .venv
```

On Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the `backend` folder:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

The backend will be available at:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

## Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Checks whether the backend is running |
| GET | `/health` | Health check endpoint |
| POST | `/ask-ai` | Generates an AI-powered explanation |

### AI Request Example

```json
{
  "question": "What is an operating system process?"
}
```

## Environment Variables

The project requires the following environment variables:

**Frontend (`frontend/.env`)**

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_AI_BACKEND_URL`

**Backend (`backend/.env`)**

- `GEMINI_API_KEY`

Never commit actual API keys, passwords, or environment files to GitHub.

## Testing

The frontend production build can be checked using:

```bash
cd frontend
npm run build
```

The backend health endpoint can be checked at:

`http://127.0.0.1:8000/health`

## Version Control

This project uses Git for version control and GitHub for source-code hosting.

Repository: https://github.com/priyayadavdsa/ai-doubt-exchange

## Future Improvements

- Improve application performance and accessibility.
- Add more learning and collaboration features.
- Enhance AI-powered doubt explanations.
- Improve testing and production security.
- Deploy the application for public access.

## Author

Developed as a student project to encourage collaborative learning through technology and artificial intelligence.