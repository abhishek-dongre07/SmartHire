
import os
import sys
from pathlib import Path
from datetime import timedelta
from decimal import Decimal

BASE_DIR = Path(__file__).resolve().parent

sys.path.insert(0, str(BASE_DIR / "backend"))

os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "config.settings"
)

import django

django.setup()

from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone
from jobs.models import Profile, Company, Job


companies_data = [
    ("Demo TechNova Labs", "Hyderabad", "Software Development"),
    ("Demo CloudSphere Technologies", "Bangalore", "Cloud Computing"),
    ("Demo DataVision Systems", "Pune", "Data Analytics"),
    ("Demo CodeCraft Solutions", "Nagpur", "IT Services"),
    ("Demo NexaByte Digital", "Mumbai", "Web Development"),
    ("Demo InnovateX Labs", "Chennai", "Artificial Intelligence"),
    ("Demo PixelWave Software", "Indore", "Software Development"),
    ("Demo FutureStack Technologies", "Noida", "IT Consulting"),
    ("Demo QuantumBridge Systems", "Gurgaon", "Cyber Security"),
    ("Demo SmartLogic Infotech", "Bhopal", "Information Technology"),
]


jobs_data = [
    ("Python Developer", "Python, SQL, Git", 300000, 600000),
    ("Django Developer", "Python, Django, MySQL, REST API", 350000, 700000),
    ("Flask Developer", "Python, Flask, SQL, REST API", 300000, 650000),
    ("Python Full Stack Developer", "Python, Django, React, MySQL", 400000, 800000),
    ("Junior Python Developer", "Python, OOP, SQL", 250000, 450000),

    ("MERN Stack Developer", "MongoDB, Express, React, Node.js", 400000, 800000),
    ("React Developer", "React, JavaScript, HTML, CSS", 300000, 650000),
    ("Node.js Developer", "Node.js, Express, MongoDB", 350000, 700000),
    ("Frontend Developer", "HTML, CSS, JavaScript, Bootstrap", 250000, 550000),
    ("Backend Developer", "Python, Node.js, SQL, REST API", 350000, 750000),

    ("Java Developer", "Java, OOP, JDBC, SQL", 300000, 600000),
    ("Java Full Stack Developer", "Java, Spring Boot, React, MySQL", 400000, 850000),
    ("Spring Boot Developer", "Java, Spring Boot, REST API", 400000, 800000),
    ("Junior Java Developer", "Java, OOP, SQL", 250000, 450000),
    ("Software Engineer", "Python, Java, DSA, Git", 350000, 750000),

    ("Data Analyst", "Python, Pandas, Excel, SQL, Power BI", 300000, 650000),
    ("Data Scientist", "Python, NumPy, Pandas, Machine Learning", 500000, 1000000),
    ("Business Analyst", "Excel, SQL, Power BI, Communication", 350000, 700000),
    ("Power BI Developer", "Power BI, DAX, SQL, Excel", 350000, 750000),
    ("Tableau Developer", "Tableau, SQL, Excel", 350000, 700000),

    ("Software Tester", "Manual Testing, SQL, SDLC, STLC", 250000, 500000),
    ("Automation Tester", "Selenium, Python, Java, Testing", 350000, 700000),
    ("QA Engineer", "Testing, API Testing, Postman, SQL", 300000, 650000),
    ("Manual Testing Engineer", "Manual Testing, Test Cases, Jira", 250000, 450000),
    ("API Tester", "Postman, REST API, SQL, Testing", 300000, 600000),

    ("DevOps Engineer", "Docker, Kubernetes, Jenkins, Linux", 450000, 900000),
    ("AWS Cloud Engineer", "AWS, Linux, EC2, S3", 400000, 850000),
    ("Azure Cloud Engineer", "Azure, Linux, Networking", 400000, 850000),
    ("Cloud Support Engineer", "AWS, Networking, Linux", 300000, 650000),
    ("Linux Administrator", "Linux, Bash, Networking", 300000, 600000),

    ("Machine Learning Engineer", "Python, Scikit-learn, NumPy, Pandas", 500000, 1000000),
    ("AI Engineer", "Python, NLP, Machine Learning", 500000, 1100000),
    ("NLP Developer", "Python, NLP, Scikit-learn", 450000, 900000),
    ("Computer Vision Engineer", "Python, OpenCV, Deep Learning", 450000, 950000),
    ("Data Engineer", "Python, SQL, ETL, Apache Spark", 450000, 900000),

    ("UI Developer", "HTML, CSS, JavaScript, Figma", 300000, 600000),
    ("UI UX Designer", "Figma, Prototyping, UI Design", 300000, 650000),
    ("Web Developer", "HTML, CSS, JavaScript, Bootstrap", 250000, 500000),
    ("PHP Developer", "PHP, MySQL, HTML, CSS", 250000, 550000),
    ("WordPress Developer", "WordPress, PHP, CSS, MySQL", 250000, 500000),

    ("Database Developer", "SQL, MySQL, Oracle, PL/SQL", 350000, 700000),
    ("SQL Developer", "SQL, Oracle, MySQL", 300000, 650000),
    ("Database Administrator", "MySQL, Oracle, SQL, Backup", 400000, 800000),
    ("MongoDB Developer", "MongoDB, Node.js, JavaScript", 350000, 700000),
    ("Cyber Security Analyst", "Networking, Linux, Security", 400000, 850000),

    ("Python Developer Intern", "Python, OOP, SQL", 120000, 240000),
    ("Web Development Intern", "HTML, CSS, JavaScript", 120000, 240000),
    ("Data Analyst Intern", "Python, Excel, Pandas, SQL", 120000, 240000),
    ("Software Developer Intern", "Python, Java, Git", 120000, 240000),
    ("Full Stack Developer Intern", "React, Django, MySQL", 120000, 300000),
]


@transaction.atomic
def seed_jobs():

    recruiter, created = User.objects.get_or_create(
        username="smarthire_demo_recruiter",
        defaults={
            "email": "demo-recruiter@example.com",
            "is_active": False,
        }
    )

    if created:
        recruiter.set_unusable_password()
        recruiter.save()

    if recruiter.is_active or recruiter.has_usable_password():
        raise RuntimeError(
            "Demo recruiter username already belongs to an active account."
        )

    Profile.objects.get_or_create(
        user=recruiter,
        defaults={"role": "recruiter"}
    )

    companies = []

    for name, location, industry in companies_data:

        company, _ = Company.objects.get_or_create(
            recruiter=recruiter,
            name=name,
            defaults={
                "location": location,
                "industry": industry,
                "description": (
                    "Fictional company created for the "
                    "SmartHire educational project."
                ),
            }
        )

        companies.append(company)

    created_count = 0
    existing_count = 0

    for index, job_data in enumerate(jobs_data):

        title, skills, salary_min, salary_max = job_data

        company = companies[index % len(companies)]

        is_internship = "Intern" in title

        job_type = (
            "internship" if is_internship
            else "remote" if index % 7 == 0
            else "part_time" if index % 11 == 0
            else "contract" if index % 13 == 0
            else "full_time"
        )

        experience = (
            0 if is_internship or index % 3 == 0
            else index % 3
        )

        description = (
            f"DEMO JOB - Not a real vacancy.\n\n"
            f"{company.name} is a fictional company "
            f"seeking a {title} for demonstration purposes.\n\n"
            f"Required Skills: {skills}.\n\n"
            f"Responsibilities:\n"
            f"- Work on relevant software and technology projects.\n"
            f"- Collaborate with team members.\n"
            f"- Develop, test and maintain solutions.\n"
            f"- Learn modern tools and technologies.\n\n"
            f"Experience Required: {experience} year(s).\n"
            f"Location: {company.location}.\n"
            f"Salary: INR {salary_min:,} - {salary_max:,} per year.\n"
            f"This listing is for educational use only."
        )

        job, created = Job.objects.get_or_create(
            company=company,
            title=title,
            defaults={
                "description": description,
                "required_skills": skills,
                "location": company.location,
                "job_type": job_type,
                "salary_min": Decimal(salary_min),
                "salary_max": Decimal(salary_max),
                "experience_required": experience,
                "vacancies": (index % 10) + 1,
                "is_active": True,
                "deadline": (
                    timezone.localdate() + timedelta(days=90)
                ),
            }
        )

        if created:
            created_count += 1
            print(f"ADDED: {title}")
        else:
            existing_count += 1
            print(f"EXISTS: {title}")

    print("\n" + "=" * 50)
    print("SMARTHIRE DEMO DATA COMPLETED")
    print("=" * 50)
    print(f"New demo jobs: {created_count}")
    print(f"Existing demo jobs: {existing_count}")
    print(f"Total companies: {Company.objects.count()}")
    print(f"Total jobs: {Job.objects.count()}")
    print("=" * 50)


if __name__ == "__main__":
    seed_jobs()
