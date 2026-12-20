from rest_framework import serializers
from .models import Profile, Company, Job, Resume, Application


# Profile Serializer
class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source='user.username', read_only=True
    )

    class Meta:
        model = Profile
        fields = [
            'id', 'username', 'role', 'phone',
            'location', 'skills', 'education',
            'experience', 'bio', 'created_at'
        ]
        read_only_fields = ['role', 'created_at']


# Company Serializer
class CompanySerializer(serializers.ModelSerializer):

    class Meta:
        model = Company
        fields = '__all__'
        read_only_fields = ['recruiter', 'created_at']


# Job Serializer
class JobSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(
        source='company.name', read_only=True
    )

    class Meta:
        model = Job
        fields = '__all__'
        read_only_fields = ['created_at']

    def validate(self, attrs):
        salary_min = attrs.get(
            'salary_min',
            getattr(self.instance, 'salary_min', 0)
        )
        salary_max = attrs.get(
            'salary_max',
            getattr(self.instance, 'salary_max', 0)
        )

        if salary_max < salary_min:
            raise serializers.ValidationError(
                "Maximum salary cannot be less than minimum salary."
            )

        return attrs


# Resume Serializer
class ResumeSerializer(serializers.ModelSerializer):

    file = serializers.FileField(write_only=True)

    class Meta:
        model = Resume
        fields = [
            "id",
            "file",
            "extracted_skills",
            "uploaded_at"
        ]

        read_only_fields = [
            "extracted_skills",
            "uploaded_at"
        ]

    def validate_file(self, value):

        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError(
                "Resume size cannot exceed 5 MB."
            )

        if not value.name.lower().endswith((".pdf", ".docx")):
            raise serializers.ValidationError(
                "Only PDF and DOCX files are allowed."
            )

        return value

# Application Serializer
class ApplicationSerializer(serializers.ModelSerializer):
    job_title = serializers.CharField(
        source='job.title', read_only=True
    )

    applicant_name = serializers.CharField(
        source='applicant.username', read_only=True
    )

    class Meta:
        model = Application
        fields = '__all__'
        read_only_fields = [
            'applicant', 'match_score', 'status',
            'applied_at', 'updated_at'
        ]