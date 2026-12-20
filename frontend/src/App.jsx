import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";
import Auth from "./Auth";
import JobSeekerDashboard from "./JobSeekerDashboard";
import RecruiterDashboard from "./RecruiterDashboard";
import AdminDashboard from "./AdminDashboard";

const API = "http://127.0.0.1:8000/api";

function App() {
  const [jobs, setJobs] = useState([]);
  const [portalStats, setPortalStats] = useState(null);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState("");
  const [minSalary, setMinSalary] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);
  const [authMode, setAuthMode] = useState(null);
  const [showDashboard, setShowDashboard] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applySuccess, setApplySuccess] = useState("");


const [user, setUser] = useState(() => {
  try {
    return JSON.parse(sessionStorage.getItem("smarthire_user"));
  } catch {
    return null;
  }
});

const handleAuthSuccess = (data) => {
  const userData = {
    username: data.username,
    role: data.role,
    token: data.token,
  };

  sessionStorage.setItem(
    "smarthire_user",
    JSON.stringify(userData)
  );

  setUser(userData);
  setAuthMode(null);
};

const handleLogout = async () => {
  try {
    await axios.post(
      `${API}/logout/`,
      {},
      {
        headers: {
          Authorization: `Token ${user.token}`,
        },
      }
    );
  } catch {
    alert("Server logout failed. Local session will be cleared.");
  } finally {
    sessionStorage.removeItem("smarthire_user");
    setUser(null);
    setShowDashboard(false);
    setSelectedJob(null);
  }
};
 
  const openJob = (job) => {
    setApplyOpen(false);
    setResumes([]);
    setResumeId("");
    setCoverLetter("");
    setApplyError("");
    setApplySuccess("");
    setSelectedJob(job);
  };

  const startApply = async () => {
    if (!user) {
      setSelectedJob(null);
      setAuthMode("login");
      return;
    }
    if (user.role !== "jobseeker") return;
    setApplyOpen(true);
    setApplyBusy(true);
    setApplyError("");
    try {
      const response = await axios.get(`${API}/resumes/`, {
        headers: { Authorization: `Token ${user.token}` },
      });
      setResumes(response.data.results || response.data);
    } catch (err) {
      setApplyError("Unable to load resumes. Please log in again or retry.");
    } finally {
      setApplyBusy(false);
    }
  };

  const submitApplication = async (e) => {
    e.preventDefault();
    if (!resumeId || applyBusy || !selectedJob || user?.role !== "jobseeker") return;
    setApplyBusy(true);
    setApplyError("");
    try {
      await axios.post(`${API}/applications/`, {
        job: selectedJob.id,
        resume: Number(resumeId),
        cover_letter: coverLetter,
      }, { headers: { Authorization: `Token ${user.token}` } });
      setApplySuccess("Application submitted successfully!");
      setApplyOpen(false);
    } catch (err) {
      const data = err.response?.data;
      setApplyError(data?.error || data?.detail || (data ? JSON.stringify(data) : "Unable to submit application."));
    } finally {
      setApplyBusy(false);
    }
  };

  const fetchJobs = async (filters = {}) => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(`${API}/jobs/`, {
        params: filters,
      });

      const listings = response.data.results || response.data;
      setJobs(listings);
      if (!Object.values(filters).some(Boolean)) {
        setPortalStats({ jobs: listings.length,
          companies: new Set(listings.map(job => job.company)).size,
          vacancies: listings.reduce((sum, job) => sum + (Number(job.vacancies) || 0), 0) });
      }
    } catch (err) {
      setError("Unable to load jobs. Please check the backend server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();

    fetchJobs({
      search,
      location,
      job_type: jobType,
      min_salary: minSalary,
    });

    document.getElementById("jobs").scrollIntoView({
      behavior: "smooth",
    });
  };

  const formatSalary = (value) =>
    Number(value).toLocaleString("en-IN");

  return (
    <>
      <nav className="navbar navbar-expand-lg smarthire-nav">
        <div className="container">
          <a className="navbar-brand brand" href="#" onClick={() => setShowDashboard(false)}>
            <i className="bi bi-briefcase-fill"></i>
            Smart<span>Hire</span>
          </a>

          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarMenu"
            aria-label="Toggle navigation"
          >
            <i className="bi bi-list text-white"></i>
          </button>

          <div className="collapse navbar-collapse" id="navbarMenu">
            <div className="navbar-nav mx-auto">
              <a className="nav-link" href="#" onClick={() => setShowDashboard(false)}>Home</a>
              <a className="nav-link" href="#jobs" onClick={() => setShowDashboard(false)}>Find Jobs</a>
              <a className="nav-link" href="#features" onClick={() => setShowDashboard(false)}>AI Features</a>
              <a className="nav-link" href="#about">About Us</a>
            </div>

            <div className="d-flex gap-2 align-items-center">
  {user ? (
    <>
      <span className="text-white">
        <i className="bi bi-person-circle me-2"></i>
        {user.username}
      </span>

      <span className="badge bg-secondary">
        {user.role}
      </span>
      {["jobseeker", "recruiter", "admin"].includes(user.role) && (
  <button
    className="btn primary-btn"
    onClick={() => { setSelectedJob(null); setShowDashboard(true); }}
  >
    <i className="bi bi-grid me-2"></i>
    My Dashboard
  </button>
)}

      <button
        className="btn btn-outline-light"
        onClick={handleLogout}
      >
        Logout
      </button>
    </>
  ) : (
    <>
      <button
        className="btn btn-outline-light"
        onClick={() => setAuthMode("login")}
      >
        Login
      </button>

      <button
        className="btn primary-btn"
        onClick={() => setAuthMode("register")}
      >
        Register
      </button>
    </>
  )}
</div>
          </div>
        </div>
      </nav>
      {showDashboard && user?.role === "jobseeker" && (
        <JobSeekerDashboard
          user={user}
          onClose={() => setShowDashboard(false)}
        />
      )}

      {showDashboard && user?.role === "recruiter" && (
        <RecruiterDashboard
          user={user}
          onClose={() => setShowDashboard(false)}
        />
      )}

      {showDashboard && user?.role === "admin" && (
        <AdminDashboard
          user={user}
          onClose={() => setShowDashboard(false)}
        />
      )}

      {!(showDashboard && ["jobseeker", "recruiter", "admin"].includes(user?.role)) && (
        <>
      <section className="hero-section">
        <div className="container text-center">

          <div className="hero-tag">
            <i className="bi bi-stars"></i>
            AI-Powered Recruitment Platform
          </div>

          <h1>
            Find Your Dream Job.
            <br />
            <span>Build Your Future.</span>
          </h1>

          <p className="hero-description">
            Discover career opportunities, match your resume
            with relevant skills and connect with recruiters.
          </p>

          <form className="search-box" style={{ flexWrap: "wrap" }} onSubmit={handleSearch}>

            <div className="search-field">
              <i className="bi bi-search"></i>
              <input
                type="text"
                placeholder="Job title or skill"
                aria-label="Job title or skill"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="search-field">
              <i className="bi bi-geo-alt"></i>
              <input
                type="text"
                placeholder="Location"
                aria-label="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <select
              className="form-select job-type"
              aria-label="Job type"
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
            >
              <option value="">All Job Types</option>
              <option value="full_time">Full Time</option>
              <option value="part_time">Part Time</option>
              <option value="internship">Internship</option>
              <option value="contract">Contract</option>
              <option value="remote">Remote</option>
            </select>

            <select className="form-select job-type" aria-label="Minimum annual salary"
              value={minSalary} onChange={(e) => setMinSalary(e.target.value)}>
              <option value="">All Salary Ranges</option>
              <option value="300000">₹3 LPA and above</option>
              <option value="500000">₹5 LPA and above</option>
              <option value="700000">₹7 LPA and above</option>
              <option value="1000000">₹10 LPA and above</option>
            </select>

            <button className="btn primary-btn" type="submit">
              Search Jobs
            </button>

          </form>

          <div className="popular-searches">
            Popular:
            {["Python", "React", "Django", "Full Stack"].map(
              (skill) => (
                <button
                  key={skill}
                  onClick={() => {
                    setSearch(skill);
                    fetchJobs({
                      search: skill,
                      location,
                      job_type: jobType,
                      min_salary: minSalary,
                    });
                  }}
                >
                  {skill}
                </button>
              )
            )}
          </div>
        </div>
      </section>

      <section className="py-4" style={{ background: "#0f172a", color: "white" }} aria-label="Portal statistics">
        <div className="container text-center">
          <div className="row g-3">
            {[
              ["bi-briefcase", portalStats?.jobs ?? "—", "Open Job Listings"],
              ["bi-buildings", portalStats?.companies ?? "—", "Companies with Open Jobs"],
              ["bi-people", portalStats?.vacancies ?? "—", "Total Vacancies"],
              ["bi-cpu", "AI", "Resume Matching"],
            ].map(([icon, value, label]) => (
              <div className="col-6 col-lg-3" key={label}>
                <div className="rounded-4 p-3 h-100" style={{ background: "#1e293b", border: "1px solid #334155" }}>
                  <i className={`bi ${icon} fs-3`} style={{ color: "#a78bfa" }} aria-hidden="true" />
                  <div className="fs-2 fw-bold" style={{ color: "#67e8f9" }}>{value}</div>
                  <div className="small">{label}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="small mt-3 mb-0" style={{ color: "#cbd5e1" }}>Educational demo portal · Includes fictional job listings</p>
        </div>
      </section>

      <section className="features-section" id="features">
        <div className="container">
          <div className="row g-4">

            {[
              {
                icon: "bi-cpu",
                title: "AI Resume Matching",
                description: "Compare your resume skills with job requirements.",
              },
              {
                icon: "bi-file-earmark-person",
                title: "Smart Resume Analysis",
                description: "Extract resume text from PDF and DOCX files.",
              },
              {
                icon: "bi-building",
                title: "Recruiter Dashboard",
                description: "Manage job postings and candidate applications.",
              },
              {
                icon: "bi-bar-chart-line",
                title: "Recruitment Analytics",
                description: "Explore recruitment trends and application statistics.",
              },
            ].map((feature) => (
              <div className="col-md-6 col-lg-3" key={feature.title}>
                <div className="feature-card">
                  <i className={`bi ${feature.icon}`}></i>
                  <h5>{feature.title}</h5>
                  <p>{feature.description}</p>
                </div>
              </div>
            ))}

          </div>
        </div>
      </section>

      <section className="jobs-section" id="jobs">
        <div className="container">

          <div className="section-heading">
            <div>
              <span className="section-label">
                CAREER OPPORTUNITIES
              </span>
              <h2>Explore Latest Jobs</h2>
              <p>Find the right opportunity for your skills.</p>
            </div>

            <button
              className="btn btn-outline-primary"
              onClick={() => {
                setSearch("");
                setLocation("");
                setJobType("");
                setMinSalary("");
                fetchJobs();
              }}
            >
              View All Jobs
            </button>
          </div>

          {loading && (
            <p className="text-center">Loading jobs...</p>
          )}

          {error && (
            <div className="alert alert-danger">{error}</div>
          )}

          {!loading && !error && jobs.length === 0 && (
            <div className="alert alert-info">
              No matching jobs found.
            </div>
          )}

          <div className="row g-4">

            {jobs.map((job) => (
              <div className="col-md-6 col-lg-4" key={job.id}>
                <div className="job-card">

                  <div className="d-flex align-items-center gap-3">
                    <div className="company-logo" aria-hidden="true" style={{ background: ["#4338ca", "#0e7490", "#7e22ce", "#047857", "#be185d"][Number(job.company || 0) % 5] }}>
                      <span className="fw-bold fs-5">{(job.company_name || "Company").replace(/^Demo\s+/i, "").trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase()}</span>
                    </div>

                    <div>
                      <h5>{job.title}</h5>
                      <p className="company-name">
                        {job.company_name}
                      </p>
                    </div>
                  </div>

                  <div className="job-meta">
                    <span>
                      <i className="bi bi-geo-alt"></i>
                      {job.location}
                    </span>
                    <span>
                      <i className="bi bi-clock"></i>
                      {job.job_type.replaceAll("_", " ")}
                    </span>
                  </div>

                  <p className="job-description">
                    {job.description}
                  </p>

                  <div className="skills">
                    {(job.required_skills || "")
                      .split(",")
                      .filter((skill) => skill.trim())
                      .slice(0, 5)
                      .map((skill, index) => (
                        <span key={index}>{skill.trim()}</span>
                      ))}
                  </div>

                  <div className="job-bottom">
                    <div className="salary">
                      ₹{formatSalary(job.salary_min)}
                      {" - "}
                      ₹{formatSalary(job.salary_max)}
                      <small> / year</small>
                    </div>

                    <button
                      className="btn primary-btn w-100 mt-3"
                      onClick={() => openJob(job)}
                    >
                      View Details
                    </button>
                  </div>

                </div>
              </div>
            ))}

          </div>
        </div>
      </section>
         </>
)}
      {selectedJob && (
        <div className="job-modal-overlay">
          <div className="job-modal">

            <button
              className="btn-close float-end"
              aria-label="Close"
              disabled={applyBusy}
              onClick={() => setSelectedJob(null)}
            ></button>

            <h2>{selectedJob.title}</h2>
            <h5>{selectedJob.company_name}</h5>

            <hr />

            <p>
              <strong>Location:</strong> {selectedJob.location}
            </p>

            <p>
              <strong>Job Type:</strong>{" "}
              {selectedJob.job_type.replaceAll("_", " ")}
            </p>

            <p>
              <strong>Experience:</strong>{" "}
              {selectedJob.experience_required} years
            </p>

            <p>
              <strong>Vacancies:</strong> {selectedJob.vacancies}
            </p>

            <p>
              <strong>Salary:</strong>{" "}
              ₹{formatSalary(selectedJob.salary_min)} -
              ₹{formatSalary(selectedJob.salary_max)} / year
            </p>

            <h5>Job Description</h5>
            <p>{selectedJob.description}</p>

            <h5>Required Skills</h5>
            <p>{selectedJob.required_skills}</p>

            {applyError && <div className="alert alert-danger">{applyError}</div>}
            {applySuccess && <div className="alert alert-success">{applySuccess}</div>}
            {!applySuccess && !applyOpen && (
              <button className="btn primary-btn w-100" onClick={startApply}
                disabled={!!user && user.role !== "jobseeker"}>
                {!user ? "Login to Apply" : user.role === "jobseeker" ? "Apply Now" : "Job seekers only"}
              </button>
            )}
            {applyOpen && (
              <form onSubmit={submitApplication} className="border rounded p-3 mt-3">
                <h5>Submit Application</h5>
                {applyBusy && <p>Loading / processing...</p>}
                {!applyBusy && resumes.length === 0 && (
                  <div className="alert alert-info">
                    Upload a resume in My Dashboard before applying.
                    <button type="button" className="btn btn-outline-primary d-block mt-2"
                      onClick={() => { setSelectedJob(null); setShowDashboard(true); }}>
                      Open My Dashboard
                    </button>
                    <button type="button" className="btn btn-link" onClick={startApply}>Retry loading resumes</button>
                  </div>
                )}
                <label htmlFor="application-resume" className="form-label">Select Resume</label>
                <select id="application-resume" className="form-select mb-3" required
                  value={resumeId} onChange={(e) => setResumeId(e.target.value)} disabled={applyBusy}>
                  <option value="">Choose a resume</option>
                  {resumes.map((resume) => <option key={resume.id} value={resume.id}>
                    Resume #{resume.id} — {new Date(resume.uploaded_at).toLocaleDateString("en-IN")}
                  </option>)}
                </select>
                <label htmlFor="application-cover" className="form-label">Cover Letter (optional)</label>
                <textarea id="application-cover" className="form-control mb-3" rows={4}
                  value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} disabled={applyBusy} />
                <button type="submit" className="btn primary-btn w-100" disabled={applyBusy || !resumeId}>
                  Submit Application
                </button>
              </form>
            )}
            {applySuccess && <button className="btn btn-outline-primary w-100" onClick={() => {
              setSelectedJob(null); setShowDashboard(true);
            }}>View My Dashboard</button>}

          </div>
        </div>
      )}

      {authMode && (
  <Auth
    key={authMode}
    mode={authMode}
    onClose={() => setAuthMode(null)}
    onSuccess={handleAuthSuccess}
  />
)}
      <footer id="about">
        <div className="container text-center">
          <h3>SmartHire</h3>
          <p>AI-Based Job Portal & Recruitment Management System</p>
          <p>Connecting Talent with Opportunity</p>
          <hr />
          <small>
            © {new Date().getFullYear()} SmartHire |
            Developed by Abhishek Dongre
          </small>
        </div>
      </footer>
    </>
  );
}

export default App;
