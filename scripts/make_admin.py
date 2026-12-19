"""Make an EXISTING account an admin. Run from the project root with the venv active:

    python scripts/make_admin.py you@example.com

(Signing up never grants admin rights, so nobody can claim an admin email before you.)"""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from api.db import get_db  # noqa: E402


async def main():
    if len(sys.argv) != 2:
        sys.exit("Usage: python scripts/make_admin.py <email>")
    email = sys.argv[1].strip().lower()
    result = await get_db().users.update_one({"email": email}, {"$set": {"role": "admin"}})
    if result.matched_count == 0:
        sys.exit(f"No account found for {email}. Sign up in the app first, then run this again.")
    print(f"{email} is now an admin. Log out and log in again to see the Admin page.")


asyncio.run(main())
