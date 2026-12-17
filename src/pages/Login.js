import React, { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/loginregister.css";
import schoolImage from "../imgs/schoolpic.png";
import logo from "../imgs/liblogo.png";
import PasswordInput from "../ui/PasswordInput";
import { beginAuthSession, clearAuthData, hasAuthSession } from "../utils/authHelper";
import OverdueModal from "../components/OverdueModal";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [overdueBooks, setOverdueBooks] = useState(() => (
    Array.isArray(location.state?.overdueBooks) ? location.state.overdueBooks : null
  ));
  const [overdueCheckError, setOverdueCheckError] = useState("");

  const checkOverdueBooks = useCallback(async (email) => {
    const response = await fetch(
      `https://paranaque-web-system.onrender.com/api/transactions/overdue/user/${encodeURIComponent(email)}`
    );
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Unable to verify overdue books.");
    }
    return Array.isArray(data.overdue) ? data.overdue : [];
  }, []);

  // Check if user is already logged in and redirect
  useEffect(() => {
    if (Array.isArray(location.state?.overdueBooks) && location.state.overdueBooks.length > 0) {
      setOverdueBooks(location.state.overdueBooks);
      return;
    }
    if (!hasAuthSession()) return;

    // Older sessions predate the server-issued access token required by protected log APIs.
    if (!localStorage.getItem("token")) {
      clearAuthData();
      return;
    }

    const userEmail = localStorage.getItem("userEmail");
    const user = localStorage.getItem("user");
    
    // If user is logged in, redirect to appropriate dashboard
    if (userEmail && user) {
      try {
        const userData = JSON.parse(user);
        if (!userData || typeof userData !== "object" || Array.isArray(userData)) {
          clearAuthData();
          return;
        }

        if (userData.role === "admin" || userData.role === "librarian") {
          navigate("/admin-dashboard", { replace: true });
        } else {
          checkOverdueBooks(userEmail)
            .then((books) => {
              if (books.length > 0) {
                setOverdueBooks(books);
                return;
              }
              navigate("/user-home", { replace: true });
            })
            .catch((error) => {
              console.error("Error checking overdue books:", error);
              setOverdueCheckError("We couldn't verify your return status. Retry before continuing.");
            });
        }
      } catch (e) {
        console.error("Error parsing user data:", e);
      }
    } else {
      clearAuthData();
    }
  }, [checkOverdueBooks, location.state, navigate]);

  const retryOverdueCheck = async () => {
    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) {
      clearAuthData();
      return;
    }

    try {
      setOverdueCheckError("");
      const books = await checkOverdueBooks(userEmail);
      if (books.length > 0) {
        setOverdueBooks(books);
        return;
      }
      setOverdueBooks(null);
      navigate("/user-home", { replace: true });
    } catch (error) {
      console.error("Error checking overdue books:", error);
      setOverdueCheckError("We couldn't verify your return status. Retry before continuing.");
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Show loading indicator
      Swal.fire({
        title: "Logging in...",
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });

      const res = await axios.post("https://paranaque-web-system.onrender.com/api/auth/login", form);
      const user = res.data.user;

      // Only redirect admin/librarian immediately
      if (user.role === "admin" || user.role === "librarian") {
        Swal.hideLoading();
        
        await Swal.fire({
          title: "Parañaledge",
          text: res.data.message,
          icon: "success",
          confirmButtonText: "OK"
        });
        localStorage.setItem("userEmail", user.email);
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("token", res.data.accessToken);
        beginAuthSession(user.email);
        console.log("Admin or Librarian logged in:", user);
        navigate("/admin-dashboard");
      } else {
        // For regular users, check for overdue books first
        localStorage.setItem("userEmail", user.email);
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("token", res.data.accessToken);
        beginAuthSession(user.email);
        Swal.hideLoading();
        
        await Swal.fire({
          title: "Parañaledge",
          text: res.data.message,
          icon: "success",
          confirmButtonText: "OK"
        });

        console.log("User logged in:", user);
        try {
          const books = await checkOverdueBooks(user.email);
          if (books.length > 0) {
            setOverdueBooks(books);
            return;
          }
        } catch (error) {
          console.error("Error checking overdue books:", error);
          setOverdueCheckError("We couldn't verify your return status. Retry before continuing.");
          return;
        }
        navigate("/user-home");
      }
    } catch (err) {
      Swal.hideLoading();
      setLoading(false);
      console.log(err);
      const message = err.response?.data?.message;
      if (message === "Please verify your email before logging in.") {
        await Swal.fire({
          title: "Parañaledge",
          text: "Please check your email inbox and verify your account before logging in.",
          icon: "warning",
          confirmButtonText: "OK"
        });
      } else {
        await Swal.fire({
          title: "Parañaledge",
          text: message || "Login failed.",
          icon: "error",
          confirmButtonText: "OK"
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="auth-container">
        <div className="auth-wrapper">
          <div className="auth-image">
            <img src={schoolImage} alt="School" />
          </div>
          <div className="auth-card">
            <img className="logo" src={logo} alt="logo" />
            <h2>Welcome to Parañaledge</h2>
            {overdueCheckError && (
              <div role="alert" style={{ marginBottom: "12px", color: "#b71c1c" }}>
                <p>{overdueCheckError}</p>
                <button type="button" onClick={retryOverdueCheck}>Retry status check</button>
              </div>
            )}
            <form className="auth-form" onSubmit={handleLogin}>
              <input
                type="text"
                name="email"
                placeholder="Email"
                value={form.email}
                onChange={handleChange}
                autoComplete="off"
                required
              />
              <PasswordInput
                type="password"
                name="password"
                placeholder="Password"
                value={form.password}
                onChange={handleChange}
                required
              />
              <button type="submit" disabled={loading} style={{ opacity: loading ? 0.6 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}>
                {loading ? "Logging in..." : "Log In"}
              </button>
            </form>
            <div style={{ textAlign: "center", marginTop: "15px" }}>
              Don’t have an account?{" "}
              <Link to="/register" style={{ color: "#2e7d32", fontWeight: "bold" }}>
                Register
              </Link>
            </div>
            <div style={{ textAlign: "center", marginTop: "10px" }}>
              <Link to="/forgot-password" style={{ color: "#2e7d32", fontWeight: "bold", fontSize: "14px" }}>
                Forgot Password?
              </Link>
            </div>
            <div style={{ textAlign: "center", marginTop: "20px", paddingTop: "20px", borderTop: "1px solid #e0e0e0" }}>
              <button
                type="button"
                onClick={() => navigate("/landing")}
                style={{
                  width: "100%",
                  padding: "10px",
                  backgroundColor: "#f5f5f5",
                  border: "2px solid #2e7d32",
                  color: "#2e7d32",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "14px",
                  transition: "all 0.3s ease"
                }}
                onMouseEnter={(e) => {
                  e.target.backgroundColor = "#e8f5e9";
                }}
                onMouseLeave={(e) => {
                  e.target.backgroundColor = "#f5f5f5";
                }}
              >
                Browse Books Without Login
              </button>
            </div>
          </div>
        </div>
      </div>
      {overdueBooks && overdueBooks.length > 0 && (
        <OverdueModal
          overdueBooks={overdueBooks}
          userEmail={localStorage.getItem("userEmail") || ""}
          onAccessRestored={() => navigate("/user-home", { replace: true })}
          onLogout={() => {
            setOverdueBooks(null);
            navigate("/", { replace: true, state: null });
          }}
        />
      )}
    </>
  );
}

export default Login;
