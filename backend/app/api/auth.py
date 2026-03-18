"""POST /auth/login — returns JWT."""

from fastapi import APIRouter, HTTPException, status
from app.db.database import get_db
from app.db.schemas import LoginRequest, TokenResponse
from app.core.auth import verify_password, create_token

router = APIRouter()


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest):
    db = await get_db()
    user = await db.users.find_one({"username": body.username})

    if not user or not verify_password(body.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    token = create_token({
        "sub":      user["user_id"],
        "username": user["username"],
        "role":     user.get("role", "employee"),
    })

    return TokenResponse(
        access_token=token,
        role=user.get("role", "employee"),
        username=user["username"],
    )
