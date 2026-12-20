from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction, IntegrityError

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from rest_framework import status

from .models import Profile
from .serializers import ProfileSerializer


# User Registration
@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):

    username = str(request.data.get('username', '')).strip()
    email = str(request.data.get('email', '')).strip()
    password = request.data.get('password', '')
    role = request.data.get('role', 'jobseeker')

    if not username or not email or not password:
        return Response(
            {'error': 'All fields are required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if role not in ['jobseeker', 'recruiter']:
        return Response(
            {'error': 'Invalid role'},
            status=status.HTTP_400_BAD_REQUEST
        )

    user = User(username=username, email=email)

    try:
        user.full_clean(exclude=['password'])
        validate_password(password, user)
    except ValidationError as e:
        return Response(
            {'error': e.messages},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        with transaction.atomic():
            user.set_password(password)
            user.save()

            Profile.objects.create(
                user=user,
                role=role
            )

            token = Token.objects.create(user=user)

    except IntegrityError:
        return Response(
            {'error': 'Username already exists'},
            status=status.HTTP_400_BAD_REQUEST
        )

    return Response({
        'message': 'Registration successful',
        'token': token.key,
        'username': user.username,
        'role': role
    }, status=status.HTTP_201_CREATED)


# User Login
@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):

    username = request.data.get('username')
    password = request.data.get('password')

    user = authenticate(
        username=username,
        password=password
    )

    if user is None:
        return Response(
            {'error': 'Invalid username or password'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    token, created = Token.objects.get_or_create(user=user)

    profile = Profile.objects.filter(user=user).first()

    return Response({
        'message': 'Login successful',
        'token': token.key,
        'username': user.username,
        'role': 'admin' if user.is_superuser else (
            profile.role if profile else 'jobseeker'
        )
    })


# User Profile
@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def user_profile(request):

    profile, created = Profile.objects.get_or_create(
        user=request.user
    )

    if request.method == 'GET':
        serializer = ProfileSerializer(profile)
        return Response(serializer.data)

    serializer = ProfileSerializer(
        profile,
        data=request.data,
        partial=True
    )

    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# User Logout
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout(request):

    Token.objects.filter(user=request.user).delete()

    return Response({
        'message': 'Logout successful'
    })

from django.db.models import Q
from django.utils import timezone
from .models import Company, Job
from .serializers import CompanySerializer, JobSerializer


# Check Recruiter Role
def is_recruiter(user):
    return Profile.objects.filter(
        user=user,
        role='recruiter'
    ).exists()


# Company List and Creation
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def companies(request):

    if not is_recruiter(request.user):
        return Response(
            {'error': 'Recruiter access required'},
            status=403
        )

    if request.method == 'GET':
        data = Company.objects.filter(
            recruiter=request.user
        )
        serializer = CompanySerializer(data, many=True)
        return Response(serializer.data)

    serializer = CompanySerializer(data=request.data)

    if serializer.is_valid():
        serializer.save(recruiter=request.user)
        return Response(serializer.data, status=201)

    return Response(serializer.errors, status=400)


# Company Update
@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def company_detail(request, pk):

    company = Company.objects.filter(
        pk=pk,
        recruiter=request.user
    ).first()

    if not company or not is_recruiter(request.user):
        return Response(
            {'error': 'Company not found'},
            status=404
        )

    if request.method == 'GET':
        return Response(CompanySerializer(company).data)

    serializer = CompanySerializer(
        company,
        data=request.data,
        partial=True
    )

    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)

    return Response(serializer.errors, status=400)



@api_view(["GET"])
@permission_classes([AllowAny])
def job_list(request):

    jobs = Job.objects.filter(
        is_active=True
    ).filter(
        Q(deadline__isnull=True) |
        Q(deadline__gte=timezone.localdate())
    ).select_related("company")

    search = request.query_params.get("search", "").strip()
    location = request.query_params.get("location", "").strip()
    job_type = request.query_params.get("job_type", "").strip()
    min_salary = request.query_params.get("min_salary", "").strip()

    if search:
        jobs = jobs.filter(
            Q(title__icontains=search) |
            Q(required_skills__icontains=search) |
            Q(company__name__icontains=search)
        )

    if location:
        jobs = jobs.filter(location__icontains=location)

    if job_type:
        jobs = jobs.filter(job_type=job_type)

    if min_salary:
        try:
            salary = int(min_salary)

            if salary < 0 or salary > 9999999999:
                raise ValueError

            jobs = jobs.filter(salary_min__gte=salary)

        except ValueError:
            return Response(
                {"error": "Invalid minimum salary."},
                status=status.HTTP_400_BAD_REQUEST
            )

    serializer = JobSerializer(jobs, many=True)

    return Response(serializer.data)



# Public Job Details
@api_view(['GET'])
@permission_classes([AllowAny])
def job_detail(request, pk):

    job = Job.objects.filter(
        pk=pk,
        is_active=True
    ).filter(
        Q(deadline__isnull=True) |
        Q(deadline__gte=timezone.localdate())
    ).first()

    if not job:
        return Response(
            {'error': 'Job not found'},
            status=404
        )

    return Response(JobSerializer(job).data)


# Recruiter Job Management
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def recruiter_jobs(request):

    if not is_recruiter(request.user):
        return Response(
            {'error': 'Recruiter access required'},
            status=403
        )

    if request.method == 'GET':
        jobs = Job.objects.filter(
            company__recruiter=request.user
        )
        return Response(JobSerializer(jobs, many=True).data)

    serializer = JobSerializer(data=request.data)

    if serializer.is_valid():

        company = serializer.validated_data['company']

        if company.recruiter_id != request.user.id:
            return Response(
                {'error': 'You do not own this company'},
                status=403
            )

        serializer.save()
        return Response(serializer.data, status=201)

    return Response(serializer.errors, status=400)


# Recruiter Job Update and Close
@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def recruiter_job_detail(request, pk):

    if not is_recruiter(request.user):
        return Response(
            {'error': 'Recruiter access required'},
            status=403
        )

    job = Job.objects.filter(
        pk=pk,
        company__recruiter=request.user
    ).first()

    if not job:
        return Response(
            {'error': 'Job not found'},
            status=404
        )

    if request.method == 'GET':
        return Response(JobSerializer(job).data)

    if request.method == 'DELETE':
        job.is_active = False
        job.save(update_fields=['is_active'])

        return Response({
            'message': 'Job closed successfully'
        })

    serializer = JobSerializer(
        job,
        data=request.data,
        partial=True
    )

    if serializer.is_valid():

        company = serializer.validated_data.get(
            'company', job.company
        )

        if company.recruiter_id != request.user.id:
            return Response(
                {'error': 'You do not own this company'},
                status=403
            )

        serializer.save()
        return Response(serializer.data)

    return Response(serializer.errors, status=400)


# Resume Upload and Management API

from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.decorators import parser_classes
from .models import Resume
from .serializers import ResumeSerializer
from .resume_utils import extract_resume_text


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def resumes(request):

    if request.method == "GET":

        user_resumes = Resume.objects.filter(
            user=request.user
        ).order_by("-uploaded_at")

        serializer = ResumeSerializer(
            user_resumes,
            many=True
        )

        return Response(serializer.data)

    serializer = ResumeSerializer(data=request.data)

    if serializer.is_valid():

        uploaded_file = serializer.validated_data["file"]

        try:
            extracted_text = extract_resume_text(uploaded_file)

        except Exception:
            return Response(
                {
                    "error": "Unable to extract readable text from resume."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer.save(
            user=request.user,
            extracted_text=extracted_text
        )

        return Response(
            {
                "message": "Resume uploaded successfully",
                "resume": serializer.data,
                "extracted_characters": len(extracted_text)
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )
# AI Resume Matching API

from .ai_utils import calculate_resume_match


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def resume_match(request, resume_id, job_id):

    resume = Resume.objects.filter(
        id=resume_id,
        user=request.user
    ).first()

    if not resume:
        return Response(
            {"error": "Resume not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    job = Job.objects.filter(
        id=job_id,
        is_active=True
    ).filter(
        Q(deadline__isnull=True) |
        Q(deadline__gte=timezone.localdate())
    ).first()

    if not job:
        return Response(
            {"error": "Job not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    if not job.required_skills.strip():
        return Response(
            {"error": "Job has no required skills"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        result = calculate_resume_match(
            resume.extracted_text,
            job.required_skills
        )

    except RuntimeError:
        return Response(
            {"error": "AI matching service is unavailable"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    return Response({
        "resume_id": resume.id,
        "job_id": job.id,
        "job_title": job.title,
        "company": job.company.name,
        "analysis": result
    })

# Job Application API

from .models import Application
from .serializers import ApplicationSerializer


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def applications(request):

    if not Profile.objects.filter(
        user=request.user,
        role="jobseeker"
    ).exists():

        return Response(
            {"error": "Only job seekers can apply"},
            status=status.HTTP_403_FORBIDDEN
        )

    if request.method == "GET":

        user_applications = Application.objects.filter(
            applicant=request.user
        ).order_by("-applied_at")

        serializer = ApplicationSerializer(
            user_applications,
            many=True
        )

        return Response(serializer.data)

    serializer = ApplicationSerializer(data=request.data)

    if not serializer.is_valid():

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    job = serializer.validated_data["job"]
    resume = serializer.validated_data["resume"]

    if resume.user_id != request.user.id:

        return Response(
            {"error": "Invalid resume"},
            status=status.HTTP_403_FORBIDDEN
        )

    if not job.is_active or (
        job.deadline and job.deadline < timezone.localdate()
    ):

        return Response(
            {"error": "This job is closed"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if Application.objects.filter(
        applicant=request.user,
        job=job
    ).exists():

        return Response(
            {"error": "You have already applied for this job"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        with transaction.atomic():

            serializer.save(
                applicant=request.user,
                status="pending"
            )

    except IntegrityError:

        return Response(
            {"error": "Application could not be created or already exists"},
            status=status.HTTP_400_BAD_REQUEST
        )

    return Response(
        {
            "message": "Job application submitted successfully",
            "application": serializer.data
        },
        status=status.HTTP_201_CREATED
    )

    # Recruiter Application Management API

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def recruiter_applications(request):

    if not is_recruiter(request.user):
        return Response(
            {"error": "Recruiter access required"},
            status=status.HTTP_403_FORBIDDEN
        )

    received_applications = Application.objects.filter(
        job__company__recruiter=request.user
    ).select_related(
        "applicant", "job", "resume"
    ).order_by("-applied_at")

    serializer = ApplicationSerializer(
        received_applications,
        many=True
    )

    return Response(serializer.data)


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def update_application_status(request, pk):

    if not is_recruiter(request.user):
        return Response(
            {"error": "Recruiter access required"},
            status=status.HTTP_403_FORBIDDEN
        )

    application = Application.objects.filter(
        id=pk,
        job__company__recruiter=request.user
    ).first()

    if not application:
        return Response(
            {"error": "Application not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    new_status = request.data.get("status")

    allowed_statuses = [
        "pending",
        "reviewed",
        "shortlisted",
        "interview",
        "selected",
        "rejected"
    ]

    if new_status not in allowed_statuses:
        return Response(
            {"error": "Invalid application status"},
            status=status.HTTP_400_BAD_REQUEST
        )

    application.status = new_status
    application.save(
        update_fields=["status", "updated_at"]
    )

    return Response({
        "message": "Application status updated successfully",
        "application": ApplicationSerializer(application).data
    })

# Secure Resume Download API

from django.http import FileResponse
from pathlib import Path


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def download_application_resume(request, pk):

    if not is_recruiter(request.user):
        return Response(
            {"error": "Recruiter access required"},
            status=status.HTTP_403_FORBIDDEN
        )

    application = Application.objects.filter(
        id=pk,
        job__company__recruiter=request.user
    ).select_related("resume").first()

    if not application:
        return Response(
            {"error": "Application not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    resume = application.resume

    try:
        resume_file = resume.file.open("rb")

        return FileResponse(
            resume_file,
            as_attachment=True,
            filename=Path(resume.file.name).name
        )

    except (FileNotFoundError, OSError):
        return Response(
            {"error": "Resume file not found"},
            status=status.HTTP_404_NOT_FOUND
        )

    # Admin Analytics Dashboard API

from .analytics_utils import generate_analytics
from rest_framework.permissions import IsAdminUser


@api_view(["GET"])
@permission_classes([IsAdminUser])
def analytics_dashboard(request):

    data = generate_analytics()

    return Response(data)

# Analytics Chart API

from .chart_utils import generate_analytics_chart


@api_view(["GET"])
@permission_classes([IsAdminUser])
def analytics_chart(request):

    chart = generate_analytics_chart()

    return FileResponse(
        chart,
        content_type="image/png",
        filename="smarthire_analytics.png"
    )