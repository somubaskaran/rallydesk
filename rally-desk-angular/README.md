# Rally Desk (Angular frontend)

Badminton tournament ERP prototype. Tournament features are enabled by default;
court bookings, coaching, inventory and finance can be enabled by a super admin.

## Run

```sh
npm install
npm start
```

The frontend runs at http://localhost:4200. Tournament records use the NestJS
API described in `../rally-desk-backend/README.md`.

## Project layout

- `src/app/core/store.ts`: demo data, browser persistence, and operational rules.
- `src/app/core/guards.ts`: hides disabled service routes.
- `src/app/features/`: lazy-loaded dashboard, player, tournament and operations screens.

## Prototype data boundary

Player profiles, tournaments, event registrations, draws and matches use the
MySQL/MariaDB API. Court bookings, coaching batches, inventory and finance
entries remain demo records stored in the browser that created them. This prototype does not yet provide production
authentication, database-backed operations, payment processing, or notification
providers. Configure and implement those before using it for live club operations.
