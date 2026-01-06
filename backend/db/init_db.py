"""Initialize database for Golf Caddie."""

from backend.db.session import init_db

if __name__ == "__main__":
    print("Initializing Golf Caddie database...")
    init_db()
    print("Database initialized successfully!")

