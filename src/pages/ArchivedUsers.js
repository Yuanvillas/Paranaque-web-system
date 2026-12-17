import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faTrash, faUndo } from "@fortawesome/free-solid-svg-icons";
import "../components/App.css";
import "../styles/user-management.css";
import "../styles/archived-users.css";

const ArchivedUsers = () => {
  const [archivedUsers, setArchivedUsers] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const fetchArchivedUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch("https://paranaque-web-system.onrender.com/api/auth/archived-users");
      const data = await res.json();
      if (res.ok) {
        setArchivedUsers(Array.isArray(data.users) ? data.users : []);
        setError("");
      } else {
        setError(data.error || "Failed to fetch archived users.");
      }
    } catch (err) {
      setError("Error fetching archived users.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArchivedUsers();
  }, []);

  const permanentlyDeleteUser = async (userId, userEmail) => {
    const confirm = window.confirm(
      `Are you sure you want to PERMANENTLY delete ${userEmail}? This action cannot be undone.`
    );
    if (!confirm) return;

    try {
      const res = await fetch(`https://paranaque-web-system.onrender.com/api/auth/archived-users/${userId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setArchivedUsers((currentUsers) => currentUsers.filter(user => user._id !== userId));
        await Swal.fire({
          title: "Parañaledge",
          text: "User permanently deleted.",
          icon: "success",
          confirmButtonText: "OK"
        });
      } else {
        const data = await res.json();
        await Swal.fire({
          title: "Parañaledge",
          text: data.error || "Failed to delete user.",
          icon: "error",
          confirmButtonText: "OK"
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: "Parañaledge",
        text: "Error deleting user.",
        icon: "error",
        confirmButtonText: "OK"
      });
    }
  };

  const permanentlyDeleteAllUsers = async () => {
    const confirmation = await Swal.fire({
      title: "Permanently delete all archived users?",
      text: `This will permanently delete ${archivedUsers.length} archived account record(s). Active accounts and transactions will not be deleted.`,
      icon: "warning",
      input: "text",
      inputLabel: 'Type "admin" to confirm',
      inputPlaceholder: "admin",
      showCancelButton: true,
      confirmButtonText: "Delete All",
      confirmButtonColor: "#d33",
      cancelButtonText: "Cancel",
      inputValidator: (value) => {
        if (value !== "admin") {
          return 'You must type "admin" exactly to continue.';
        }
      },
    });

    if (!confirmation.isConfirmed) return;

    try {
      const res = await fetch("https://paranaque-web-system.onrender.com/api/auth/archived-users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: confirmation.value }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete archived users.");
      }

      setArchivedUsers([]);
      await Swal.fire({
        title: "Parañaledge",
        text: `${data.deletedCount} archived user record(s) permanently deleted.`,
        icon: "success",
        confirmButtonText: "OK",
      });
    } catch (err) {
      console.error("Error permanently deleting all archived users:", err);
      await Swal.fire({
        title: "Parañaledge",
        text: err.message || "Error deleting archived users.",
        icon: "error",
        confirmButtonText: "OK",
      });
    }
  };

  const restoreUser = async (userId, userEmail) => {
    const confirm = window.confirm(
      `Are you sure you want to restore ${userEmail} to active users?`
    );
    if (!confirm) return;

    try {
      const res = await fetch(`https://paranaque-web-system.onrender.com/api/auth/archived-users/${userId}/restore`, {
        method: "PUT",
      });
      if (res.ok) {
        setArchivedUsers((currentUsers) => currentUsers.filter(user => user._id !== userId));
        await Swal.fire({
          title: "Parañaledge",
          text: "User restored successfully.",
          icon: "success",
          confirmButtonText: "OK"
        });
      } else {
        const data = await res.json();
        await Swal.fire({
          title: "Parañaledge",
          text: data.error || "Failed to restore user.",
          icon: "error",
          confirmButtonText: "OK"
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: "Parañaledge",
        text: "Error restoring user.",
        icon: "error",
        confirmButtonText: "OK"
      });
    }
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredUsers = archivedUsers.filter((user) => {
    const searchText = [
      user.firstName,
      user.lastName,
      user.email,
      user.contactNumber,
      user.address,
      user.role
    ].filter(Boolean).join(" ").toLowerCase();
    return searchText.includes(normalizedSearch);
  });
  const roleCounts = archivedUsers.reduce((counts, user) => {
    const role = String(user.role || "user").toLowerCase();
    counts[role] = (counts[role] || 0) + 1;
    return counts;
  }, {});

  return (
    <div className="dashboard">
      <main className="main-content">
        <section className="content">
          <div className="um archived-users-page">
            <header className="um-header">
              <div className="um-heading">
                <button className="um-back-btn" onClick={() => navigate("/admin/user-management")}>
                  <FontAwesomeIcon icon={faArrowLeft} />
                  <span>Users</span>
                </button>
                <div>
                  <p className="um-eyebrow">ACCOUNT RECOVERY</p>
                  <h1 className="um-title">Archived Users</h1>
                  <p className="um-subtitle">Restore accounts or permanently remove archived records.</p>
                </div>
              </div>
              <button
                type="button"
                className="archived-users-delete-all"
                onClick={permanentlyDeleteAllUsers}
                disabled={archivedUsers.length === 0}
              >
                <FontAwesomeIcon icon={faTrash} />
                <span>Delete all</span>
                <strong>{archivedUsers.length}</strong>
              </button>
            </header>

            {error && <div className="um-error" role="alert">{error}</div>}

            <div className="archived-users-stats">
              <div className="archived-users-stat archived-users-stat-total">
                <span>Total archived</span>
                <strong>{archivedUsers.length}</strong>
              </div>
              <div className="archived-users-stat">
                <span>Members</span>
                <strong>{roleCounts.user || 0}</strong>
              </div>
              <div className="archived-users-stat">
                <span>Librarians</span>
                <strong>{roleCounts.librarian || 0}</strong>
              </div>
              <div className="archived-users-stat">
                <span>Admins</span>
                <strong>{roleCounts.admin || 0}</strong>
              </div>
            </div>

            <div className="um-toolbar archived-users-toolbar">
              <label className="um-search-field">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  aria-label="Search archived users"
                  placeholder="Search by name, email, contact, address, or role..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </label>
              <span className="archived-users-result-count">
                {filteredUsers.length} {filteredUsers.length === 1 ? "account" : "accounts"}
              </span>
            </div>

            {loading ? (
              <div className="archived-users-state" role="status">Loading archived accounts...</div>
            ) : archivedUsers.length === 0 ? (
              <div className="archived-users-state">
                <span className="archived-users-state-icon">✓</span>
                <h2>No archived accounts</h2>
                <p>Accounts you archive will appear here, where you can restore or permanently delete them.</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="archived-users-state">
                <h2>No matching accounts</h2>
                <p>Try a different search term.</p>
              </div>
            ) : (
              <>
                <div className="um-table-heading">
                  <div>
                    <h2>Archived account list</h2>
                    <p>Restoring makes an account active again. Permanent deletion cannot be undone.</p>
                  </div>
                </div>
                <div className="um-table-wrapper archived-users-table-wrapper">
                  <table className="um-table archived-users-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Contact</th>
                        <th>Address</th>
                        <th>Role</th>
                        <th>Archived</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((user) => {
                        const role = String(user.role || "user").toLowerCase();
                        const archivedDate = user.archivedAt && !Number.isNaN(new Date(user.archivedAt).getTime())
                          ? new Date(user.archivedAt).toLocaleDateString()
                          : "—";
                        return (
                          <tr key={user._id} className={`um-row um-row-${role}`}>
                            <td>{[user.firstName, user.lastName].filter(Boolean).join(" ") || "Unnamed account"}</td>
                            <td>{user.email || "—"}</td>
                            <td>{user.contactNumber || "—"}</td>
                            <td>{user.address || "—"}</td>
                            <td>
                              <span className={`archived-user-role archived-user-role-${role}`}>
                                {role}
                              </span>
                            </td>
                            <td>{archivedDate}</td>
                            <td>
                              <div className="archived-users-actions">
                                <button
                                  type="button"
                                  className="archived-users-restore"
                                  onClick={() => restoreUser(user._id, user.email)}
                                  title="Restore user to active"
                                >
                                  <FontAwesomeIcon icon={faUndo} />
                                  <span>Restore</span>
                                </button>
                                <button
                                  type="button"
                                  className="archived-users-delete"
                                  onClick={() => permanentlyDeleteUser(user._id, user.email)}
                                  title="Permanently delete user"
                                >
                                  <FontAwesomeIcon icon={faTrash} />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default ArchivedUsers;
