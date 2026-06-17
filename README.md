# Notes App Backend

A secure REST API for a notes-taking app, built with Node.js, Express, and MongoDB (Mongoose). All note routes are protected with JWT authentication, and each user can only access their own notes.

## Features

- User registration and login with hashed passwords (bcrypt)
- JWT-based authentication for protected routes
- Full CRUD on notes: create, read, update, delete
- Notes are scoped per-user — no user can see or modify another user's notes
- Optional filtering by `pinned` status or `tag`
- Consistent JSON response shape and error handling

## Project Structure

```
notes-api/
├── config/
│   └── db.js                 # MongoDB connection
├── middleware/
│   └── auth.js                # JWT verification middleware
├── controllers/
│   ├── authController.js      # register / login / me
│   └── noteController.js      # Note CRUD logic
├── models/
│   ├── User.js                 # User schema with password hashing
│   └── Note.js                 # Note schema, linked to owner
├── routes/
│   ├── authRoutes.js
│   └── noteRoutes.js
├── server.js                    # App entry point
├── package.json
├── .env.example
└── postman_collection.json      # Importable Postman collection
```

## Setup

1. **Install dependencies**
   ```
   npm install
   ```

2. **Configure environment variables**
   ```
   cp .env.example .env
   ```
   ```
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/notes_db
   JWT_SECRET=replace_this_with_a_long_random_secret_string
   JWT_EXPIRES_IN=7d
   ```
   Generate a strong `JWT_SECRET` (e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) and never commit it to version control.

3. **Start MongoDB**
   Run a local `mongod` instance, or point `MONGODB_URI` at a MongoDB Atlas cluster.

4. **Run the server**
   ```
   npm start
   ```
   or with auto-restart during development:
   ```
   npm run dev
   ```

## How Authentication Works

1. `POST /api/auth/register` creates a user; the password is hashed with bcrypt before being saved (the plain password is never stored).
2. `POST /api/auth/login` checks the email/password and, if valid, returns a signed JWT.
3. For every protected route, send the token in the `Authorization` header:
   ```
   Authorization: Bearer <your_token_here>
   ```
4. The `protect` middleware verifies the token's signature and expiry, looks up the user, and attaches it to `req.user`. If the token is missing, invalid, or expired, the request is rejected with `401`.
5. All note routes additionally filter by `owner: req.user._id`, so even a valid token can never read or modify another user's notes.

## API Endpoints

### Auth

| Method | Endpoint            | Auth required | Description                  |
|--------|----------------------|----------------|-------------------------------|
| POST   | `/api/auth/register`  | No             | Create a new user account     |
| POST   | `/api/auth/login`     | No             | Log in, receive a JWT          |
| GET    | `/api/auth/me`        | Yes            | Get the logged-in user's profile |

**Register / Login request body**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "securepass123"
}
```
(`name` is not needed for login.)

**Login/Register response**
```json
{
  "success": true,
  "data": { "id": "665f...", "name": "Jane Doe", "email": "jane@example.com" },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Notes (all require `Authorization: Bearer <token>`)

| Method | Endpoint           | Description                                  |
|--------|----------------------|------------------------------------------------|
| GET    | `/api/notes`           | Get all of the logged-in user's notes (supports `?pinned=true/false` and `?tag=work`) |
| GET    | `/api/notes/:id`       | Get a single note by ID                          |
| POST   | `/api/notes`           | Create a new note                                |
| PUT    | `/api/notes/:id`       | Update a note                                     |
| DELETE | `/api/notes/:id`       | Delete a note                                     |

**Note object shape**
```json
{
  "_id": "665f1c2e8b1d4a0012345678",
  "title": "Grocery list",
  "content": "Milk, eggs, bread",
  "tags": ["personal", "errands"],
  "pinned": false,
  "owner": "665f1a2e8b1d4a0012345600",
  "createdAt": "2026-06-17T10:00:00.000Z",
  "updatedAt": "2026-06-17T10:00:00.000Z"
}
```

## Testing with Postman

1. Open Postman and click **Import**, then select `postman_collection.json`.
2. The collection has two folders: **Auth** and **Notes**.
3. Run **Auth → Register** (or **Login** if the user already exists). Copy the `token` from the response into the collection's `token` variable.
4. Run any request in the **Notes** folder — they already send `Authorization: Bearer {{token}}`.
5. After **Create Note**, copy the returned `_id` into the `noteId` variable to test **Get Single Note**, **Update Note**, and **Delete Note**.
6. To confirm route protection, try a Notes request with an empty or invalid `token` — you should get a `401 Unauthorized`.

## Security Notes

- Passwords are hashed with bcrypt (salt rounds: 10) and never returned in API responses.
- JWTs are signed with `JWT_SECRET` and expire after `JWT_EXPIRES_IN` (default 7 days); expired or tampered tokens are rejected.
- Keep `JWT_SECRET` out of source control — use a `.env` file (already gitignored in spirit via `.env.example`) and a real secrets manager in production.
- For production, also consider adding HTTPS, rate limiting on `/api/auth/login`, and refresh tokens if longer-lived sessions are needed.
