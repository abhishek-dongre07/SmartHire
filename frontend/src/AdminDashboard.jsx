
import { useEffect, useRef, useState } from "react";
import axios from "axios";

const API = "http://127.0.0.1:8000/api";

export default function AdminDashboard({ user, onClose }) {

  const [tab, setTab] = useState("overview");
  const [analytics, setAnalytics] = useState(null);
  const [chart, setChart] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const chartRef = useRef("");
  const requestRef = useRef(null);

  const loadAnalytics = async () => {

    requestRef.current?.abort();

    const controller = new AbortController();
    requestRef.current = controller;

    setLoading(true);
    setError("");

    const headers = {
      Authorization: `Token ${user.token}`,
    };

    try {

      const [dataResponse, chartResponse] = await Promise.all([

        axios.get(`${API}/analytics/`, {
          headers,
          signal: controller.signal,
        }),

        axios.get(`${API}/analytics/chart/`, {
          headers,
          responseType: "blob",
          signal: controller.signal,
        }),

      ]);

      if (controller.signal.aborted) return;

      setAnalytics(dataResponse.data);

      if (chartRef.current) {
        URL.revokeObjectURL(chartRef.current);
      }

      const imageUrl = URL.createObjectURL(chartResponse.data);

      chartRef.current = imageUrl;
      setChart(imageUrl);

    } catch (err) {

      if (!controller.signal.aborted) {
        setError(
          err.response?.status === 403
            ? "Admin access is required."
            : "Unable to load analytics. Please check the backend server."
        );
      }

    } finally {

      if (!controller.signal.aborted) {
        setLoading(false);
      }

    }
  };

  useEffect(() => {

    loadAnalytics();

    return () => {
      requestRef.current?.abort();

      if (chartRef.current) {
        URL.revokeObjectURL(chartRef.current);
        chartRef.current = "";
      }
    };

  }, [user.token]);

  const formatCurrency = (value) =>
    Number(value || 0).toLocaleString("en-IN");

  const downloadChart = () => {

    if (!chart) return;

    const link = document.createElement("a");

    link.href = chart;
    link.download = "SmartHire_Recruitment_Analytics.png";

    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const renderBreakdown = (title, data) => {

    const entries = Object.entries(data || {});

    const total = entries.reduce(
      (sum, [, value]) => sum + Number(value),
      0
    );

    return (
      <div className="dashboard-panel h-100">

        <h4>{title}</h4>

        {entries.length === 0 && (
          <p>No data available.</p>
        )}

        {entries.map(([label, value]) => (

          <div className="mb-4" key={label}>

            <div className="d-flex justify-content-between mb-2">

              <strong className="text-capitalize">
                {label.replaceAll("_", " ")}
              </strong>

              <span>{value}</span>

            </div>

            <div
              className="progress"
              style={{ height: "12px" }}
            >

              <div
                className="progress-bar"
                style={{
                  width: `${total ? value / total * 100 : 0}%`,
                  background:
                    "linear-gradient(135deg, #6366f1, #8b5cf6)",
                }}
              />

            </div>

          </div>

        ))}

      </div>
    );
  };

  return (

    <section className="dashboard-section">

      <div className="container-fluid">

        <div className="dashboard-header">

          <div>

            <span className="section-label">
              ADMIN PORTAL
            </span>

            <h2>Welcome, {user.username}!</h2>

            <p>
              Monitor recruitment activities and platform analytics.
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
                ["analytics", "bi-bar-chart-line", "Recruitment Analytics"],
                ["reports", "bi-file-earmark-bar-graph", "Analytics Reports"],
                ["management", "bi-gear", "System Management"],
              ].map(([name, icon, label]) => (

                <button
                  key={name}
                  className={`dashboard-nav ${
                    tab === name ? "active" : ""
                  }`}
                  onClick={() => setTab(name)}
                >

                  <i className={`bi ${icon}`}></i>

                  {label}

                </button>

              ))}

            </div>

          </div>

          <div className="col-lg-9">

            <div className="d-flex justify-content-end mb-3">

              <button
                className="btn primary-btn"
                onClick={loadAnalytics}
                disabled={loading}
              >

                <i className="bi bi-arrow-clockwise me-2"></i>

                {loading ? "Loading..." : "Refresh Data"}

              </button>

            </div>

            {error && (

              <div className="alert alert-danger">
                {error}
              </div>

            )}

            {loading && (

              <div className="dashboard-panel text-center mb-3">

                <div className="spinner-border text-primary"></div>

                <p className="mt-3 mb-0">
                  Loading recruitment analytics...
                </p>

              </div>

            )}

            {tab === "overview" && analytics && (

              <>

                <div className="row g-3 mb-4">

                  {[
                    [
                      "bi-people",
                      analytics.total_users,
                      "Registered Profiles",
                    ],
                    [
                      "bi-person",
                      analytics.total_jobseekers,
                      "Job Seekers",
                    ],
                    [
                      "bi-person-workspace",
                      analytics.total_recruiters,
                      "Recruiters",
                    ],
                    [
                      "bi-building",
                      analytics.total_companies,
                      "Companies",
                    ],
                    [
                      "bi-briefcase",
                      analytics.total_jobs,
                      "Total Jobs",
                    ],
                    [
                      "bi-check-circle",
                      analytics.active_jobs,
                      "Jobs Marked Active",
                    ],
                    [
                      "bi-file-earmark-text",
                      analytics.total_applications,
                      "Applications",
                    ],
                    [
                      "bi-currency-rupee",
                      `₹${formatCurrency(analytics.average_salary)}`,
                      "Avg. Annual Salary Midpoint",
                    ],
                  ].map(([icon, value, label]) => (

                    <div
                      className="col-sm-6 col-xl-3"
                      key={label}
                    >

                      <div className="dashboard-stat">

                        <i className={`bi ${icon}`}></i>

                        <h2 style={{
                          fontSize: label.includes("Salary")
                            ? "25px"
                            : "36px",
                        }}>
                          {value}
                        </h2>

                        <p>{label}</p>

                      </div>

                    </div>

                  ))}

                </div>

                <div className="dashboard-panel">

                  <h4>SmartHire Platform Overview</h4>

                  <p>
                    Analyze recruitment activities, job postings,
                    registered users and candidate applications
                    using database-driven statistics.
                  </p>

                  <button
                    className="btn primary-btn"
                    onClick={() => setTab("analytics")}
                  >
                    View Recruitment Analytics
                  </button>

                </div>

              </>

            )}

            {tab === "analytics" && analytics && (

              <>

                <div className="row g-4 mb-4">

                  <div className="col-md-6">

                    {renderBreakdown(
                      "Job Types",
                      analytics.job_types
                    )}

                  </div>

                  <div className="col-md-6">

                    {renderBreakdown(
                      "Job Locations",
                      analytics.job_locations
                    )}

                  </div>

                  <div className="col-12">

                    {renderBreakdown(
                      "Application Status",
                      analytics.application_status
                    )}

                  </div>

                </div>

                <div className="dashboard-panel">

                  <h4>Recruitment Analytics Charts</h4>

                  <p>
                    Charts generated using Pandas, NumPy
                    and Matplotlib.
                  </p>

                  {chart && (

                    <img
                      src={chart}
                      alt="Job types, job locations and application status charts"
                      className="img-fluid rounded"
                    />

                  )}

                </div>

              </>

            )}

            {tab === "reports" && (

              <div className="dashboard-panel">

                <h4>Recruitment Analytics Report</h4>

                <p>
                  View and download the recruitment analytics
                  chart generated from the SmartHire database.
                </p>

                {chart ? (

                  <>

                    <img
                      src={chart}
                      className="img-fluid rounded border"
                      alt="SmartHire recruitment analytics report"
                    />

                    <button
                      className="btn primary-btn mt-4"
                      onClick={downloadChart}
                    >

                      <i className="bi bi-download me-2"></i>

                      Download Analytics Report

                    </button>

                  </>

                ) : (

                  <p>Report is not available yet.</p>

                )}

              </div>

            )}

            {tab === "management" && (

              <div className="dashboard-panel">

                <h4>System Management</h4>

                <p>
                  Use the Django administration panel to manage
                  users, companies, jobs, resumes and applications.
                </p>

                <div className="row g-3 mb-4">

                  {[
                    ["bi-people", "User Management"],
                    ["bi-building", "Company Management"],
                    ["bi-briefcase", "Job Management"],
                    ["bi-file-earmark-person", "Resume Management"],
                    ["bi-clipboard-check", "Application Management"],
                  ].map(([icon, label]) => (

                    <div className="col-md-6" key={label}>

                      <div className="resume-list-item">

                        <i className={`bi ${icon}`}></i>

                        <strong>{label}</strong>

                      </div>

                    </div>

                  ))}

                </div>

                <a
                  href="http://127.0.0.1:8000/admin/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn primary-btn"
                >

                  <i className="bi bi-box-arrow-up-right me-2"></i>

                  Open Django Admin Panel

                </a>

                <p className="mt-3 mb-0">

                  <small>
                    Django Admin may require a separate login.
                  </small>

                </p>

              </div>

            )}

          </div>

        </div>

      </div>

    </section>

  );
}
