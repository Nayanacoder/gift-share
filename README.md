# Christmas Gift Exchange

A small static website hosted on GitHub Pages, with Firebase Authentication and Cloud Firestore for shared reservations.

## Files
- `index.html` — participant gift list
- `admin.html` — organizer sign-in and gift management
- `js/` — Firebase setup and application logic
- `firestore.rules` — database access rules

## 1. Create a Firebase project
1. Open https://console.firebase.google.com/ and create a project.
2. Add a Web app to the project.
3. Copy its Firebase config into `js/firebase-config.js`.
4. In Firebase Console, open **Firestore Database** and create a database.
5. Open **Authentication → Sign-in method** and enable **Email/Password**.
6. In Authentication → Users, add the organizer's email and password.
7. Put that exact email in `ADMIN_EMAIL` in `js/firebase-config.js`.
8. In `firestore.rules`, replace `YOUR_ADMIN_EMAIL_HERE` with the same email, then publish the rules.

## 2. Test locally
Because this uses JavaScript modules, open the project with a local web server (for example, VS Code's Live Server extension). Opening `index.html` directly as a file may not work.

## 3. Publish on GitHub Pages
1. Create a GitHub repository and upload/push all project files.
2. In the repository, go to **Settings → Pages**.
3. Under Build and deployment, choose **Deploy from a branch**.
4. Select `main` and `/ (root)`, then Save.
5. Wait for GitHub Pages to publish the site. The participant link is the Pages URL ending in `/`.

## Important security notes
- The public page reads gift names, descriptions and availability.
- Participant names are stored separately in `reservations` and are readable only by the configured organizer email.
- Reservation uses a Firestore transaction, so two people racing for the same item should not both succeed.
- Do not publish service-account private keys or passwords in this repository. Firebase web config is designed to be used in client apps; database access is controlled by Firestore rules.
- Before sharing the link widely, test with two separate browser sessions and verify that a reserved gift becomes unavailable in both.

## Current scope
This starter version has one organizer account, public gift availability, and participant name capture. Gift deletion/editing and reservation cancellation can be added if needed.
