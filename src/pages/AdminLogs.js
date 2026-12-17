import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faHistory, faCheckCircle, faTimesCircle, faShieldAlt } from "@fortawesome/free-solid-svg-icons";
import "../components/App.css";
import "../styles/admin-logs.css";
import { authenticatedFetch } from "../utils/authHelper";

const AdminLogs = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState(null);
  const [filterAction, setFilterAction] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);

  useEffect(() => {
    authenticatedFetch("https://paranaque-web-system.onrender.com/api/logs")
      .then((res) => res.json())
      .then((data) => {
        setLogs(data.logs);
      })
      .catch((err) => {
        console.error('Error fetching logs:', err);
        setError("Failed to fetch logs.");
      });
  }, []);

  const getActionIcon = (action) => {
    if (action.includes("Successful login")) return { icon: faCheckCircle, variant: "success" };
    if (action.includes("Failed login")) return { icon: faTimesCircle, variant: "failed" };
    if (action.includes("logged out")) return { icon: faShieldAlt, variant: "logout" };
    return { icon: faHistory, variant: "default" };
  };

  const filteredLogs = filterAction === "all" 
    ? logs 
    : logs.filter(log => log.action.toLowerCase().includes(filterAction.toLowerCase()));

  return (
    <div className="log-activity-page">
      <main className="logs-shell">
        <header className="logs-header">
          <button type="button" onClick={() => navigate(-1)} className="logs-back-button">
            <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
            Back
          </button>
          <div className="logs-title-group">
            <p className="logs-eyebrow">SECURITY & ACTIVITY</p>
            <h1>
              <FontAwesomeIcon icon={faHistory} aria-hidden="true" />
              Log Activities
            </h1>
            <p>Review sign-ins and recent account activity across the library.</p>
          </div>
          <div className="logs-total-card" aria-live="polite">
            <span>Matching events</span>
            <strong>{filteredLogs.length}</strong>
          </div>
        </header>

        <section className="logs-filter-card" aria-label="Filter logs by action">
          <div className="logs-filter-heading">
            <h2>Activity filters</h2>
            <p>Choose an event type to narrow the log.</p>
          </div>
          <div className="logs-filter-buttons">
          <button 
            type="button"
            onClick={() => setFilterAction("all")}
            className={`logs-filter-button ${filterAction === "all" ? "active" : ""}`}
            aria-pressed={filterAction === "all"}
          >
            All ({logs.length})
          </button>
          <button 
            type="button"
            onClick={() => setFilterAction("success")}
            className={`logs-filter-button ${filterAction === "success" ? "active" : ""}`}
            aria-pressed={filterAction === "success"}
          >
            Successful ({logs.filter(l => l.action.includes("Successful")).length})
          </button>
          <button 
            type="button"
            onClick={() => setFilterAction("failed")}
            className={`logs-filter-button ${filterAction === "failed" ? "active" : ""}`}
            aria-pressed={filterAction === "failed"}
          >
            Failed ({logs.filter(l => l.action.includes("Failed")).length})
          </button>
          <button 
            type="button"
            onClick={() => setFilterAction("logged out")}
            className={`logs-filter-button ${filterAction === "logged out" ? "active" : ""}`}
            aria-pressed={filterAction === "logged out"}
          >
            Logout ({logs.filter(l => l.action.includes("logged out")).length})
          </button>
        </div>
      </section>

      {error && <p className="logs-error-message" role="alert">{error}</p>}
      
      {(() => {
        // Calculate pagination
        const totalPages = Math.ceil(filteredLogs.length / pageSize);
        const startIndex = (currentPage - 1) * pageSize;
        const endIndex = startIndex + pageSize;
        const paginatedLogs = filteredLogs.slice(startIndex, endIndex);

        // Reset to page 1 if current page exceeds total pages
        if (currentPage > totalPages && totalPages > 0) {
          setCurrentPage(1);
        }

        return (
          <div className="logs-results">
            {totalPages > 1 && (
              <div className="logs-pagination">
                <button
                  type="button"
                  className="logs-page-button"
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  ← Previous
                </button>

                <span className="logs-page-count">
                  Page {currentPage} of {totalPages} (Showing {paginatedLogs.length} of {filteredLogs.length} logs)
                </span>

                <button
                  type="button"
                  className="logs-page-button"
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next →
                </button>
              </div>
            )}
            <div className="logs-table-wrapper">
              <table className="log-table">
                <caption className="logs-table-caption">All user activity logs</caption>
                <thead>
                  <tr>
                    <th scope="col">Email</th>
                    <th scope="col">Action</th>
                    <th scope="col">Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLogs.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="logs-empty-cell">
                        <FontAwesomeIcon icon={faHistory} aria-hidden="true" />
                        <span>No activity logs found.</span>
                      </td>
                    </tr>
                  ) : (
                    paginatedLogs.map((log, idx) => {
                      const actionInfo = getActionIcon(log.action);
                      return (
                        <tr key={idx} className="logs-row">
                          <td className="logs-cell">
                            <span className="logs-email">{log.userEmail}</span>
                          </td>
                          <td className="logs-cell">
                            <div className="logs-action-cell">
                              <span className={`logs-action-icon ${actionInfo.variant}`}>
                                <FontAwesomeIcon icon={actionInfo.icon} aria-hidden="true" />
                              </span>
                              <span className="logs-action-text">
                                {log.description || log.action}
                              </span>
                            </div>
                          </td>
                          <td className="logs-cell">
                            <time className="logs-timestamp" dateTime={log.timestamp}>
                              {new Date(log.timestamp).toLocaleString()}
                            </time>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}
      </main>
    </div>
  );
};

export default AdminLogs;
