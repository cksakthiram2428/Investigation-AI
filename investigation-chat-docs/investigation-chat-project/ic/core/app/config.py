import os

DATABASE_URL = os.environ.get("IC_DATABASE_URL", "postgresql://core_app@127.0.0.1:5432/ic")
LAUNCH_TOKEN = os.environ.get("IC_LAUNCH_TOKEN", "")   # set by the desktop shell on each start
IDLE_MINUTES = int(os.environ.get("IC_IDLE_MINUTES", "30"))
MAX_FAILED = 5
BLOCK_MINUTES = 5
