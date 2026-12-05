import secrets
import urllib.parse
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

load_dotenv()

import httpx
import jwt
from fastapi import APIRouter, HTTPException, Request, Response, Depends, Cookie
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.auth import encrypt_token, decrypt_token, TokenDecryptError
from app.config import settings
from app.db import SessionLocal, User

router = APIRouter(prefix="/api/auth", tags=["auth"])

GMAIL_SCOPES = [
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.modify",
]

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke"


def _require_fetch_header(request: Request):
    if request.method != "GET" and "fetch" not in request.headers.get("x-requested-with", "").lower():
        raise HTTPException(
            status_code=403,
            detail="Missing X-Requested-With: fetch header",
            headers={"X-Error-Code": "missing_fetch_header"}
        )


def _error_response(status_code: int, detail: str, code: str):
    raise HTTPException(
        status_code=status_code,
        detail=detail,
        headers={"X-Error-Code": code}
    )


def _make_session_cookie(user_id: str) -> str:
    from itsdangerous import TimestampSigner
    signer = TimestampSigner(settings.session_secret)
    signed = signer.sign(user_id)
    return signed.decode() if isinstance(signed, bytes) else signed


def _verify_session_cookie(token: str) -> str:
    from itsdangerous import TimestampSigner, SignatureExpired, BadSignature
    signer = TimestampSigner(settings.session_secret)
    try:
        user_id = signer.unsign(token, max_age=86400 * 30)
        return user_id if isinstance(user_id, str) else user_id.decode()
    except (SignatureExpired, BadSignature) as e:
        raise HTTPException(status_code=401, detail="Invalid or expired session") from e


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/login")
async def login():
    state = secrets.token_urlsafe(32)
    
    params = {
        "client_id": settings.google_client_id,
        "redirect_uri": settings.oauth_redirect_uri,
        "response_type": "code",
        "scope": " ".join(GMAIL_SCOPES),
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    }
    
    auth_url = f"{GOOGLE_AUTH_URL}?{urllib.parse.urlencode(params)}"
    
    response = Response(status_code=302)
    response.headers["Location"] = auth_url
    response.set_cookie(
        "oauth_state",
        state,
        max_age=600,
        httponly=True,
        samesite="lax",
        secure=settings.frontend_origin.startswith("https://"),
        path="/",
    )
    
    return response


@router.get("/callback")
async def callback(code: str, state: str, request: Request, db: Session = Depends(get_db)):
    state_cookie = request.cookies.get("oauth_state")
    
    if not state_cookie or state != state_cookie:
        raise HTTPException(status_code=400, detail="Invalid or missing state")
    
    token_response = await _exchange_code_for_tokens(code)
    
    if "error" in token_response:
        raise HTTPException(status_code=400, detail=f"Token exchange failed: {token_response.get('error')}")
    
    access_token = token_response.get("access_token")
    refresh_token = token_response.get("refresh_token")
    id_token = token_response.get("id_token")
    
    if not access_token:
        raise HTTPException(status_code=400, detail="No access token in response")
    
    if id_token:
        user_info = jwt.decode(id_token, options={"verify_signature": False})
    else:
        user_info = await _get_user_info(access_token)
        if "error" in user_info or "code" in user_info:
            print(f"DEBUG - Token response: {token_response}")
            print(f"DEBUG - User info error: {user_info}")
            raise HTTPException(status_code=400, detail=f"Failed to get user info. Token may be invalid.")
    
    granted_scopes = token_response.get("scope", "").split()
    required_scopes = set(GMAIL_SCOPES)
    granted_scopes_set = set(granted_scopes)
    
    if not required_scopes.issubset(granted_scopes_set):
        raise HTTPException(
            status_code=403,
            detail=f"Missing required Gmail scopes. Got: {granted_scopes_set}, Required: {required_scopes}"
        )
    
    google_sub = user_info.get("sub")
    email = user_info.get("email")
    
    if not google_sub or not email:
        raise HTTPException(status_code=400, detail="Missing sub or email from Google")
    
    user = db.query(User).filter(User.google_sub == google_sub).first()
    
    if not user:
        user = db.query(User).filter(User.email == email).first()
        if user:
            user.google_sub = google_sub
        else:
            user = User(google_sub=google_sub, email=email)
            db.add(user)
        db.commit()
        db.refresh(user)
    
    if refresh_token:
        user.refresh_token_enc = encrypt_token(refresh_token)
        db.commit()
    
    session_token = _make_session_cookie(user.id)
    
    response = Response(status_code=302)
    response.headers["Location"] = f"{settings.frontend_origin}/dashboard"
    
    response.set_cookie(
        "session",
        session_token,
        max_age=86400 * 30,
        httponly=True,
        samesite="lax",
        secure=settings.frontend_origin.startswith("https://"),
        path="/",
    )

    response.delete_cookie("oauth_state", path="/")
    
    return response


@router.get("/me")
async def me(request: Request, db: Session = Depends(get_db)):
    session_token = request.cookies.get("session")
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not logged in")
    
    try:
        user_id = _verify_session_cookie(session_token)
    except HTTPException:
        raise
    
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return {
        "id": user.id,
        "email": user.email,
        "google_sub": user.google_sub,
    }


@router.post("/logout")
async def logout(request: Request):
    _require_fetch_header(request)
    
    session_token = request.cookies.get("session")

    if not session_token:
        _error_response(401, "Not logged in", "not_logged_in")

    response = JSONResponse({"status": "logged_out"})
    response.delete_cookie("session", path="/")

    return response


@router.post("/disconnect")
async def disconnect(request: Request, db: Session = Depends(get_db)):
    _require_fetch_header(request)
    
    session_token = request.cookies.get("session")
    
    if not session_token:
        _error_response(401, "Not logged in", "not_logged_in")
    
    try:
        user_id = _verify_session_cookie(session_token)
    except HTTPException:
        raise
    
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        _error_response(401, "User not found", "user_not_found")
    
    if not user.refresh_token_enc:
        _error_response(400, "No refresh token to revoke", "no_refresh_token")
    
    try:
        refresh_token = decrypt_token(user.refresh_token_enc)
    except TokenDecryptError:
        _error_response(400, "Failed to decrypt refresh token", "decrypt_failed")
    
    revoke_failed = False
    try:
        await _revoke_token(refresh_token)
    except Exception:
        revoke_failed = True
    
    user.refresh_token_enc = None
    db.commit()
    
    if revoke_failed:
        return {
            "status": "disconnected",
            "warning": True,
            "message": "Revoked locally but remote revoke failed",
        }
    
    return {
        "status": "disconnected",
        "warning": False,
        "message": "Disconnected successfully",
    }


@router.delete("/account")
async def delete_account(request: Request, db: Session = Depends(get_db)):
    _require_fetch_header(request)
    
    session_token = request.cookies.get("session")
    
    if not session_token:
        _error_response(401, "Not logged in", "not_logged_in")
    
    try:
        user_id = _verify_session_cookie(session_token)
    except HTTPException:
        raise
    
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        _error_response(401, "User not found", "user_not_found")
    
    from app.db import Thread, Draft, Category
    
    db.query(Draft).filter(Draft.user_id == user_id).delete()
    db.query(Thread).filter(Thread.user_id == user_id).delete()
    db.query(Category).filter(Category.user_id == user_id).delete()
    
    if user.refresh_token_enc:
        try:
            refresh_token = decrypt_token(user.refresh_token_enc)
            await _revoke_token(refresh_token)
        except Exception:
            pass
    
    db.delete(user)
    db.commit()
    
    response = JSONResponse({"status": "deleted"})  
    response.delete_cookie("session", path="/")
    return response


async def _exchange_code_for_tokens(code: str) -> dict:
    async with httpx.AsyncClient() as client:
        response = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "redirect_uri": settings.oauth_redirect_uri,
                "grant_type": "authorization_code",
            },
        )
        return response.json()


async def _get_user_info(access_token: str) -> dict:
    async with httpx.AsyncClient() as client:
        response = await client.get(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if response.status_code != 200:
            return {"error": response.json()}
        return response.json()


async def _revoke_token(refresh_token: str) -> None:
    async with httpx.AsyncClient() as client:
        response = await client.post(
            GOOGLE_REVOKE_URL,
            data={"token": refresh_token},
        )
        if response.status_code != 200:
            raise Exception(f"Revoke failed with status {response.status_code}")
