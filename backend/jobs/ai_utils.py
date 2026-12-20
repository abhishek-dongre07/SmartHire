import json
from urllib.request import Request, urlopen
from urllib.error import URLError

AI_SERVICE_URL = "http://127.0.0.1:5001/match"


def calculate_resume_match(resume_text, required_skills):

    payload = {
        "resume_text": resume_text,
        "required_skills": required_skills
    }

    data = json.dumps(payload).encode("utf-8")

    request = Request(
        AI_SERVICE_URL,
        data=data,
        headers={
            "Content-Type": "application/json"
        },
        method="POST"
    )

    try:
        with urlopen(request, timeout=10) as response:
            result = json.loads(
                response.read().decode("utf-8")
            )

        return result

    except (URLError, TimeoutError, ValueError) as error:
        raise RuntimeError(
            "AI matching service is unavailable."
        ) from error