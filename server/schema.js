// Database tables. Created automatically the first time the API runs (see ensureSchema in api.js).
export const LAST_TABLE = "course_cancel_requests"; // created last: if it exists, everything before it does too

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id text PRIMARY KEY,
    role text NOT NULL,
    name text NOT NULL,
    ident text NOT NULL UNIQUE,
    ident_type text NOT NULL,
    hash text NOT NULL,
    phone text NOT NULL DEFAULT '',
    class_slug text,
    subject text NOT NULL DEFAULT '',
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
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key text PRIMARY KEY,
    n integer NOT NULL,
    reset_at bigint NOT NULL
  )`,
  // teacher accounts (also upgrades a database made before the teacher panel existed)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS subject text NOT NULL DEFAULT ''`,
  `ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check`,
  `ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('student','parent','teacher'))`,
  `CREATE TABLE IF NOT EXISTS teacher_courses (
    seq bigserial,
    id text PRIMARY KEY,
    teacher_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category text NOT NULL,
    title text NOT NULL,
    description text NOT NULL DEFAULT '',
    price integer NOT NULL,
    old_price integer NOT NULL DEFAULT 0,
    lessons integer NOT NULL,
    hours integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS teacher_courses_teacher_idx ON teacher_courses(teacher_id)`,
  // what a teacher puts inside a course: classes (+ attendance), homework (+ submissions), lecture notes
  `CREATE TABLE IF NOT EXISTS course_sessions (
    seq bigserial,
    id text PRIMARY KEY,
    course_id text NOT NULL REFERENCES teacher_courses(id) ON DELETE CASCADE,
    title text NOT NULL,
    starts_at timestamptz NOT NULL,
    link text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS course_sessions_course_idx ON course_sessions(course_id)`,
  `CREATE TABLE IF NOT EXISTS attendance (
    session_id text NOT NULL REFERENCES course_sessions(id) ON DELETE CASCADE,
    student_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status text NOT NULL CHECK (status IN ('present','absent','late')),
    PRIMARY KEY (session_id, student_id)
  )`,
  `CREATE INDEX IF NOT EXISTS attendance_student_idx ON attendance(student_id)`,
  `CREATE TABLE IF NOT EXISTS homework (
    seq bigserial,
    id text PRIMARY KEY,
    course_id text NOT NULL REFERENCES teacher_courses(id) ON DELETE CASCADE,
    title text NOT NULL,
    details text NOT NULL DEFAULT '',
    due_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS homework_course_idx ON homework(course_id)`,
  `CREATE TABLE IF NOT EXISTS homework_submissions (
    homework_id text NOT NULL REFERENCES homework(id) ON DELETE CASCADE,
    student_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    note text NOT NULL DEFAULT '',
    submitted_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (homework_id, student_id)
  )`,
  `CREATE INDEX IF NOT EXISTS homework_submissions_student_idx ON homework_submissions(student_id)`,
  `CREATE TABLE IF NOT EXISTS lecture_notes (
    seq bigserial,
    id text PRIMARY KEY,
    course_id text NOT NULL REFERENCES teacher_courses(id) ON DELETE CASCADE,
    title text NOT NULL,
    body text NOT NULL DEFAULT '',
    link text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS lecture_notes_course_idx ON lecture_notes(course_id)`,
  // photos and PDFs on homework: the teacher's attachments (student_id is null) and what students hand in
  `CREATE TABLE IF NOT EXISTS homework_files (
    id text PRIMARY KEY,
    homework_id text NOT NULL REFERENCES homework(id) ON DELETE CASCADE,
    student_id text REFERENCES users(id) ON DELETE CASCADE,
    uploader_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    mime text NOT NULL,
    size integer NOT NULL,
    data bytea NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS homework_files_hw_idx ON homework_files(homework_id)`,
  // links on homework (Google Drive, YouTube, any website): the teacher's (student_id is null) and what students hand in.
  `CREATE TABLE IF NOT EXISTS homework_links (
    id text PRIMARY KEY,
    homework_id text NOT NULL REFERENCES homework(id) ON DELETE CASCADE,
    student_id text REFERENCES users(id) ON DELETE CASCADE,
    uploader_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    url text NOT NULL,
    title text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS homework_links_hw_idx ON homework_links(homework_id)`,
  // recorded video lessons: the teacher adds a link (YouTube, Google Drive, Vimeo ...) and students watch it inside the course.
  `CREATE TABLE IF NOT EXISTS course_videos (
    seq bigserial,
    id text PRIMARY KEY,
    course_id text NOT NULL REFERENCES teacher_courses(id) ON DELETE CASCADE,
    title text NOT NULL,
    details text NOT NULL DEFAULT '',
    url text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS course_videos_course_idx ON course_videos(course_id)`,
  // video files uploaded without Vercel Blob: kept in the database, cut into 3 MB pieces (a request or an answer on Vercel may be 4.5 MB at most)
  `CREATE TABLE IF NOT EXISTS video_files (
    id text PRIMARY KEY,
    course_id text NOT NULL REFERENCES teacher_courses(id) ON DELETE CASCADE,
    uploader_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    mime text NOT NULL,
    size bigint NOT NULL,
    complete boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS video_file_chunks (
    file_id text NOT NULL REFERENCES video_files(id) ON DELETE CASCADE,
    idx integer NOT NULL,
    data bytea NOT NULL,
    PRIMARY KEY (file_id, idx)
  )`,
  // a teacher's private note about one of their students
  `CREATE TABLE IF NOT EXISTS student_remarks (
    teacher_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (teacher_id, student_id)
  )`,
  // announcements to a course (students also get a notice), with optional comments like Google Classroom
  `CREATE TABLE IF NOT EXISTS announcements (
    seq bigserial,
    id text PRIMARY KEY,
    teacher_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id text NOT NULL REFERENCES teacher_courses(id) ON DELETE CASCADE,
    title text NOT NULL,
    body text NOT NULL,
    allow_comments boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS announcements_course_idx ON announcements(course_id)`,
  `CREATE TABLE IF NOT EXISTS announcement_comments (
    seq bigserial,
    id text PRIMARY KEY,
    announcement_id text NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS announcement_comments_ann_idx ON announcement_comments(announcement_id)`,
  // files attached to a lecture note (any kind except programs and web pages)
  `CREATE TABLE IF NOT EXISTS note_files (
    id text PRIMARY KEY,
    note_id text NOT NULL REFERENCES lecture_notes(id) ON DELETE CASCADE,
    uploader_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    mime text NOT NULL,
    size integer NOT NULL,
    data bytea NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS note_files_note_idx ON note_files(note_id)`,
  // a comment can answer one particular comment (the comment it answers may be deleted later: the link just goes away)
  `ALTER TABLE announcement_comments ADD COLUMN IF NOT EXISTS reply_to text REFERENCES announcement_comments(id) ON DELETE SET NULL`,
  // who was mentioned (@name): in an announcement itself (comment_id is null) or in one of its comments. Created last, so an existing database that only has the tables above gets it too
  `CREATE TABLE IF NOT EXISTS announcement_mentions (
    announcement_id text NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
    comment_id text REFERENCES announcement_comments(id) ON DELETE CASCADE,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS announcement_mentions_ann_idx ON announcement_mentions(announcement_id)`,
  // a student with a parent linked asks that parent to cancel a course the parent bought. Created last, so an existing database gets it too
  `CREATE TABLE IF NOT EXISTS ${LAST_TABLE} (
    seq bigserial,
    id text PRIMARY KEY,
    student_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (student_id, course_id)
  )`,
  `CREATE INDEX IF NOT EXISTS course_cancel_requests_student_idx ON course_cancel_requests(student_id)`,
];
