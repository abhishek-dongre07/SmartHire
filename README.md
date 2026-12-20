# SmartHire – AI-Based Job Portal & Recruitment Management System

## Project Overview

SmartHire is a full-stack recruitment management platform designed to connect job seekers and recruiters. It integrates resume analysis, skill-based matching, job search, application tracking and recruitment analytics into a single platform.

## Key Features

### Job Seeker
- User registration and authentication
- Personal profile management
- Job search by skills, location, job type and salary
- PDF and DOCX resume upload
- AI-based resume skill matching
- Matched and missing skills analysis
- Online job applications
- Application status tracking

### Recruiter
- Company profile management
- Create, update and close job postings
- Candidate application management
- Resume downloading
- Shortlisting and interview status management

### Administrator
- Recruitment analytics dashboard
- User and company management
- Job and application statistics
- Visual analytics reports
- Downloadable analytics charts

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript, React.js, Bootstrap |
| Backend | Python, Django, Django REST Framework |
| AI Microservice | Flask, Scikit-learn |
| Database | MySQL, PyMySQL |
| Data Analytics | NumPy, Pandas, Matplotlib |
| Resume Processing | PyPDF, Python-docx |
| Authentication | REST Framework Token Authentication |
| Development Tools | VS Code, Git, GitHub, Vite |

## AI Resume Matching

The resume matching service uses skill extraction, TF-IDF vectorization and cosine similarity to compare resume content with job requirements.

The system provides:

- Skill match percentage
- Text similarity score
- Matched skills
- Missing skills

These scores are informational and do not represent an official ATS score or automated hiring decision.

## Project Architecture

```text
React Frontend
      |
Django REST API
      |
      +---- MySQL Database
      |
      +---- Flask AI Microservice
      |
      +---- Recruitment Analytics
```

## Project Structure

```text
smartHire/
├── backend/
│   ├── config/
│   ├── jobs/
│   └── manage.py
├── frontend/
│   ├── src/
│   └── package.json
├── ai_service/
│   └── app.py
├── seed_jobs.py
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/abhishek-dongre07/SmartHire.git
cd SmartHire
```

### 2. Create a Virtual Environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 3. Configure MySQL

Create a MySQL database and a dedicated database user with permissions on the SmartHire database.

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Update the database credentials and generate a secure Django secret key.

### 4. Apply Database Migrations

```powershell
python backend/manage.py migrate
python backend/manage.py createsuperuser
```

### 5. Load Demo Jobs

```powershell
python seed_jobs.py
```

### 6. Start Django Backend

```powershell
python backend/manage.py runserver
```

### 7. Start Flask AI Service

Open a separate terminal, activate the virtual environment and run:

```powershell
python ai_service/app.py
```

### 8. Start React Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

## Application URLs

| Service | URL |
|---|---|
| React Frontend | http://localhost:5173 |
| Django Backend | http://127.0.0.1:8000 |
| Flask AI Service | http://127.0.0.1:5001 |
| Django Admin | http://127.0.0.1:8000/admin/ |

## Security Features

- Token-based authentication
- Role-based access control
- Password validation
- Protected recruiter and administrator APIs
- Resume ownership validation
- Environment-based database credentials
- Private resume storage

## Testing

- React production build
- Django system configuration check
- Database migration check
- Authentication API testing
- Role-based permission testing
- Resume upload and matching testing
- Job application workflow testing

## Current Status and Limitations

SmartHire is a functional local-development portfolio project. The job listings and companies used for demonstration are fictional. Production deployment, comprehensive security auditing and independent clean-install testing have not been completed.

## Future Enhancements

- Email notifications
- Interview scheduling
- Verified recruiter accounts
- Advanced job recommendations
- Resume builder
- Cloud deployment

## Developerh

**Abhishek Dongre**

MCA Graduate | Full Stack Developer

- GitHub: https://github.com/abhishek-dongre07
- LinkedIn: https://linkedin.com/in/abhi-dongre07

---

Developed as a full-stack portfolio project integrating web development, artificial intelligence, REST APIs and data analytics.