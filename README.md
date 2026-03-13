# PhoenixCord 🛡️

**PhoenixCord** is a robust Discord Member Backup and Restoration system powered by OAuth2. It allows server owners to "backup" their community by linking member accounts to a local database. If your server is ever deleted or compromised, PhoenixCord can automatically pull all verified members into a new backup server.

---

## 🔥 Key Features

* **OAuth2 Verification:** Securely link members to your database via Discord's official OAuth2 API.
* **Anti-Abuse Security:** Vital commands (`!setup`, `!pull`) are locked to specific **Owner IDs** defined in the `.env` file.
* **Intelligent Restoration:** A 3-second delay per member prevents Discord rate-limiting and ensures a smooth migration.
* **Live Progress Tracking:** Real-time embed updates show success/failure counts and a progress bar during member restoration.
* **Cross-Server Protection:** The restoration command is restricted to prevent accidental execution in the original server.
* **Auto-Role:** Automatically grants a "Verified" role to users once they complete the OAuth2 process.

---

## 🛠️ Installation

### Prerequisites

* [Node.js](https://nodejs.org/) (v18.0.0 or higher)
* A Discord Bot with `Server Members` and `Message Content` Intents enabled in the [Developer Portal](https://discord.com/developers/applications).

### Setup Steps

1. **Clone the Repository:**
```bash
git clone https://github.com/yourusername/PhoenixCord.git
cd PhoenixCord

```


2. **Install Dependencies:**
```bash
npm install

```


3. **Configure Environment Variables:**
Create a `.env` file in the root directory:
```env
BOT_TOKEN=your_bot_token
CLIENT_ID=your_client_id
CLIENT_SECRET=your_client_secret
GUILD_ID=your_original_server_id
ROLE_ID=your_verified_role_id
OWNER_IDS=your_discord_id,another_id
REDIRECT_URI=http://localhost:3000/callback
PORT=3000

```


4. **Start the Bot:**
```bash
node src/index.js

```



---

## 🎮 Commands

| Command | Permission | Description |
| --- | --- | --- |
| `!setup` | **Owner Only** | Sends a verification embed with the OAuth2 link. |
| `!pull` | **Owner Only** | Starts restoring members to the current server (Only works in a different server). |

---

## 🛡️ Security Measures

* **Superuser Whitelist:** Even server Administrators cannot use `!pull` unless their User ID is explicitly listed in `OWNER_IDS`.
* **Unauthorized Access Alert:** If a non-authorized user attempts a command, the bot logs the attempt and sends a security violation embed.
* **Data Privacy:** All user data (tokens) are stored locally in `data/users.json`. Ensure this folder is never uploaded to public repositories.

---

## 📈 Restoration Progress

During the `!pull` process, PhoenixCord provides a detailed live update:

* **Status:** Initializing -> Restoring -> Complete.
* **Counters:** Total targets, Successful adds, and Failed attempts (due to expired tokens or user leaving the app).
* **Safety:** 3,000ms interval between requests to keep your bot safe from bans.

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for more information.

---

## ⚠️ Disclaimer

This tool is for educational purposes and community protection. Ensure you comply with the [Discord Developer Terms of Service](https://discord.com/developers/docs/legal) when using OAuth2 scopes.