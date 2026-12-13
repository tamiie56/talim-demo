# talim-demo


## Accounts and the server

Sign-up, login, parent <-> student links, purchases and notices are handled by a small Node API in `server/`. Everything is stored in **Neon Postgres**; the tables are created automatically the first time the API runs.

### Local
1. Create a Neon project (neon.tech) and copy the connection string.
2. `cp .env.example .env` and paste it as `DATABASE_URL`.
3. `npm install`, then `npm run dev` (starts the site **and** the API). For other devices on your Wi-Fi: `npm run dev -- --host`.

### Deploy on Vercel
1. Push the project to GitHub and import it in Vercel (Framework: Vite, it is detected from `vercel.json`).
2. In the Vercel project: **Storage** -> **Create Database** -> **Neon** -> connect it to the project. This adds `DATABASE_URL` for you.
3. Redeploy. The API runs from `api/index.js`, the site is served from `dist/`.

### Other Node hosts
`npm run build`, then `DATABASE_URL=... npm start` (port `3000`, change with `PORT`). Behind a reverse proxy set `TRUST_PROXY=1` so login limits use the real visitor IP, and serve the site over https.

### Video upload
Two ways, chosen automatically:
- **Built in (no setup):** the browser sends the video in 3 MB pieces (Vercel allows 4.5 MB per request) and the server keeps it in the Neon database (`video_files`, `video_file_chunks`). Limits: **100 MB per video, 400 MB per teacher**, because the free database is only 0.5 GB and also holds everything else. Playback streams one piece at a time, only for the course's teacher and its students.
- **Vercel Blob (for bigger videos, up to 1 GB):** Vercel project -> **Storage** -> **Create** -> **Blob** -> connect it to the project (adds `BLOB_READ_WRITE_TOKEN`), redeploy. Locally put the same token in `.env`. Videos then go straight from the browser to Blob and are public links nobody can guess; they are deleted with the video or the course. Blob storage and traffic are billed by Vercel after its free allowance.

A video that is too big can always be added as a YouTube / Google Drive link instead.

### Notes
- Passwords are hashed with scrypt on the server. The login lives in an HttpOnly cookie.
- Login/signup rate limits are stored in the database, so they hold across serverless instances.
- Tables are defined in `server/schema.js`; the pages only talk to `src/lib/api.js`.

### Teacher panel
Teachers sign up at `/teacher/signup` (name, email or phone, subject, password) and log in at `/teacher/login`. The panel (`/teacher`) has: dashboard, **My courses** (add / edit / delete; courses show on the public course list and parents can buy them), **Students** (who joined), **Announcements** (a notice to everyone who joined a course), **Earnings** (sales of their courses) and Notices / Settings. Teacher data lives in the `users` and `teacher_courses` tables; an existing database is upgraded automatically on the first request.

### Inside a teacher's course
Open a course in the teacher panel (**My courses → Open**) to manage:
- **Classes (live classes):** press **Go live now** (students get a notice at once) or **Schedule for later**. The class link can be a Google Meet or Zoom link you paste, or a free room link made with one button (Jitsi Meet, no account needed to join). A class shows **Live now** from 10 minutes before it starts, and students get a **Join live class** button. Classes can be edited later (for example to add the link), and attendance is taken per class (present / late / absent).
- **Video lessons:** upload a video file (MP4, WebM or MOV) or paste a YouTube, Google Drive or Vimeo link. Students watch it inside the course. Uploads work with no setup (see below).
- **Homework:** set a last date and attach photos/PDFs (up to 5 files, 4 MB each). Students hand in with a note and their own photos/PDFs; the teacher sees who has and has not, and opens each file. Photos are shrunk in the browser before upload. Files are stored in the Neon database (`homework_files`), so keep an eye on the 0.5 GB free storage; only the teacher, the students of that course and the linked parents can open them.
- **Lecture notes:** text and/or a link to a PDF or document (files are linked, not uploaded).
- **Students:** attendance % and homework count per student.

Students open it from **My courses → Classes and homework** (join link, homework hand-in, notes, own attendance). Parents see each child's attendance, homework and next class on the child's report. Students get a notice when a class, homework or note is added. These features are for courses made by teachers on Talim; built-in demo courses have no teacher.
