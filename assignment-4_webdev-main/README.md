# Lab 4 – Secure Connect and Communication Platform

## Requirements
- Node.js 18 or later and npm
- The project uses Express, bcrypt, jsonwebtoken, dotenv and Socket.IO.
- Data is persisted in local JSON files (`data/users.json` and `data/notes.json`) using Node's built-in `fs` module. This is a simple lab database; for production, replace it with MongoDB or another database.

## Setup
1. Extract the ZIP and open the project folder in VS Code.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set `JWT_SECRET` to a long, random secret. Keep `.env` private.
5. Keep `ADMIN_EMAIL=admin@example.com` or change it to the email that should receive the admin role.
6. Run `npm start`.
7. Open `http://localhost:3000`.

The `data` folder and JSON files are created automatically on first use.

## REST API
Base URL: `http://localhost:3000`

### 1. Sign up
`POST /api/auth/signup`
```json
{"name":"Asha","email":"asha@example.com","password":"StrongPass123"}
```
### 2. Log in
`POST /api/auth/login`
```json
{"email":"asha@example.com","password":"StrongPass123"}
```
Copy the returned token.

### 3. Create a note
`POST /api/notes`
Header: `Authorization: Bearer YOUR_TOKEN`
```json
{"title":"Lab notes","content":"JWT protects this personal note."}
```

### 4. Read notes
- `GET /api/notes`
- `GET /api/notes/NOTE_ID`

### 5. Update a note
`PUT /api/notes/NOTE_ID`
```json
{"title":"Updated title","content":"Updated content"}
```

### 6. Delete a note
`DELETE /api/notes/NOTE_ID`

All `/api/notes` endpoints require a valid JWT. Users can access only their own notes.

### RBAC demo
Sign up using the email configured in `ADMIN_EMAIL` to get the `admin` role. Then log in and call:
`GET /api/notes/admin/user-count`
with the admin token. A normal user receives HTTP 403.

## Real-time chat (Socket.IO)
Connect a Socket.IO client to `http://localhost:3000` and provide the JWT:
```js
const socket = io("http://localhost:3000", {
  auth: { token: "PASTE_JWT_HERE" }
});
socket.on("chat:ready", console.log);
socket.on("chat:message", console.log);
socket.emit("chat:send", { message: "Hello everyone!" });
```
Only authenticated sockets can connect. Messages are broadcast to connected users.

## Expected behaviour
- Signup: HTTP 201 and account-created message.
- Duplicate signup: HTTP 409.
- Login: HTTP 200 with a signed Bearer token.
- Missing/invalid token on notes: HTTP 401.
- User attempting admin route: HTTP 403.
- Notes create/read/update/delete: HTTP 201/200 with JSON response.
- Socket chat: authenticated client receives `chat:ready`; sent messages are logged and broadcast as `chat:message`.

## Security notes / lab limitations
- Passwords are stored as bcrypt hashes, never as plain text.
- JWTs are verified on protected HTTP routes and Socket.IO connections.
- Notes are scoped by the authenticated user's ID.
- `.env` and data files are excluded from Git.
- The JSON-file store is suitable only for a classroom demonstration; it is not a concurrent or production-grade database. Use MongoDB with proper indexes and atomic operations for deployment.
- For a real deployment, add HTTPS, rate limiting, input validation, refresh-token/revocation strategy, secure CORS configuration and persistent database backups.
