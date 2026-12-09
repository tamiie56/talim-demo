// Database tables. Created automatically the first time the API runs (see ensureSchema in api.js).
export const LAST_TABLE = "rate_limits"; // created last: if it exists, everything before it does too

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id text PRIMARY KEY,
    role text NOT NULL CHECK (role IN ('student','parent')),
    name text NOT NULL,
    ident text NOT NULL UNIQUE,
    ident_type text NOT NULL,
    hash text NOT NULL,
    phone text NOT NULL DEFAULT '',
    class_slug text,
    school text NOT NULL DEFAULT '',
    code text UNIQUE,
    prefs jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_active_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at bigint NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS links (
    seq bigserial,
    id text PRIMARY KEY,
    parent_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (parent_id, student_id)
  )`,
  `CREATE INDEX IF NOT EXISTS links_student_idx ON links(student_id)`,
  `CREATE TABLE IF NOT EXISTS requests (
    seq bigserial,
    id text PRIMARY KEY,
    parent_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (parent_id, student_id)
  )`,
  `CREATE INDEX IF NOT EXISTS requests_student_idx ON requests(student_id)`,
  `CREATE TABLE IF NOT EXISTS purchases (
    seq bigserial,
    id text PRIMARY KEY,
    parent_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id text NOT NULL,
    price integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (student_id, course_id)
  )`,
  `CREATE INDEX IF NOT EXISTS purchases_parent_idx ON purchases(parent_id)`,
  `CREATE TABLE IF NOT EXISTS goals (
    student_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    minutes integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS notices (
    seq bigserial PRIMARY KEY,
    id text NOT NULL UNIQUE,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    read boolean NOT NULL DEFAULT false,
    title text NOT NULL,
    body text NOT NULL,
    vars jsonb
  )`,
  `CREATE INDEX IF NOT EXISTS notices_user_idx ON notices(user_id, seq DESC)`,
  `CREATE TABLE IF NOT EXISTS ${LAST_TABLE} (
    key text PRIMARY KEY,
    n integer NOT NULL,
    reset_at bigint NOT NULL
  )`,
];
