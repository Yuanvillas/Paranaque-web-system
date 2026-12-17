import React, { useEffect, useState } from "react";
import { authenticatedFetch } from "../utils/authHelper";
import { useNavigate } from "react-router-dom";
import "../components/App.css";
import "../styles/user-management.css";
import TransactionHistoryModal from "../components/TransactionHistoryModal";

const LibrarianUserManagement = () => {
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [viewUserLogs, setViewUserLogs] = useState(null);
  const [error, setError] = useState("");
  const [filterRole, setFilterRole] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const navigate = useNavigate();

  const fetchUsers = async () => {
    try {
      const res = await fetch("https://paranaque-web-system.onrender.com/api/auth/users");
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users);
      } else {
        setError(data.error || "Failed to fetch users.");
      }
    } catch (err) {
      setError("Error fetching users.");
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await authenticatedFetch("https://paranaque-web-system.onrender.com/api/logs");
      const data = await res.json();
      if (res.ok) {
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Error fetching logs:", err);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchLogs();
  }, []);

  const handleViewHistory = (email) => {
    setViewUserLogs(email);
  };

  const closeHistoryModal = () => {
    setViewUserLogs(null);
  };

  return (
    <div className="dashboard">
      <main className="main-content">
        <section className="content">
          <div className="um">
            <div className="um-header">
              <div className="um-heading">
                <button className="um-back-btn" onClick={() => navigate('/librarian-dashboard')}>
                  ← Dashboard
                </button>
                <div>
                  <p className="um-eyebrow">LIBRARY DIRECTORY</p>
                  <h1 className="um-title">User Management</h1>
                  <p className="um-subtitle">{users.length} accounts · View-only access</p>
                </div>
              </div>
              <div className="um-header-actions">
                <span className="um-readonly-badge">View-only access</span>
              </div>
            </div>

            {error && <div className="um-error">{error}</div>}

            <div className="um-toolbar">
              <label className="um-search-field">
                <span aria-hidden="true">⌕</span>
                <input
                  type="text"
                  aria-label="Search users"
                  placeholder="Search by name, email, or contact..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </label>
              <div className="um-filter-buttons" role="group" aria-label="Filter by account role">
                {[
                  { role: 'all', label: 'All accounts', count: users.length, className: 'um-filter-all' },
                  { role: 'user', label: 'Members', count: users.filter(user => user.role === 'user').length, className: 'um-filter-user' },
                  { role: 'librarian', label: 'Librarians', count: users.filter(user => user.role === 'librarian').length, className: 'um-filter-librarian' },
                  { role: 'admin', label: 'Admins', count: users.filter(user => user.role === 'admin').length, className: 'um-filter-admin' }
                ].map((filter) => (
                  <button
                    key={filter.role}
                    type="button"
                    className={`um-filter-btn ${filter.className} ${filterRole === filter.role ? 'active' : ''}`}
                    onClick={() => {
                      setFilterRole(filter.role);
                      setCurrentPage(1);
                    }}
                    aria-pressed={filterRole === filter.role}
                  >
                    {filter.label}<span>{filter.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {users.length === 0 ? (
              <p className="um-empty">No users found.</p>
            ) : (() => {
              const filteredUsers = users
                .filter(user => filterRole === 'all' || user.role === filterRole)
                .filter(user => {
                  const searchLower = searchQuery.toLowerCase();
                  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.toLowerCase();
                  const email = String(user.email || '').toLowerCase();
                  const contact = String(user.contactNumber || '').toLowerCase();
                  return (
                    fullName.includes(searchLower) ||
                    email.includes(searchLower) ||
                    contact.includes(searchLower)
                  );
                });

              const totalPages = Math.ceil(filteredUsers.length / pageSize);
              const startIndex = (currentPage - 1) * pageSize;
              const paginatedUsers = filteredUsers.slice(startIndex, startIndex + pageSize);

              return (
                <div>
                  <div className="um-table-heading">
                    <div>
                      <h2>Account list</h2>
                      <p>View profiles and open transaction history.</p>
                    </div>
                    <span>{filteredUsers.length} {filteredUsers.length === 1 ? 'result' : 'results'}</span>
                  </div>
                  {totalPages > 1 && (
                    <div className="um-pagination">
                      <button
                        type="button"
                        onClick={() => setCurrentPage(currentPage - 1)}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </button>
                      <span className="um-page-info">
                        Page {currentPage} of {totalPages}
                        <small>Showing {paginatedUsers.length} of {filteredUsers.length} accounts</small>
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </button>
                    </div>
                  )}
                  <div className="um-table-wrapper">
                    <table className="um-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Contact</th>
                          <th>Address</th>
                          <th>Role</th>
                          <th className="um-actions-col">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedUsers.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="um-empty-cell">No users match this search.</td>
                          </tr>
                        ) : (
                          paginatedUsers.map((user) => (
                            <tr key={user._id} className={`um-row um-row-${user.role}`}>
                              <td>{user.firstName} {user.lastName}</td>
                              <td>{user.email}</td>
                              <td>{user.contactNumber}</td>
                              <td>{user.address}</td>
                              <td>
                                <span className={`um-role-badge um-role-${user.role}`}>
                                  {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                                </span>
                              </td>
                              <td className="um-actions">
                                <button
                                  type="button"
                                  onClick={() => handleViewHistory(user.email)}
                                  className="um-btn um-save"
                                >
                                  View History
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>
      </main>

      {viewUserLogs && (
        <TransactionHistoryModal
          logs={logs}
          userEmail={viewUserLogs}
          onClose={closeHistoryModal}
        />
      )}
    </div>
  );
};

export default LibrarianUserManagement;
