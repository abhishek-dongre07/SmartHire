from django.contrib import admin
from .models import Profile, Company, Job, Resume, Application


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'role', 'location', 'experience')
    list_filter = ('role', 'location')
    search_fields = ('user__username', 'skills', 'location')


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ('name', 'recruiter', 'industry', 'location')
    search_fields = ('name', 'industry', 'location')
    list_filter = ('industry',)


@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = (
        'title', 'company', 'location', 'job_type',
        'salary_min', 'salary_max', 'vacancies', 'is_active'
    )
    list_filter = ('job_type', 'location', 'is_active')
    search_fields = ('title', 'company__name', 'required_skills')
    list_editable = ('is_active',)


@admin.register(Resume)
class ResumeAdmin(admin.ModelAdmin):
    list_display = ('user', 'uploaded_at')
    search_fields = ('user__username', 'extracted_skills')


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = (
        'applicant', 'job', 'status',
        'match_score', 'applied_at'
    )
    list_filter = ('status', 'applied_at')
    search_fields = ('applicant__username', 'job__title')
    list_editable = ('status',)
    readonly_fields = ('match_score',)