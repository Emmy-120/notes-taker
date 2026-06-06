# Notes Taker

A warm, simple web app to save reading notes about books you read.

Features
- Create, read, update, delete notes (title + content).
- Optional book cover preview (uses Google Books and Open Library as fallback).
- Express server with EJS views and PostgreSQL persistence.

Quick start

1. Install dependencies:

```powershell
npm install
```

2. Create the Postgres database and table (replace user/password as needed):

```powershell
# create the database
psql -U postgres -c "CREATE DATABASE book;"

# create the table (run inside the `book` database)
psql -U postgres -d book -c "\
CREATE TABLE IF NOT EXISTS notes (\
  id SERIAL PRIMARY KEY,\
  topic TEXT NOT NULL,\
  content TEXT,\
  book_title TEXT,\
  cover_url TEXT,\
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()\
);\
"
```

3. Start the server:

```powershell
node app.js
```

4. Open http://localhost:3000

Notes on authentication & pushing
- This repository was initialized locally and can be pushed to `https://github.com/Emmy-120/notes-taker.git`.
- If pushing fails due to authentication, create a personal access token and use it as your password when prompted, or set up SSH keys.

Contact
- If you want, I can also add GitHub Actions to run lint/tests and deploy the app.
