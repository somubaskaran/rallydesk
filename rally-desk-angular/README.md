# Rally Desk (Angular frontend)

Badminton tournament ERP frontend. It uses the NestJS API for tournament,
player, authentication, and role assignment features.

## Run

Start the MySQL database and backend API first. Then run:

```powershell
npm.cmd install
npm.cmd start
```

Open `http://localhost:4200/login`. On a database with no users, the login
screen offers one-time initial Admin setup. Admins can create user accounts
and assign roles in **Modules and users**. Backend/database setup is described
in `../rally-desk-backend/README.md`.

## Project layout

- `src/app/core/auth.service.ts`: login session, token, and assigned-role switching.
- `src/app/core/guards.ts`: hides disabled service routes.
- `src/app/features/`: lazy-loaded dashboard, player, tournament and operations screens.

Court bookings, coaching batches, inventory, and finance entries currently
remain browser-local demo records. Payment and notification providers are not
connected.
