
import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai

# Load environment variables
load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# Create Gemini client
client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

app = FastAPI(title="AI Doubt Exchange API")

# Allow React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
         "https://ai-doubt-exchange.onrender.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class DoubtRequest(BaseModel):
    question: str


@app.get("/")
def home():
    return {
        "message": "AI Doubt Exchange Backend is running!"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.post("/ask-ai")
def ask_ai(request: DoubtRequest):

    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured."
        )

    if not request.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty."
        )

   
    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash",
            contents=(
                "You are an educational tutor. Explain the following "
                "question in simple language with examples when useful:\n\n"
                + request.question
            )
        )

        return {
            "answer": response.text
        }

    except Exception as error:
        print("GEMINI ERROR:", repr(error))
        raise HTTPException(
            status_code=500,
            detail=f"AI request failed: {str(error)}"
        )
