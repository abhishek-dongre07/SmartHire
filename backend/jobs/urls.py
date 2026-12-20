from django.urls import path
from . import views

urlpatterns = [
    # Authentication
    path('register/', views.register, name='register'),
    path('login/', views.login, name='login'),
    path('profile/', views.user_profile, name='profile'),
    path('logout/', views.logout, name='logout'),

    # Company Management
    path('companies/', views.companies, name='companies'),
    path('companies/<int:pk>/', views.company_detail, name='company_detail'),

    # Public Jobs
    path('jobs/', views.job_list, name='job_list'),
    path('jobs/<int:pk>/', views.job_detail, name='job_detail'),

    # Recruiter Jobs
    path('recruiter/jobs/', views.recruiter_jobs, name='recruiter_jobs'),
    path('recruiter/jobs/<int:pk>/', views.recruiter_job_detail, name='recruiter_job_detail'),
    path('resumes/', views.resumes, name='resumes'),
    path('resumes/<int:resume_id>/match/<int:job_id>/', views.resume_match, name='resume_match'),
    path('applications/', views.applications, name='applications'),
    path('recruiter/applications/', views.recruiter_applications, name='recruiter_applications'),
path('recruiter/applications/<int:pk>/status/', views.update_application_status, name='update_application_status'),
path('recruiter/applications/<int:pk>/resume/', views.download_application_resume, name='download_application_resume'),
path('analytics/', views.analytics_dashboard, name='analytics_dashboard'),
path('analytics/chart/', views.analytics_chart, name='analytics_chart'),
]