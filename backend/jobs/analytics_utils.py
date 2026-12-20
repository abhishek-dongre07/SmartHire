import pandas as pd
import numpy as np

from .models import Profile, Company, Job, Application


def generate_analytics():

    jobs = pd.DataFrame(
        list(Job.objects.values(
            "id",
            "title",
            "job_type",
            "location",
            "salary_min",
            "salary_max",
            "is_active"
        ))
    )

    applications = pd.DataFrame(
        list(Application.objects.values(
            "id",
            "status",
            "job_id"
        ))
    )

    job_types = {}
    job_locations = {}
    application_status = {}
    average_salary = 0

    if not jobs.empty:

        job_types = jobs["job_type"].value_counts().to_dict()

        job_locations = jobs["location"].value_counts().to_dict()

        salaries = (
            jobs["salary_min"].astype(float) +
            jobs["salary_max"].astype(float)
        ) / 2

        average_salary = round(float(np.mean(salaries)), 2)

    if not applications.empty:

        application_status = (
            applications["status"].value_counts().to_dict()
        )

    return {
        "total_users": Profile.objects.count(),
        "total_jobseekers": Profile.objects.filter(
            role="jobseeker"
        ).count(),
        "total_recruiters": Profile.objects.filter(
            role="recruiter"
        ).count(),
        "total_companies": Company.objects.count(),
        "total_jobs": Job.objects.count(),
        "active_jobs": Job.objects.filter(
            is_active=True
        ).count(),
        "total_applications": Application.objects.count(),
        "average_salary": average_salary,
        "job_types": job_types,
        "job_locations": job_locations,
        "application_status": application_status
    }