# APEX OS

A private, all-in-one iPhone app for training, nutrition, habits, goals and focus. It runs as an installable web app: no server, and your data stays on your phone.

- **Spec:** [SPEC.md](SPEC.md) (the original, word for word)
- **Progress:** [CHECKLIST.md](CHECKLIST.md)
- **Design plan:** [DESIGN.md](DESIGN.md)

## Run it on this computer

```powershell
npm install
npm run dev
```

Then open http://localhost:5173.

## Put it on your iPhone (free, one-time setup)

1. Create a free GitHub account at github.com.
2. Install the GitHub command-line tool and sign in once:
   ```powershell
   winget install --id GitHub.cli -e
   gh auth login
   ```
3. Publish this folder. Claude can run these for you:
   ```powershell
   git init -b main
   git add .
   git commit -m "APEX OS"
   gh repo create apex-os --public --source . --push
   gh api -X POST repos/{owner}/apex-os/pages -f build_type=workflow
   ```
4. Wait about 2 minutes for the deploy to finish. Your app lives at `https://<your-username>.github.io/apex-os/`.
5. On your iPhone, open that link in **Safari** › Share › **Add to Home Screen**.

After that, every change pushed to GitHub updates the app automatically; your phone picks it up the next time you open it.

**What GitHub can see:** only this code (public on the free plan). Your logs, weight, meals, journal, PIN and API key live only in your phone's storage and are never sent to GitHub.

## Your data

- Saved on the phone under one storage key, `apex_os_v1_master_data`.
- A snapshot is kept automatically each day (last 3 days): Settings › Data vault › Restore points.
- Export a spreadsheet (.csv) or a full backup (.json) anytime, and import a .json backup to restore.
- If you move to a new phone or a new web address, export a .json backup first and import it there.

## AI features

Add your Anthropic API key in Settings (gear on Home) › API keys. It's stored only on your phone and used for the food scanner, task breakdowns and the exercise video finder. Set a monthly spend limit for the key at console.anthropic.com.

## Apple Health

Websites can't read Apple Health directly. Settings (gear on Home) › Apple Health walks you through a one-time iOS Shortcut that sends steps, sleep, weight and active calories to the app.

## Regenerate the app icon

```powershell
node scripts/make-icons.mjs
```

*APEX OS is for information and motivation only and is not medical advice.*
