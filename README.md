# System Task & Sensor Monitor
Terminal-only Node.js application. No browser is used by the running app.

## Setup (Windows PowerShell)
1. Install Node.js 24.12.0 or newer and open PowerShell in the `JS-TS-Dev` folder.
2. Run `npm.cmd ci`.
3. In the [Firebase console](https://console.firebase.google.com), open your project, enable Email/Password under **Authentication → Sign-in method**, and find your web app configuration under **Project settings → General → Your apps**.
4. If `.env` is missing, run `Copy-Item .env.example .env`. Enter each setting on its own `NAME=value` line. Map `apiKey` to `FIREBASE_API_KEY`, `authDomain` to `FIREBASE_AUTH_DOMAIN`, and `projectId` to `FIREBASE_PROJECT_ID`. The template lists the optional storage bucket, sender ID, and app ID. Leave out the JavaScript property syntax and trailing commas from the console snippet.
5. Run `npm.cmd test`, then `npm.cmd start` in an interactive PowerShell terminal. In Command Prompt, use `npm test` and `npm start`.

## Running flow
Use Tab or the arrow keys to move through the login form and Enter to choose an action. Existing users select **Sign in**. New users select **Switch to sign-up**, enter their email and password, and select **Create account**. The dashboard refreshes local CPU usage, memory usage, temperature, and the top 15 processes every two seconds. Tab switches panels, the arrow keys select a task, R refreshes, L signs out, and Ctrl+C exits. Below 80 columns the panels stack. Below 35 columns or 12 rows the dashboard shows a resize notice. Temperature may show N/A on unsupported hardware. If Windows blocks CIM process queries, the dashboard uses PowerShell process data and calculates CPU usage once it has two samples.

## Verification
The automated tests use local mocks for sensors, processes, and authentication. To verify live authentication, run the app and sign in with an account from your Firebase project.
