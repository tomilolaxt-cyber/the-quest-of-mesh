"""
The Quest for the Mesh - Game Server
Runs on localhost:6900
Serves the game files, handles NPC AI, and manages player accounts
"""

import http.server
import socketserver
import json
import os
import urllib.request
import urllib.parse
import hashlib
from pathlib import Path

PORT = int(os.environ.get("PORT", 6900))
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")

# Get the directory where this script lives
BASE_DIR = Path(__file__).parent
ACCOUNTS_FILE = BASE_DIR / "accounts.json"

# Secret dev account credentials
DEV_USERNAME = "Tomilola Anne"
DEV_PASSWORD = "Tomi2"


def load_accounts():
    """Load accounts from JSON file"""
    if ACCOUNTS_FILE.exists():
        with open(ACCOUNTS_FILE, "r") as f:
            return json.loads(f.read())
    return {}


def save_accounts(accounts):
    """Save accounts to JSON file"""
    with open(ACCOUNTS_FILE, "w") as f:
        f.write(json.dumps(accounts, indent=2))


class GameRequestHandler(http.server.SimpleHTTPRequestHandler):
    """Custom handler that serves game files and handles API routes"""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR / "public"), **kwargs)

    def do_POST(self):
        """Handle POST requests"""
        content_length = int(self.headers.get("Content-Length", 0))
        post_data = self.rfile.read(content_length) if content_length > 0 else b"{}"
        data = json.loads(post_data.decode("utf-8"))

        if self.path == "/api/npc-dialogue":
            npc_name = data.get("name", "NPC")
            personality = data.get("personality", "")
            context = data.get("context", "")
            response_text = self._get_npc_dialogue(npc_name, personality, context)
            self._json_response({"dialogue": response_text})

        elif self.path == "/api/cheat-validate":
            code = data.get("code", "")
            valid = code == "uuddlrlrba"
            self._json_response({"valid": valid, "reward": "all_weapons" if valid else None})

        elif self.path == "/api/account/create":
            username = data.get("username", "").strip()
            password = data.get("password", "").strip()
            if not username or not password:
                self._json_response({"success": False, "error": "Username and password required"})
                return

            accounts = load_accounts()
            if username in accounts:
                self._json_response({"success": False, "error": "Account already exists"})
                return

            # Check if this is the dev account
            is_dev = (username == DEV_USERNAME and password == DEV_PASSWORD)

            # Hash password for storage
            pw_hash = hashlib.sha256(password.encode()).hexdigest()
            accounts[username] = {
                "password": pw_hash,
                "level": 1,
                "money": 500,
                "xp": 0,
                "is_dev": is_dev
            }
            save_accounts(accounts)

            print(f"[ACCOUNT] Created: {username}" + (" [DEV MODE]" if is_dev else ""))
            self._json_response({
                "success": True,
                "is_dev": is_dev,
                "galaxy_ruler": is_dev,
                "message": "GALAXY RULER MODE ACTIVATED - YOU ARE BEYOND THE MESH" if is_dev else "Account created!"
            })

        elif self.path == "/api/account/login":
            username = data.get("username", "").strip()
            password = data.get("password", "").strip()

            accounts = load_accounts()
            if username not in accounts:
                self._json_response({"success": False, "error": "Account not found"})
                return

            pw_hash = hashlib.sha256(password.encode()).hexdigest()
            if accounts[username]["password"] != pw_hash:
                self._json_response({"success": False, "error": "Wrong password"})
                return

            is_dev = accounts[username].get("is_dev", False)
            # Also check live credentials in case account was made before dev check
            if username == DEV_USERNAME and password == DEV_PASSWORD:
                is_dev = True

            print(f"[LOGIN] {username}" + (" [DEV/GALAXY]" if is_dev else ""))
            self._json_response({
                "success": True,
                "is_dev": is_dev,
                "galaxy_ruler": is_dev,
                "account": {
                    "username": username,
                    "level": accounts[username].get("level", 1),
                    "money": accounts[username].get("money", 500)
                }
            })

        elif self.path == "/api/account/save":
            username = data.get("username", "")
            accounts = load_accounts()
            if username in accounts:
                accounts[username]["level"] = data.get("level", 1)
                accounts[username]["money"] = data.get("money", 500)
                accounts[username]["xp"] = data.get("xp", 0)
                save_accounts(accounts)
                self._json_response({"success": True})
            else:
                self._json_response({"success": False, "error": "Account not found"})

        else:
            self.send_response(404)
            self.end_headers()

    def _json_response(self, data):
        """Send a JSON response"""
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode("utf-8"))

    def do_OPTIONS(self):
        """Handle CORS preflight"""
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def _get_npc_dialogue(self, name, personality, context):
        """Call Groq API for NPC dialogue"""
        try:
            payload = json.dumps({
                "model": "llama3-8b-8192",
                "messages": [
                    {
                        "role": "system",
                        "content": f"You are {name}, an NPC in 'The Quest for the Mesh'. "
                                   f"Personality: {personality}. "
                                   f"Keep responses to 2 sentences max. Stay in character. "
                                   f"The Mesh is a legendary artifact that grants ultimate power."
                    },
                    {
                        "role": "user",
                        "content": f"Player approaches. Context: {context}"
                    }
                ],
                "max_tokens": 100,
                "temperature": 0.8
            }).encode("utf-8")

            req = urllib.request.Request(
                "https://api.groq.com/openai/v1/chat/completions",
                data=payload,
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {GROQ_API_KEY}"
                }
            )

            with urllib.request.urlopen(req, timeout=10) as response:
                result = json.loads(response.read().decode("utf-8"))
                return result["choices"][0]["message"]["content"]

        except Exception as e:
            # Fallback dialogues
            fallbacks = {
                "Marcus": "The Mesh is northeast. Far past the city. Be ready for what comes after.",
                "Ghost": "Follow the pillars... power demands a price. Are you willing to pay?",
                "Jade": "Need firepower? I got what you need. The Mesh though? Above my pay grade.",
                "OG Rex": "I saw a man with golden eyes once. He ruled everything. The Mesh did that.",
                "Sparks": "Energy readings off the charts at coordinates 250, 250. That's gotta be it.",
                "Luna": "The Mesh doesn't pick the strongest. It picks whoever dares to reach for it.",
            }
            return fallbacks.get(name, "Stay safe out there.")

    def log_message(self, format, *args):
        """Custom log format"""
        print(f"[MESH SERVER] {args[0]}")


def run_server():
    """Start the game server"""
    # Create public directory if it doesn't exist
    public_dir = BASE_DIR / "public"
    public_dir.mkdir(exist_ok=True)

    print("=" * 50)
    print("  THE QUEST FOR THE MESH - Game Server")
    print("=" * 50)
    print(f"  Server running at: http://localhost:{PORT}")
    print(f"  Serving files from: {public_dir}")
    print("  Press Ctrl+C to stop")
    print("=" * 50)

    with socketserver.TCPServer(("", PORT), GameRequestHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[SERVER] Shutting down...")
            httpd.shutdown()


if __name__ == "__main__":
    run_server()
