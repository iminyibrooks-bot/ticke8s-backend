# Ticketing System - Backend

REST API for a seat-based event ticketing platform (football matches, concerts and similar events). Built with NestJS, Prisma and PostgreSQL.

Companion frontend: [ticke8s](https://github.com/iminyibrooks-bot/ticke8s)

## Features

- Registration and login with JWT, passwords hashed with bcrypt
- Role-based access control (`ADMIN`, `CUSTOMER`) using guards and a `@Roles()` decorator
- Events with seating sections; seats are generated automatically (rows x seats per row)
- Seat selection: buyers pick exact seats, and a seat can never be sold twice
- Orders with a demo payment step (no real money moves)
- Tickets with unique codes (rendered as QR codes by the frontend); the gate scan only accepts tickets from paid orders and marks them used
- Admin stats: events, seats taken, paid and pending orders, tickets scanned

## Tech stack

NestJS (TypeScript), Prisma 7 with the `@prisma/adapter-pg` driver adapter, PostgreSQL, JWT (`@nestjs/jwt`), `bcryptjs`, `class-validator` and `class-transformer`.

## Getting started

Requirements: Node 22+ and PostgreSQL.

Install dependencies:

    npm install

Create a database and user (example):

    sudo -u postgres psql -c "CREATE USER ticketing WITH PASSWORD 'choose-a-password';"
    sudo -u postgres psql -c "ALTER USER ticketing CREATEDB;"
    sudo -u postgres psql -c "CREATE DATABASE ticketing_db OWNER ticketing;"

`CREATEDB` is needed because `prisma migrate dev` uses a temporary shadow database.

Create your environment file and fill it in (generate a secret with `openssl rand -hex 32`):

    cp .env.example .env

Create the tables and generate the Prisma client:

    npx prisma migrate dev
    npx prisma generate

The generated client lives in `src/generated/prisma` and is not committed, so run `npx prisma generate` after cloning.

Start the server:

    npm run start:dev

The API runs at http://localhost:3000.

### Making an admin

Register through `POST /auth/register`, then promote the account:

    psql -h localhost -U ticketing -d ticketing_db -c "UPDATE \"User\" SET role = 'ADMIN' WHERE email = 'you@example.com';"

Log in again afterwards, because the role is stored inside the token.

## API overview

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| POST | /auth/register | public | Create a customer account, returns a JWT |
| POST | /auth/login | public | Log in, returns a JWT |
| GET | /auth/me | logged in | Current user from the token |
| GET | /events | public | List events with their sections |
| GET | /events/:id | public | Event with sections and seat availability |
| POST | /events | admin | Create an event |
| PATCH | /events/:id | admin | Edit an event |
| DELETE | /events/:id | admin | Delete an event (blocked once tickets are sold) |
| POST | /events/:id/ticket-types | admin | Add a section (name, price, rows, seatsPerRow) and generate its seats |
| PATCH | /events/ticket-types/:id | admin | Edit a section's name or price |
| DELETE | /events/ticket-types/:id | admin | Delete a section (blocked once seats are sold) |
| POST | /orders | logged in | Reserve seats with `{ "seatIds": [1, 2] }` (max 10) |
| GET | /orders/mine | logged in | Your orders and tickets |
| POST | /orders/:id/pay | order owner | Demo payment, marks the order PAID |
| POST | /orders/:id/cancel | order owner | Cancel an unpaid order and free its seats |
| POST | /tickets/validate | admin | Gate scan with `{ "code": "..." }` |
| GET | /admin/stats | admin | Dashboard numbers |

## Design decisions

- **No double-booked seats.** `Ticket.seatId` is unique, so the database itself rejects a second ticket for the same seat, even when two requests race. The violation is returned as a 409.
- **Atomic purchases.** Seat checks and order creation run in a single Prisma transaction, so a failed purchase leaves nothing behind.
- **Atomic gate scans.** One conditional `updateMany` flips a ticket from VALID to USED only if its order is PAID, so two scanners cannot both accept the same ticket.
- **Mass-assignment protection.** A global `ValidationPipe` with `whitelist` and `forbidNonWhitelisted` stops extra fields such as `role` from reaching the code.
- **Roles live in the JWT.** A role change only takes effect after the user logs in again.

## Known limitations and roadmap

- Payment is a demo; real M-Pesa (Daraja) integration is planned
- Unpaid orders hold their seats indefinitely; they need an expiry
- Guest checkout (buying without an account) is planned
- Multiple organizers with event ownership and commission tracking are planned
- CORS is open for local development and should be restricted to the frontend domain before deploying
- Login rate limiting and a seed command for the first admin are still to do
