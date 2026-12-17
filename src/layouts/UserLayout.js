// src/components/UserLayout.js
import React, { useCallback, useEffect, useState, createContext } from "react";
import { Outlet, Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Swal from "sweetalert2";
import {
  faHouse,
  faBookOpen,
  faRightFromBracket,
  faUser,
  faBook
} from "@fortawesome/free-solid-svg-icons";
import {
  faBookmark,
  faQuestionCircle,
  faInfoCircle
} from "@fortawesome/free-solid-svg-icons";
import ChatPopup from "../pages/ChatPopup";
import NotificationBell from "../components/NotificationBell";
import "../components/App.css";
import logo from "../imgs/liblogo.png";
import { clearAuthData } from "../utils/authHelper";
import "../styles/user-dashboard.css";

// Create context
export const SearchContext = createContext();
export const UserProfileContext = createContext();

const UserLayout = () => {
  const navigate = useNavigate();
  const userEmail = localStorage.getItem("userEmail") || "";
  const [overdueBooks, setOverdueBooks] = useState(null);
  const [overdueCheckError, setOverdueCheckError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [profilePicture, setProfilePicture] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null")?.profilePicture || "";
    } catch {
      return "";
    }
  });
  const [profilePictureFailed, setProfilePictureFailed] = useState(false);

  const updateProfilePicture = useCallback((picture) => {
    const nextPicture = picture || "";
    setProfilePicture(nextPicture);
    setProfilePictureFailed(false);

    try {
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      if (storedUser && typeof storedUser === "object") {
        localStorage.setItem("user", JSON.stringify({ ...storedUser, profilePicture: nextPicture }));
      }
    } catch (error) {
      console.error("Could not update the saved profile photo:", error);
    }
  }, []);

  const checkOverdueBooks = useCallback(async () => {
    if (!userEmail) {
      setOverdueBooks([]);
      return;
    }

    try {
      const response = await fetch(
        `https://paranaque-web-system.onrender.com/api/transactions/overdue/user/${encodeURIComponent(userEmail)}`
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Unable to verify overdue books.");
      }

      const overdue = Array.isArray(data.overdue) ? data.overdue : [];
      setOverdueBooks(overdue);
      setOverdueCheckError("");
      if (overdue.length > 0) {
        navigate("/", { replace: true, state: { overdueBooks: overdue } });
      }
    } catch (error) {
      console.error("Error checking overdue books:", error);
      setOverdueCheckError("We couldn't verify your return status. Please retry before continuing.");
      navigate("/", { replace: true });
    }
  }, [navigate, userEmail]);

  useEffect(() => {
    checkOverdueBooks();
    const interval = setInterval(checkOverdueBooks, 15000);
    return () => clearInterval(interval);
  }, [checkOverdueBooks]);

  useEffect(() => {
    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) return undefined;

    let isCurrent = true;
    const loadProfilePicture = async () => {
      try {
        const response = await fetch(
          `https://paranaque-web-system.onrender.com/api/auth/profile/${encodeURIComponent(userEmail)}`
        );
        if (!response.ok) return;

        const profile = await response.json();
        if (isCurrent) updateProfilePicture(profile.profilePicture || "");
      } catch (error) {
        console.error("Could not load the profile photo:", error);
      }
    };

    loadProfilePicture();
    return () => { isCurrent = false; };
  }, [updateProfilePicture]);

  const handleLogout = async () => {
    // Show confirmation dialog
    const result = await Swal.fire({
      title: "Are you sure you want to log out?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#0d47a1",
      cancelButtonColor: "#757575",
      confirmButtonText: "Log out",
      cancelButtonText: "Cancel",
      allowOutsideClick: false,
      allowEscapeKey: false
    });

    // If user clicked cancel, return
    if (!result.isConfirmed) {
      return;
    }

    const userEmail = localStorage.getItem("userEmail");
    
    // Log the logout to the backend
    if (userEmail) {
      try {
        await fetch('https://paranaque-web-system.onrender.com/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: userEmail })
        });
      } catch (err) {
        console.error('Error logging logout:', err);
      }
    }

    clearAuthData();
    
    // Navigate to login page with replace to prevent back button access
    navigate("/", { replace: true });
  };

  if (overdueBooks === null || overdueCheckError) {
    return (
      <div role="alert" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px", textAlign: "center" }}>
        <div>
          <h2>{overdueBooks === null ? "Checking your return status..." : "Unable to verify return status"}</h2>
          {overdueCheckError && <p>{overdueCheckError}</p>}
          <button type="button" onClick={checkOverdueBooks}>Retry</button>
          <button type="button" onClick={handleLogout} style={{ marginLeft: "8px" }}>Log out</button>
        </div>
      </div>
    );
  }

  return (
    <UserProfileContext.Provider value={{ updateProfilePicture }}>
      <SearchContext.Provider value={searchTerm}>
      <div className="dashboard user-dashboard-shell">
        <aside className="sidebar">
          <div className="logo2">
            <img style={{ width: '50px' }} src={logo} alt="School" />
          </div>
          <nav className="nav-links">
            <Link to="/user-home">
              <FontAwesomeIcon style={{ fontSize: '20px' }} icon={faHouse} /> <span>Home</span>
            </Link>
            <Link to="/user-home/genres">
              <FontAwesomeIcon style={{ fontSize: '20px' }} icon={faBookOpen} /> <span>Catalogs</span>
            </Link>
            <Link to="/user-home/bookmarks">
              <FontAwesomeIcon style={{ fontSize: '20px' }} icon={faBookmark} /> <span>Bookmarks</span>
            </Link>
            <Link to="/user-home/shelf">
              <FontAwesomeIcon style={{ fontSize: '20px' }} icon={faBook} /> <span>My Shelf</span>
            </Link>
            <Link to="/user-home/faq">
              <FontAwesomeIcon style={{ fontSize: '20px' }} icon={faQuestionCircle} /> <span>FAQ</span>
            </Link>
            <Link to="/user-home/about">
              <FontAwesomeIcon style={{ fontSize: '20px' }} icon={faInfoCircle} /> <span>About</span>
            </Link>
            <button onClick={handleLogout}>
              <FontAwesomeIcon style={{ fontSize: '20px' }} icon={faRightFromBracket} /> <span>Logout</span>
            </button>
          </nav>
        </aside>

        <main className="main-content">
          <header className="header justify-between">
            <div className="search-container">
              <input
                type="text"
                placeholder="Search here..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="header-actions">
              <NotificationBell />
              <Link to="/user-home/profile" className="profile-link" aria-label="Go to your profile" title="Your profile">
                {profilePicture && !profilePictureFailed ? (
                  <img
                    src={profilePicture}
                    alt=""
                    className="profile-link-avatar"
                    onError={() => setProfilePictureFailed(true)}
                  />
                ) : (
                  <FontAwesomeIcon icon={faUser} />
                )}
              </Link>
            </div>
          </header>

          <section className="content">
            <Outlet />
          </section>
        </main>

        <ChatPopup />
      </div>
      </SearchContext.Provider>
    </UserProfileContext.Provider>
  );
};

export default UserLayout;
