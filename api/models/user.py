from pydantic import BaseModel, EmailStr, Field, field_validator


def _bcrypt_limit(v: str) -> str:
    if len(v.encode()) > 72:
        raise ValueError("Password is too long (72 bytes maximum)")
    return v


class SignupIn(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    _check = field_validator("password")(_bcrypt_limit)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ForgotIn(BaseModel):
    email: EmailStr


class ResetIn(BaseModel):
    token: str = Field(min_length=20, max_length=200)
    password: str = Field(min_length=8, max_length=72)

    _check = field_validator("password")(_bcrypt_limit)
