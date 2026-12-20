
from flask import Flask, request, jsonify
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import re

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1024 * 1024


def normalize(text):
    return " ".join(text.lower().split())


def contains_skill(text, skill):
    pattern = r"(?<!\w)" + re.escape(skill) + r"(?!\w)"
    return bool(re.search(pattern, text, re.IGNORECASE))


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "service": "SmartHire AI Resume Matching",
        "status": "running"
    })


@app.route("/match", methods=["POST"])
def match_resume():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON"}), 400

    resume_text = data.get("resume_text", "")
    required_skills = data.get("required_skills", "")

    if not isinstance(resume_text, str) or not isinstance(required_skills, str):
        return jsonify({"error": "Text fields must be strings"}), 400

    if not resume_text.strip() or not required_skills.strip():
        return jsonify({
            "error": "Resume text and required skills are required"
        }), 400

    resume_text = normalize(resume_text)

    skills = list(dict.fromkeys(
        normalize(skill)
        for skill in required_skills.split(",")
        if skill.strip()
    ))

    if not skills:
        return jsonify({
            "error": "No required skills provided"
        }), 400

    matched_skills = [
        skill for skill in skills
        if contains_skill(resume_text, skill)
    ]

    missing_skills = [
        skill for skill in skills
        if skill not in matched_skills
    ]

    skill_score = len(matched_skills) / len(skills) * 100

    try:
        vectorizer = TfidfVectorizer()

        vectors = vectorizer.fit_transform([
            resume_text,
            normalize(required_skills)
        ])

        similarity = cosine_similarity(
            vectors[0:1], vectors[1:2]
        )[0][0] * 100

    except ValueError:
        similarity = 0

    return jsonify({
        "match_score": round(skill_score, 2),
        "text_similarity": round(float(similarity), 2),
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "total_required_skills": len(skills),
        "matched_count": len(matched_skills)
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5001, debug=False)
    