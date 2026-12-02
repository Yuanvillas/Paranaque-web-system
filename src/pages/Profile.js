// src/pages/Profile.js
import React, { useContext, useEffect, useState } from "react";
import Swal from "sweetalert2";
import axios from "axios";
import "../styles/profile.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { UserProfileContext } from "../layouts/UserLayout";
import {
  faCamera,
  faEnvelope,
  faKey,
  faLocationDot,
  faPen,
  faPhone,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";

const Profile = () => {
  const { updateProfilePicture } = useContext(UserProfileContext);
  const [user, setUser] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({});
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [uploadingPicture, setUploadingPicture] = useState(false);
  
  const [passwordError, setPasswordError] = useState("");

  const email = localStorage.getItem("userEmail");

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await axios.get(`https://paranaque-web-system.onrender.com/api/auth/profile/${email}`);
        setUser(res.data);
        setForm(res.data);
        updateProfilePicture(res.data.profilePicture || "");
      } catch (err) {
        console.error(err);
      }
    };

    if (email) fetchUser();
  }, [email, updateProfilePicture]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      const res = await axios.put(`https://paranaque-web-system.onrender.com/api/auth/profile/${email}`, form);

      await Swal.fire({
        title: "Parañaledge",
        text: res.data.message,
        icon: "success",
        confirmButtonText: "OK"
      });
      setUser(res.data.user);

      if (form.email !== email) {
        localStorage.setItem("userEmail", form.email);
      }

      setEditMode(false);
    } catch (err) {
      await Swal.fire({
        title: "Parañaledge",
        text: err.response?.data?.message || "Update failed.",
        icon: "error",
        confirmButtonText: "OK"
      });
    }
  };

  const handlePasswordChange = async () => {
    const { currentPassword, newPassword, confirmNewPassword } = passwordData;

    if (newPassword !== confirmNewPassword) {
      await Swal.fire({
        title: "Parañaledge",
        text: "New passwords do not match.",
        icon: "warning",
        confirmButtonText: "OK"
      });
      return;
    }

    try {
      const res = await axios.put(`https://paranaque-web-system.onrender.com/api/auth/change-password`, {
        email,
        currentPassword,
        newPassword,
      });

      await Swal.fire({
        title: "Parañaledge",
        text: res.data.message,
        icon: "success",
        confirmButtonText: "OK"
      });
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
      setPasswordError("");
      setShowPasswordForm(false);
    } catch (err) {
      await Swal.fire({
        title: "Parañaledge",
        text: err.response?.data?.message || "Password change failed.",
        icon: "error",
        confirmButtonText: "OK"
      });
    }
  };

  const validatePassword = (password) => {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*#?&^_-])[A-Za-z\d@$!%*#?&^_-]{8,}$/;
    if (!password) return "Password is required.";
    if (!passwordRegex.test(password)) {
      return "Min 8 characters, incl. uppercase, lowercase, number, and special character.";
    }
    return "";
  };

  const handlePictureUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploadingPicture(true);
    const reader = new FileReader();

    reader.onloadend = async () => {
      const imageBase64 = reader.result;

      try {
        const res = await axios.put(
          `https://paranaque-web-system.onrender.com/api/auth/profile/upload-image/${email}`,
          { profilePicture: imageBase64 }
        );

        await Swal.fire({
          title: "Parañaledge",
          text: "Profile picture updated successfully!",
          icon: "success",
          confirmButtonText: "OK"
        });

        setUser(res.data.user);
        setForm(res.data.user);
        updateProfilePicture(res.data.user.profilePicture || imageBase64);
      } catch (error) {
        await Swal.fire({
          title: "Parañaledge",
          text: "Failed to upload profile picture.",
          icon: "error",
          confirmButtonText: "OK"
        });
      } finally {
        setUploadingPicture(false);
      }
    };

    reader.readAsDataURL(file);
  };

  if (!user) {
    return (
      <div className="profile-loading" role="status">
        <span className="profile-loading-spinner" />
        <span>Loading your profile...</span>
      </div>
    );
  }

  const fullName = [user.firstName, user.lastName, user.suffix]
    .filter(Boolean)
    .join(" ");
  const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U";

  return (
    <div className="profile-page">
      <div className="profile-page-heading">
        <div>
          <p className="profile-eyebrow">ACCOUNT</p>
          <h1>Profile &amp; settings</h1>
          <p className="profile-heading-copy">Manage your personal information and account security.</p>
        </div>
        <span className="profile-privacy-badge">
          <FontAwesomeIcon icon={faShieldHalved} /> Your account
        </span>
      </div>

      <section className="profile-panel" aria-label="Profile and account settings">
        <header className="profile-hero">
          <div className="profile-hero-decoration profile-hero-decoration-one" />
          <div className="profile-hero-decoration profile-hero-decoration-two" />
          <div className="profile-identity">
            <div className="profile-avatar-wrap">
              <div className="profile-avatar-fallback" aria-hidden="true">{initials}</div>
              {user.profilePicture && (
                <img
                  src={user.profilePicture}
                  alt={`${fullName || "User"} profile`}
                  className="profile-avatar"
                  onError={(event) => { event.currentTarget.style.display = "none"; }}
                />
              )}
              <label className="profile-avatar-upload" htmlFor="avatar-upload" title="Update profile photo">
                <FontAwesomeIcon icon={faCamera} />
                <span className="sr-only">Update profile photo</span>
              </label>
              <input
                id="avatar-upload"
                type="file"
                accept="image/*"
                onChange={handlePictureUpload}
                disabled={uploadingPicture}
                className="sr-only"
              />
            </div>
            <div className="profile-identity-copy">
              <span className="profile-member-label">LIBRARY MEMBER</span>
              <h2>{fullName || "Your profile"}</h2>
              <p>Keep your contact details up to date.</p>
            </div>
          </div>
          {uploadingPicture && <span className="profile-upload-status">Uploading photo…</span>}
        </header>

        <div className="profile-content-grid">
          <section className="profile-section-card profile-details-card">
            <div className="profile-card-heading">
              <div>
                <p className="profile-eyebrow">YOUR DETAILS</p>
                <h3>Personal information</h3>
              </div>
              {!editMode && (
                <button className="profile-button profile-button-secondary" onClick={() => setEditMode(true)}>
                  <FontAwesomeIcon icon={faPen} /> Edit profile
                </button>
              )}
            </div>

            {editMode ? (
              <form className="profile-form" onSubmit={(event) => { event.preventDefault(); handleSave(); }}>
                <div className="profile-form-grid">
                  <label className="profile-field">
                    <span>First name</span>
                    <input type="text" name="firstName" value={form.firstName || ""} onChange={handleChange} autoComplete="given-name" />
                  </label>
                  <label className="profile-field">
                    <span>Last name</span>
                    <input type="text" name="lastName" value={form.lastName || ""} onChange={handleChange} autoComplete="family-name" />
                  </label>
                  <label className="profile-field profile-field-wide">
                    <span>Email address</span>
                    <input type="email" name="email" value={form.email || ""} onChange={handleChange} autoComplete="email" />
                  </label>
                  <label className="profile-field">
                    <span>Contact number</span>
                    <input type="tel" name="contactNumber" value={form.contactNumber || ""} onChange={handleChange} autoComplete="tel" />
                  </label>
                  <label className="profile-field profile-field-wide">
                    <span>Address</span>
                    <input type="text" name="address" value={form.address || ""} onChange={handleChange} autoComplete="street-address" />
                  </label>
                </div>
                <div className="profile-form-actions">
                  <button className="profile-button profile-button-primary" type="submit">Save changes</button>
                  <button className="profile-button profile-button-quiet" type="button" onClick={() => { setForm(user); setEditMode(false); }}>Cancel</button>
                </div>
              </form>
            ) : (
              <div className="profile-detail-list">
                <div className="profile-detail-row">
                  <span className="profile-detail-icon"><FontAwesomeIcon icon={faEnvelope} /></span>
                  <div><span className="profile-detail-label">Email address</span><span className="profile-detail-value">{user.email || "Not provided"}</span></div>
                </div>
                <div className="profile-detail-row">
                  <span className="profile-detail-icon"><FontAwesomeIcon icon={faPhone} /></span>
                  <div><span className="profile-detail-label">Contact number</span><span className="profile-detail-value">{user.contactNumber || "Not provided"}</span></div>
                </div>
                <div className="profile-detail-row">
                  <span className="profile-detail-icon"><FontAwesomeIcon icon={faLocationDot} /></span>
                  <div><span className="profile-detail-label">Home address</span><span className="profile-detail-value">{user.address || "Not provided"}</span></div>
                </div>
              </div>
            )}
          </section>

          <section className="profile-section-card profile-security-card">
            <div className="profile-security-icon"><FontAwesomeIcon icon={faShieldHalved} /></div>
            <p className="profile-eyebrow">ACCOUNT SECURITY</p>
            <h3>Password</h3>
            <p className="profile-security-copy">Choose a strong password to help keep your library account secure.</p>

            {!showPasswordForm ? (
              <button className="profile-button profile-button-primary profile-password-toggle" onClick={() => setShowPasswordForm(true)}>
                <FontAwesomeIcon icon={faKey} /> Change password
              </button>
            ) : (
              <form className="profile-form profile-password-form" onSubmit={(event) => { event.preventDefault(); handlePasswordChange(); }}>
                <label className="profile-field">
                  <span>Current password</span>
                  <input
                    type="password"
                    value={passwordData.currentPassword}
                    onChange={(event) => setPasswordData({ ...passwordData, currentPassword: event.target.value })}
                    autoComplete="current-password"
                  />
                </label>
                <label className="profile-field">
                  <span>New password</span>
                  <input
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(event) => {
                      setPasswordData({ ...passwordData, newPassword: event.target.value });
                      setPasswordError(validatePassword(event.target.value));
                    }}
                    autoComplete="new-password"
                    aria-invalid={Boolean(passwordError)}
                  />
                </label>
                {passwordError && <p className="profile-password-error" role="alert">{passwordError}</p>}
                <label className="profile-field">
                  <span>Confirm new password</span>
                  <input
                    type="password"
                    value={passwordData.confirmNewPassword}
                    onChange={(event) => setPasswordData({ ...passwordData, confirmNewPassword: event.target.value })}
                    autoComplete="new-password"
                  />
                </label>
                <div className="profile-form-actions profile-form-actions-stacked">
                  <button className="profile-button profile-button-primary" type="submit">Update password</button>
                  <button className="profile-button profile-button-quiet" type="button" onClick={() => {
                    setShowPasswordForm(false);
                    setPasswordError("");
                    setPasswordData({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
                  }}>Cancel</button>
                </div>
              </form>
            )}
          </section>
        </div>
      </section>
    </div>
  );
};

export default Profile;
