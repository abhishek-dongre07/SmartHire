
import { useEffect, useState } from "react";
import axios from "axios";

const API = "http://127.0.0.1:8000/api";

export default function JobSeekerDashboard({ user, onClose }) {

  const [tab, setTab] = useState("overview");
  const [profile, setProfile] = useState({});
  const [resumes, setResumes] = useState([]);
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);

  const [file, setFile] = useState(null);
  const [resumeId, setResumeId] = useState("");
  const [jobId, setJobId] = useState("");
  const [match, setMatch] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const headers = {
    Authorization: `Token ${user.token}`,
  };

  const showError = (err) => {
    const data = err.response?.data;

    setError(
      data?.error ||
      data?.detail ||
      (data ? JSON.stringify(data) : "Something went wrong.")
    );
  };

  const loadDashboard = async () => {
    try {
      const [p, r, a, j] = await Promise.all([
        axios.get(`${API}/profile/`, { headers }),
        axios.get(`${API}/resumes/`, { headers }),
        axios.get(`${API}/applications/`, { headers }),
        axios.get(`${API}/jobs/`),
      ]);

      setProfile(p.data);
      setResumes(r.data.results || r.data);
      setApplications(a.data.results || a.data);
      setJobs(j.data.results || j.data);

    } catch (err) {
      showError(err);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user.token]);

  const runAction = async (action) => {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await action();
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const updateProfile = (e) => {
    e.preventDefault();

    runAction(async () => {
      await axios.put(`${API}/profile/`, profile, {
        headers,
      });

      setMessage("Profile updated successfully!");
      await loadDashboard();
    });
  };

  const uploadResume = (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please select a resume.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Resume must be smaller than 5 MB.");
      return;
    }

    runAction(async () => {
      const formData = new FormData();

      formData.append("file", file);

      await axios.post(
        `${API}/resumes/`,
        formData,
        { headers }
      );

      setMessage("Resume uploaded successfully!");
      setFile(null);
      await loadDashboard();
    });
  };

  const checkMatch = (e) => {
    e.preventDefault();
    setMatch(null);

    runAction(async () => {
      const response = await axios.get(
        `${API}/resumes/${resumeId}/match/${jobId}/`,
        { headers }
      );

      setMatch(response.data.analysis);
      setMessage("Resume analysis completed!");
    });
  };

  const applyForJob = (e) => {
    e.preventDefault();

    runAction(async () => {
      await axios.post(
        `${API}/applications/`,
        {
          job: Number(jobId),
          resume: Number(resumeId),
          cover_letter: coverLetter,
        },
        { headers }
      );

      setMessage("Job application submitted successfully!");
      setCoverLetter("");
      await loadDashboard();
      setTab("applications");
    });
  };

  const changeTab = (name) => {
    setTab(name);
    setError("");
    setMessage("");
  };

  const renderSelectors = () => (
    <>
      <div className="mb-3">
        <label className="form-label">Select Resume</label>

        <select
          className="form-select"
          value={resumeId}
          onChange={(e) => {
            setResumeId(e.target.value);
            setMatch(null);
          }}
          required
        >
          <option value="">Choose your resume</option>

          {resumes.map((resume) => (
            <option key={resume.id} value={resume.id}>
              Resume #{resume.id} -{" "}
              {new Date(resume.uploaded_at).toLocaleDateString()}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-3">
        <label className="form-label">Select Job</label>

        <select
          className="form-select"
          value={jobId}
          onChange={(e) => {
            setJobId(e.target.value);
            setMatch(null);
          }}
          required
        >
          <option value="">Choose a job</option>

          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.title} - {job.company_name}
            </option>
          ))}
        </select>
      </div>
    </>
  );

  return (
    <section className="dashboard-section">
      <div className="container-fluid">

        <div className="dashboard-header">
          <div>
            <span className="section-label">
              JOB SEEKER PORTAL
            </span>

            <h2>Welcome, {user.username}!</h2>

            <p>Manage your career journey with SmartHire.</p>
          </div>

          <button
            className="btn btn-outline-primary"
            onClick={onClose}
          >
            <i className="bi bi-house me-2"></i>
            Back to Home
          </button>
        </div>

        <div className="row g-4">

          <div className="col-lg-3">
            <div className="dashboard-sidebar">

              {[
                ["overview", "bi-grid", "Overview"],
                ["profile", "bi-person", "My Profile"],
                ["resumes", "bi-file-earmark-arrow-up", "Upload Resume"],
                ["matching", "bi-cpu", "AI Resume Matching"],
                ["apply", "bi-send", "Apply for Job"],
                ["applications", "bi-clipboard-check", "My Applications"],
              ].map(([name, icon, label]) => (
                <button
                  key={name}
                  className={
                    `dashboard-nav ${tab === name ? "active" : ""}`
                  }
                  onClick={() => changeTab(name)}
                  disabled={busy}
                >
                  <i className={`bi ${icon}`}></i>
                  {label}
                </button>
              ))}

            </div>
          </div>

          <div className="col-lg-9">

            {message && (
              <div className="alert alert-success">{message}</div>
            )}

            {error && (
              <div className="alert alert-danger">{error}</div>
            )}

            {tab === "overview" && (
              <>
                <div className="row g-3 mb-4">

                  {[
                    ["bi-briefcase", jobs.length, "Available Jobs"],
                    ["bi-file-earmark-text", resumes.length, "Uploaded Resumes"],
                    ["bi-send", applications.length, "Applications"],
                    [
                      "bi-person-check",
                      applications.filter(
                        (a) => a.status === "shortlisted"
                      ).length,
                      "Shortlisted",
                    ],
                  ].map(([icon, value, label]) => (
                    <div className="col-sm-6 col-xl-3" key={label}>
                      <div className="dashboard-stat">
                        <i className={`bi ${icon}`}></i>
                        <h2>{value}</h2>
                        <p>{label}</p>
                      </div>
                    </div>
                  ))}

                </div>

                <div className="dashboard-panel">
                  <h4>Build Your Career with SmartHire</h4>

                  <p>
                    Complete your profile, upload your resume,
                    compare your skills with job requirements
                    and apply for suitable opportunities.
                  </p>

                  <button
                    className="btn primary-btn"
                    onClick={() => changeTab("resumes")}
                  >
                    Upload Resume
                  </button>
                </div>
              </>
            )}

            {tab === "profile" && (
              <div className="dashboard-panel">
                <h4>My Profile</h4>

                <form onSubmit={updateProfile}>
                  <div className="row g-3">

                    {[
                      ["phone", "Phone Number", "text"],
                      ["location", "Location", "text"],
                      ["education", "Education", "text"],
                      ["experience", "Experience in Years", "number"],
                    ].map(([field, label, type]) => (
                      <div className="col-md-6" key={field}>
                        <label className="form-label">{label}</label>

                        <input
                          className="form-control"
                          type={type}
                          min={type === "number" ? 0 : undefined}
                          value={profile[field] ?? ""}
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              [field]: e.target.value,
                            })
                          }
                        />
                      </div>
                    ))}

                    <div className="col-12">
                      <label className="form-label">Skills</label>

                      <textarea
                        className="form-control"
                        rows="3"
                        value={profile.skills || ""}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            skills: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label">About Me</label>

                      <textarea
                        className="form-control"
                        rows="4"
                        value={profile.bio || ""}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            bio: e.target.value,
                          })
                        }
                      />
                    </div>

                  </div>

                  <button
                    className="btn primary-btn mt-4"
                    disabled={busy}
                  >
                    Save Profile
                  </button>
                </form>
              </div>
            )}

            {tab === "resumes" && (
              <div className="dashboard-panel">

                <h4>Upload Resume</h4>

                <form onSubmit={uploadResume}>

                  <div className="resume-upload-box">
                    <i className="bi bi-cloud-arrow-up"></i>

                    <h5>Choose Your Resume</h5>

                    <p>PDF or DOCX - Maximum 5 MB</p>

                    <input
                      key={file ? "selected" : "empty"}
                      className="form-control"
                      type="file"
                      accept=".pdf,.docx"
                      onChange={(e) =>
                        setFile(e.target.files[0] || null)
                      }
                      required={!file}
                    />

                    {file && (
                      <p className="mt-2">{file.name}</p>
                    )}
                  </div>

                  <button
                    className="btn primary-btn mt-3"
                    disabled={busy}
                  >
                    {busy ? "Uploading..." : "Upload Resume"}
                  </button>

                </form>

                <h5 className="mt-4">My Resumes</h5>

                {resumes.length === 0 && (
                  <p>No resumes uploaded yet.</p>
                )}

                {resumes.map((resume) => (
                  <div className="resume-list-item" key={resume.id}>
                    <i className="bi bi-file-earmark-check"></i>

                    <div>
                      <strong>Resume #{resume.id}</strong>

                      <p className="mb-0 text-muted">
                        {new Date(
                          resume.uploaded_at
                        ).toLocaleString()}
                      </p>
                    </div>

                    <span className="badge bg-success ms-auto">
                      Uploaded
                    </span>
                  </div>
                ))}

              </div>
            )}

            {tab === "matching" && (
              <div className="dashboard-panel">

                <h4>
                  <i className="bi bi-cpu me-2"></i>
                  AI Resume Matching
                </h4>

                <p className="text-muted">
                  Compare your resume with a job's required skills.
                </p>

                <form onSubmit={checkMatch}>
                  {renderSelectors()}

                  <button
                    className="btn primary-btn"
                    disabled={busy}
                  >
                    {busy ? "Analyzing..." : "Analyze Resume"}
                  </button>
                </form>

                {match && (
                  <div className="match-result mt-4">

                    <div className="match-score">
                      <h1>{match.match_score}%</h1>
                      <p>Required Skills Match</p>
                    </div>

                    <div
                      className="progress mb-4"
                      style={{ height: "14px" }}
                    >
                      <div
                        className="progress-bar bg-success"
                        style={{ width: `${match.match_score}%` }}
                      />
                    </div>

                    <p>
                      <strong>Text Similarity:</strong>{" "}
                      {match.text_similarity}%
                    </p>

                    <h5 className="text-success">
                      Matched Skills
                    </h5>

                    <div className="skills mb-4">
                      {match.matched_skills.map((skill) => (
                        <span key={skill}>{skill}</span>
                      ))}
                    </div>

                    <h5 className="text-danger">
                      Missing Skills
                    </h5>

                    <div className="skills">
                      {match.missing_skills.map((skill) => (
                        <span
                          key={skill}
                          className="missing-skill"
                        >
                          {skill}
                        </span>
                      ))}

                      {match.missing_skills.length === 0 && (
                        <p>All required skills matched.</p>
                      )}
                    </div>

                    <small className="text-muted">
                      This is a skill-matching estimate, not an
                      official ATS score or a hiring guarantee.
                    </small>

                  </div>
                )}

              </div>
            )}

            {tab === "apply" && (
              <div className="dashboard-panel">

                <h4>Apply for a Job</h4>

                <form onSubmit={applyForJob}>
                  {renderSelectors()}

                  <div className="mb-3">
                    <label className="form-label">
                      Cover Letter
                    </label>

                    <textarea
                      className="form-control"
                      rows="5"
                      value={coverLetter}
                      onChange={(e) =>
                        setCoverLetter(e.target.value)
                      }
                      placeholder="Introduce yourself to the recruiter..."
                    />
                  </div>

                  <button
                    className="btn primary-btn"
                    disabled={busy}
                  >
                    {busy ? "Submitting..." : "Submit Application"}
                  </button>
                </form>

              </div>
            )}

            {tab === "applications" && (
              <div className="dashboard-panel">

                <h4>My Applications</h4>

                <div className="table-responsive">
                  <table className="table align-middle">

                    <thead>
                      <tr>
                        <th>Job Title</th>
                        <th>Applied Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {applications.map((application) => (
                        <tr key={application.id}>
                          <td>{application.job_title}</td>

                          <td>
                            {new Date(
                              application.applied_at
                            ).toLocaleDateString()}
                          </td>

                          <td>
                            <span className={
                              `badge ${
                                application.status === "rejected"
                                  ? "bg-danger"
                                  : application.status === "selected"
                                    ? "bg-success"
                                    : "bg-primary"
                              }`
                            }>
                              {application.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>

                  </table>
                </div>

                {applications.length === 0 && (
                  <p>You have not applied for any jobs yet.</p>
                )}

              </div>
            )}

          </div>
        </div>
      </div>
    </section>
  );
}
