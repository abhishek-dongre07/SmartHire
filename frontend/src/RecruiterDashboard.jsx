
import { useEffect, useState } from "react";
import axios from "axios";

const API = "http://127.0.0.1:8000/api";

const emptyCompany = {
  name: "",
  description: "",
  location: "",
  website: "",
  industry: "",
};

const emptyJob = {
  company: "",
  title: "",
  description: "",
  required_skills: "",
  location: "",
  job_type: "full_time",
  salary_min: "",
  salary_max: "",
  experience_required: 0,
  vacancies: 1,
  deadline: "",
  is_active: true,
};

export default function RecruiterDashboard({ user, onClose }) {

  const [tab, setTab] = useState("overview");
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);

  const [companyForm, setCompanyForm] = useState(emptyCompany);
  const [jobForm, setJobForm] = useState(emptyJob);

  const [editingCompany, setEditingCompany] = useState(null);
  const [editingJob, setEditingJob] = useState(null);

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
      const [c, j, a] = await Promise.all([
        axios.get(`${API}/companies/`, { headers }),
        axios.get(`${API}/recruiter/jobs/`, { headers }),
        axios.get(`${API}/recruiter/applications/`, { headers }),
      ]);

      setCompanies(c.data.results || c.data);
      setJobs(j.data.results || j.data);
      setApplications(a.data.results || a.data);

    } catch (err) {
      showError(err);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user.token]);

  const runAction = async (action) => {
    setBusy(true);
    setMessage("");
    setError("");

    try {
      await action();
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const changeTab = (name) => {
    setTab(name);
    setError("");
    setMessage("");
  };

  const saveCompany = (e) => {
    e.preventDefault();

    runAction(async () => {

      if (editingCompany) {
        await axios.put(
          `${API}/companies/${editingCompany}/`,
          companyForm,
          { headers }
        );
      } else {
        await axios.post(
          `${API}/companies/`,
          companyForm,
          { headers }
        );
      }

      setMessage(
        editingCompany
          ? "Company updated successfully!"
          : "Company created successfully!"
      );

      setCompanyForm({ ...emptyCompany });
      setEditingCompany(null);

      await loadDashboard();
    });
  };

  const editCompany = (company) => {
    setEditingCompany(company.id);

    setCompanyForm({
      name: company.name,
      description: company.description,
      location: company.location,
      website: company.website || "",
      industry: company.industry,
    });

    changeTab("companies");
  };

  const saveJob = (e) => {
    e.preventDefault();

    if (
      Number(jobForm.salary_min) >
      Number(jobForm.salary_max)
    ) {
      setError("Maximum salary must be greater than or equal to minimum salary.");
      return;
    }

    runAction(async () => {

      const payload = {
        ...jobForm,
        company: Number(jobForm.company),
        experience_required: Number(jobForm.experience_required),
        vacancies: Number(jobForm.vacancies),
        deadline: jobForm.deadline || null,
      };

      if (editingJob) {
        await axios.put(
          `${API}/recruiter/jobs/${editingJob}/`,
          payload,
          { headers }
        );
      } else {
        await axios.post(
          `${API}/recruiter/jobs/`,
          payload,
          { headers }
        );
      }

      setMessage(
        editingJob
          ? "Job updated successfully!"
          : "Job posted successfully!"
      );

      setEditingJob(null);
      setJobForm({ ...emptyJob });

      await loadDashboard();
      setTab("jobs");
    });
  };

  const editJob = (job) => {
    setEditingJob(job.id);

    setJobForm({
      company: job.company,
      title: job.title,
      description: job.description,
      required_skills: job.required_skills,
      location: job.location,
      job_type: job.job_type,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      experience_required: job.experience_required,
      vacancies: job.vacancies,
      deadline: job.deadline || "",
      is_active: job.is_active,
    });

    changeTab("post-job");
  };

  const closeJob = (id) => {
    if (!window.confirm("Are you sure you want to close this job?")) {
      return;
    }

    runAction(async () => {
      await axios.delete(
        `${API}/recruiter/jobs/${id}/`,
        { headers }
      );

      setMessage("Job closed successfully!");
      await loadDashboard();
    });
  };

  const updateStatus = (id, newStatus) => {
    runAction(async () => {
      await axios.patch(
        `${API}/recruiter/applications/${id}/status/`,
        { status: newStatus },
        { headers }
      );

      setMessage("Application status updated!");
      await loadDashboard();
    });
  };

  const downloadResume = (id) => {
    runAction(async () => {

      const response = await axios.get(
        `${API}/recruiter/applications/${id}/resume/`,
        {
          headers,
          responseType: "blob",
        }
      );

      const disposition =
        response.headers["content-disposition"] || "";

      const filenameMatch =
        disposition.match(/filename="?([^";]+)"?/i);

      const extension =
        response.data.type === "application/pdf"
          ? ".pdf"
          : response.data.type.includes("wordprocessingml")
          ? ".docx"
          : "";

      const filename = filenameMatch
        ? filenameMatch[1]
        : `resume-${id}${extension}`;

      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");

      link.href = url;
      link.download = filename;

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setMessage("Resume download started.");
    });
  };

  const formatSalary = (value) =>
    Number(value).toLocaleString("en-IN");

  return (
    <section className="dashboard-section">
      <div className="container-fluid">

        <div className="dashboard-header">
          <div>
            <span className="section-label">
              RECRUITER PORTAL
            </span>

            <h2>Welcome, {user.username}!</h2>

            <p>
              Manage companies, jobs and candidate applications.
            </p>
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
                ["companies", "bi-building", "My Companies"],
                ["post-job", "bi-plus-circle", "Post New Job"],
                ["jobs", "bi-briefcase", "Manage Jobs"],
                ["applications", "bi-people", "Manage Candidates"],
              ].map(([name, icon, label]) => (
                <button
                  key={name}
                  className={`dashboard-nav ${
                    tab === name ? "active" : ""
                  }`}
                  disabled={busy}
                  onClick={() => changeTab(name)}
                >
                  <i className={`bi ${icon}`}></i>
                  {label}
                </button>
              ))}

            </div>
          </div>

          <div className="col-lg-9">

            {message && (
              <div className="alert alert-success">
                {message}
              </div>
            )}

            {error && (
              <div className="alert alert-danger">
                {error}
              </div>
            )}

            {tab === "overview" && (
              <>
                <div className="row g-3 mb-4">

                  {[
                    ["bi-building", companies.length, "Companies"],
                    ["bi-briefcase", jobs.length, "Total Jobs"],
                    [
                      "bi-check-circle",
                      jobs.filter((job) => job.is_active).length,
                      "Open Job Postings",
                    ],
                    [
                      "bi-people",
                      applications.length,
                      "Applications",
                    ],
                  ].map(([icon, value, label]) => (
                    <div
                      className="col-sm-6 col-xl-3"
                      key={label}
                    >
                      <div className="dashboard-stat">
                        <i className={`bi ${icon}`}></i>
                        <h2>{value}</h2>
                        <p>{label}</p>
                      </div>
                    </div>
                  ))}

                </div>

                <div className="dashboard-panel">
                  <h4>Find the Right Talent</h4>

                  <p>
                    Create your company profile, publish job
                    opportunities and manage candidate applications
                    from one dashboard.
                  </p>

                  <button
                    className="btn primary-btn me-2"
                    onClick={() => changeTab("post-job")}
                  >
                    Post New Job
                  </button>

                  <button
                    className="btn btn-outline-primary"
                    onClick={() => changeTab("applications")}
                  >
                    View Candidates
                  </button>
                </div>
              </>
            )}

            {tab === "companies" && (
              <div className="dashboard-panel">

                <h4>
                  {editingCompany
                    ? "Edit Company"
                    : "Create Company"}
                </h4>

                <form onSubmit={saveCompany}>

                  <div className="row g-3">

                    {[
                      ["name", "Company Name", "text"],
                      ["location", "Location", "text"],
                      ["industry", "Industry", "text"],
                      ["website", "Website", "url"],
                    ].map(([field, label, type]) => (
                      <div className="col-md-6" key={field}>

                        <label className="form-label">
                          {label}
                        </label>

                        <input
                          className="form-control"
                          type={type}
                          required={field !== "website"}
                          value={companyForm[field]}
                          onChange={(e) =>
                            setCompanyForm({
                              ...companyForm,
                              [field]: e.target.value,
                            })
                          }
                        />

                      </div>
                    ))}

                    <div className="col-12">

                      <label className="form-label">
                        Company Description
                      </label>

                      <textarea
                        className="form-control"
                        rows="4"
                        required
                        value={companyForm.description}
                        onChange={(e) =>
                          setCompanyForm({
                            ...companyForm,
                            description: e.target.value,
                          })
                        }
                      />

                    </div>
                  </div>

                  <button
                    className="btn primary-btn mt-3"
                    disabled={busy}
                  >
                    {editingCompany
                      ? "Update Company"
                      : "Create Company"}
                  </button>

                  {editingCompany && (
                    <button
                      type="button"
                      className="btn btn-secondary mt-3 ms-2"
                      onClick={() => {
                        setEditingCompany(null);
                        setCompanyForm({ ...emptyCompany });
                      }}
                    >
                      Cancel
                    </button>
                  )}

                </form>

                <h5 className="mt-5 mb-3">
                  My Companies
                </h5>

                {companies.length === 0 && (
                  <p>No companies created yet.</p>
                )}

                {companies.map((company) => (
                  <div
                    className="resume-list-item"
                    key={company.id}
                  >
                    <i className="bi bi-building"></i>

                    <div>
                      <strong>{company.name}</strong>

                      <p className="mb-0">
                        {company.industry} | {company.location}
                      </p>
                    </div>

                    <button
                      className="btn btn-outline-primary ms-auto"
                      disabled={busy}
                      onClick={() => editCompany(company)}
                    >
                      Edit
                    </button>
                  </div>
                ))}

              </div>
            )}

            {tab === "post-job" && (
              <div className="dashboard-panel">

                <h4>
                  {editingJob ? "Edit Job" : "Post New Job"}
                </h4>

                {companies.length === 0 ? (
                  <div className="alert alert-warning">
                    Create a company before posting a job.

                    <button
                      className="btn btn-outline-primary ms-2"
                      onClick={() => changeTab("companies")}
                    >
                      Create Company
                    </button>
                  </div>
                ) : (
                  <form onSubmit={saveJob}>

                    <div className="row g-3">

                      <div className="col-md-6">
                        <label className="form-label">
                          Select Company
                        </label>

                        <select
                          className="form-select"
                          required
                          value={jobForm.company}
                          onChange={(e) =>
                            setJobForm({
                              ...jobForm,
                              company: e.target.value,
                            })
                          }
                        >
                          <option value="">Choose Company</option>

                          {companies.map((company) => (
                            <option
                              key={company.id}
                              value={company.id}
                            >
                              {company.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {[
                        ["title", "Job Title", "text"],
                        ["location", "Location", "text"],
                        ["salary_min", "Minimum Annual Salary (₹)", "number"],
                        ["salary_max", "Maximum Annual Salary (₹)", "number"],
                        ["experience_required", "Experience (Years)", "number"],
                        ["vacancies", "Vacancies", "number"],
                        ["deadline", "Application Deadline", "date"],
                      ].map(([field, label, type]) => (
                        <div className="col-md-6" key={field}>

                          <label className="form-label">
                            {label}
                          </label>

                          <input
                            className="form-control"
                            type={type}
                            min={
                              type === "number"
                                ? field === "vacancies" ? 1 : 0
                                : undefined
                            }
                            step={
                              field.startsWith("salary_")
                                ? "0.01"
                                : undefined
                            }
                            required={field !== "deadline"}
                            value={jobForm[field]}
                            onChange={(e) =>
                              setJobForm({
                                ...jobForm,
                                [field]: e.target.value,
                              })
                            }
                          />

                        </div>
                      ))}

                      <div className="col-md-6">

                        <label className="form-label">
                          Job Type
                        </label>

                        <select
                          className="form-select"
                          value={jobForm.job_type}
                          onChange={(e) =>
                            setJobForm({
                              ...jobForm,
                              job_type: e.target.value,
                            })
                          }
                        >
                          <option value="full_time">Full Time</option>
                          <option value="part_time">Part Time</option>
                          <option value="internship">Internship</option>
                          <option value="contract">Contract</option>
                          <option value="remote">Remote</option>
                        </select>

                      </div>

                      <div className="col-12">

                        <label className="form-label">
                          Required Skills
                        </label>

                        <textarea
                          className="form-control"
                          rows="3"
                          required
                          placeholder="Python, Django, React, MySQL"
                          value={jobForm.required_skills}
                          onChange={(e) =>
                            setJobForm({
                              ...jobForm,
                              required_skills: e.target.value,
                            })
                          }
                        />

                      </div>

                      <div className="col-12">

                        <label className="form-label">
                          Job Description
                        </label>

                        <textarea
                          className="form-control"
                          rows="5"
                          required
                          value={jobForm.description}
                          onChange={(e) =>
                            setJobForm({
                              ...jobForm,
                              description: e.target.value,
                            })
                          }
                        />

                      </div>

                      <div className="col-12">
                        <div className="form-check">

                          <input
                            id="jobActive"
                            className="form-check-input"
                            type="checkbox"
                            checked={jobForm.is_active}
                            onChange={(e) =>
                              setJobForm({
                                ...jobForm,
                                is_active: e.target.checked,
                              })
                            }
                          />

                          <label
                            className="form-check-label"
                            htmlFor="jobActive"
                          >
                            Publish as active job
                          </label>

                        </div>
                      </div>

                    </div>

                    <button
                      className="btn primary-btn mt-4"
                      disabled={busy}
                    >
                      {editingJob ? "Update Job" : "Publish Job"}
                    </button>

                    {editingJob && (
                      <button
                        type="button"
                        className="btn btn-secondary mt-4 ms-2"
                        onClick={() => {
                          setEditingJob(null);
                          setJobForm({ ...emptyJob });
                          changeTab("jobs");
                        }}
                      >
                        Cancel
                      </button>
                    )}

                  </form>
                )}

              </div>
            )}

            {tab === "jobs" && (
              <div className="dashboard-panel">

                <h4>Manage Jobs</h4>

                <div className="table-responsive">

                  <table className="table align-middle">

                    <thead>
                      <tr>
                        <th>Job Title</th>
                        <th>Company</th>
                        <th>Annual Salary</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {jobs.map((job) => (
                        <tr key={job.id}>

                          <td>{job.title}</td>

                          <td>{job.company_name}</td>

                          <td>
                            ₹{formatSalary(job.salary_min)}
                            {" - "}
                            ₹{formatSalary(job.salary_max)}
                          </td>

                          <td>
                            <span className={`badge ${
                              job.is_active
                                ? "bg-success"
                                : "bg-secondary"
                            }`}>
                              {job.is_active ? "Open" : "Closed"}
                            </span>
                          </td>

                          <td>
                            <div className="d-flex gap-2">

                              <button
                                className="btn btn-sm btn-outline-primary"
                                disabled={busy}
                                onClick={() => editJob(job)}
                              >
                                Edit
                              </button>

                              {job.is_active && (
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  disabled={busy}
                                  onClick={() => closeJob(job.id)}
                                >
                                  Close
                                </button>
                              )}

                            </div>
                          </td>

                        </tr>
                      ))}
                    </tbody>

                  </table>

                </div>

                {jobs.length === 0 && (
                  <p>No jobs posted yet.</p>
                )}

              </div>
            )}

            {tab === "applications" && (
              <div className="dashboard-panel">

                <h4>Manage Candidates</h4>

                <p>
                  Review candidate applications and update
                  their recruitment status manually.
                </p>

                <div className="table-responsive">

                  <table className="table align-middle">

                    <thead>
                      <tr>
                        <th>Candidate</th>
                        <th>Applied Job</th>
                        <th>Resume</th>
                        <th>Cover Letter</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {applications.map((application) => (
                        <tr key={application.id}>

                          <td>{application.applicant_name}</td>

                          <td>{application.job_title}</td>

                          <td>
                            <button
                              className="btn btn-sm btn-outline-primary"
                              disabled={busy}
                              onClick={() =>
                                downloadResume(application.id)
                              }
                            >
                              <i className="bi bi-download me-1"></i>
                              Download
                            </button>
                          </td>

                          <td style={{ minWidth: "180px" }}>
                            {application.cover_letter || "Not provided"}
                          </td>

                          <td>
                            <select
                              className="form-select"
                              style={{ minWidth: "140px" }}
                              disabled={busy}
                              value={application.status}
                              onChange={(e) =>
                                updateStatus(
                                  application.id,
                                  e.target.value
                                )
                              }
                            >
                              <option value="pending">Pending</option>
                              <option value="reviewed">Reviewed</option>
                              <option value="shortlisted">Shortlisted</option>
                              <option value="interview">Interview</option>
                              <option value="selected">Selected</option>
                              <option value="rejected">Rejected</option>
                            </select>
                          </td>

                        </tr>
                      ))}
                    </tbody>

                  </table>

                </div>

                {applications.length === 0 && (
                  <p>No candidate applications received yet.</p>
                )}

              </div>
            )}

          </div>
        </div>
      </div>
    </section>
  );
}
