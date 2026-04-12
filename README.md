# 🚀 SlidesBuzz

**Interactive Classroom Engagement Platform**  
*Turning static presentations into real-time interactive experiences.*

---

## 📖 Overview

SlidesBuzz is a powerful, real-time engagement platform designed for instructors and students. It allows instructors to upload PDF slides, add interactive questions, and track student comprehension through live leaderboards and instant feedback. 

Built with **TypeScript**, **React**, and **Supabase (PostgreSQL)**, SlidesBuzz provides a seamless, high-performance classroom tool that works across all devices.

---

## ✨ Key Features

- 📄 **PDF Slide Sync**: Upload and present PDFs directly. Students see what you see.
- ❓ **Real-time Questions**: Insert multiple-choice questions on any slide.
- 🏆 **Live Leaderboard**: Energize the classroom with gamified competition.
- 📱 **QR & Code Access**: Instant join for students—no app install required.
- 🔐 **Role-Based Auth**: Secure Dashboards for Instructors and tailored views for Students.
- 📊 **Tailored Sessions**: Pre-plan sessions or create them on the fly.

---

## 🖼️ Visual Proof

### 📊 Instructor Dashboard
A centralized hub for managing sessions, subjects, and analytics.
![Dashboard Assets](./public/assets/images/dashboard.png)

### 📱 Student Experience
Optimized for mobile with instant response and live status updates.
![Student View Assets](./public/assets/images/student.png)

### 🏆 Gamified Competition
Keep students engaged with vibrant, real-time leaderboards.
![Leaderboard Assets](./public/assets/images/leaderboard.png)

---

## 🛠️ Tech Stack

- **Frontend**: [React](https://reactjs.org/) + [Vite](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Database/Backend**: [Supabase](https://supabase.com/) (PostgreSQL + Realtime)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) + [Shadcn UI](https://ui.shadcn.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **PDF Handling**: [PDF.js](https://mozilla.github.io/pdf.js/)

---

## ⚙️ Setup & Installation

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

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](./LICENSE) file for details.

---

## 🧠 Why SlidesBuzz?

SlidesBuzz was created to solve the "engagement gap" in digital learning. Unlike standard presentation tools, it puts the student in the center of the experience, providing immediate feedback loops that help instructors adapt their teaching in real-time.

---

### 👨‍💻 Author
**Mariam Khalid**  
[GitHub](https://github.com/mariamkhalid01) | [LinkedIn](https://linkedin.com)
