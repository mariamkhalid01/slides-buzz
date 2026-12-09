<img src="assets/readme-studio.svg" width="100%" alt="SlidesBuzz — project banner" />

# SlidesBuzz

[Live demo](https://slidesbuzz.vercel.app/) · [Features](#features)

Turn static slides into live, interactive lectures — real-time quizzes, leaderboards, and instant engagement, no extra app needed for students.

🔗 **Live demo:** https://slidesbuzz.vercel.app/

## What it does

Instructors insert quiz questions directly into their slides. 
Students join instantly via a code or QR scan and answer in real time, while a live leaderboard keeps the room engaged.

## Features

- Slide-based question insertion with timed quizzes
- Join via code or QR — no account needed for students
- Real-time leaderboard
- Role-based access (Instructor / Student)
- CSV export of results
- Mobile-friendly

## Tech Stack

TypeScript · React · PostgreSQL

---

## Setup & Installation

### 1. Clone the repository
```bash
git clone https://github.com/mariamkhalid01/slides-buzz.git
cd slides-buzz
```

### 2. Install dependencies
```bash
npm install
```

### 3. Environment Variables
Create a `.env` file from the template:
```bash
cp .env.example .env
```
Fill in your Supabase credentials:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_SUPABASE_PROJECT_ID=your-project-id
```

### 4. Database Setup
Execute the SQL found in [`supabase/run-in-supabase-sql-editor.sql`](./supabase/run-in-supabase-sql-editor.sql) in your Supabase SQL Editor to initialize the schema and RLS policies.

### 5. Run Locally
```bash
npm run dev
```

---

## Why SlidesBuzz?

SlidesBuzz was created to solve the "engagement gap" in digital learning. Unlike standard presentation tools, it puts the student in the center of the experience, providing immediate feedback loops that help instructors adapt their teaching in real-time.

---


## Author

[Mariam Khalid](https://github.com/mariamkhalid01) — [Portfolio](https://mariamkhalid-portfolio.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/mariam-khalid-a0015a21a)

---

Part of [Mariam Khalid's project studio](https://github.com/mariamkhalid01).
