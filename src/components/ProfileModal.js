import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCamera, faPen, faShieldHalved, faXmark } from "@fortawesome/free-solid-svg-icons";
import ChangePasswordButton from "./ChangePasswordButton";
import "../styles/profile-modal.css";

const createProfileForm = (profile) => ({
  firstName: profile.firstName || "",
  lastName: profile.lastName || "",
  suffix: profile.suffix || "",
  email: profile.email || "",
  contactNumber: profile.contactNumber || "",
  address: profile.address || ""
});

const ProfileModal = ({ initialUser, onClose, onUserUpdated }) => {
  const [profile, setProfile] = useState(initialUser);
  const [form, setForm] = useState(createProfileForm(initialUser));
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    let isCurrent = true;

    const fetchProfile = async () => {
      try {
        const response = await axios.get(
          `https://paranaque-web-system.onrender.com/api/auth/profile/${encodeURIComponent(initialUser.email)}`
        );
        if (!isCurrent) return;

        setProfile(response.data);
        setForm(createProfileForm(response.data));
        setError("");
      } catch (requestError) {
        if (!isCurrent) return;
        setError(requestError.response?.data?.message || "Unable to load your profile.");
      } finally {
        if (isCurrent) setLoading(false);
      }
    };

    if (initialUser.email) {
      fetchProfile();
    } else {
      setError("Unable to identify the current account.");
      setLoading(false);
    }

    return () => { isCurrent = false; };
  }, [initialUser.email]);

  const syncUpdatedUser = (updatedUser) => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      localStorage.setItem("user", JSON.stringify({
        ...(storedUser && typeof storedUser === "object" ? storedUser : {}),
        ...updatedUser
      }));
      localStorage.setItem("userEmail", updatedUser.email);
    } catch (storageError) {
      console.error("Could not update saved profile details:", storageError);
    }

    onUserUpdated(updatedUser);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    const updates = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      suffix: form.suffix,
      email: form.email.trim(),
      contactNumber: form.contactNumber.trim(),
      address: form.address.trim()
    };

    try {
      const response = await axios.put(
        `https://paranaque-web-system.onrender.com/api/auth/profile/${encodeURIComponent(profile.email)}`,
        updates
      );
      const updatedUser = response.data.user;

      setProfile(updatedUser);
      setForm(createProfileForm(updatedUser));
      setEditing(false);
      syncUpdatedUser(updatedUser);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to save profile changes.");
    } finally {
      setSaving(false);
    }
  };

  const handlePictureChange = async (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file to update your profile photo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Profile photos must be 5 MB or smaller.");
      return;
    }

    setUploadingPicture(true);
    setError("");

    try {
      const imageData = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error || new Error("Could not read the selected image."));
        reader.readAsDataURL(file);
      });
      const response = await axios.put(
        `https://paranaque-web-system.onrender.com/api/auth/profile/upload-image/${encodeURIComponent(profile.email)}`,
        { profilePicture: imageData }
      );
      const updatedUser = response.data.user;

      setProfile(updatedUser);
      setForm(createProfileForm(updatedUser));
      syncUpdatedUser(updatedUser);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Failed to upload profile photo.");
    } finally {
      setUploadingPicture(false);
    }
  };

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !saving && !uploadingPicture) onClose();
  };

  const fullName = [profile.firstName, profile.lastName, profile.suffix].filter(Boolean).join(" ");
  const initials = `${profile.firstName?.[0] || ""}${profile.lastName?.[0] || ""}`.toUpperCase() || "U";

  return (
    <div className="profile-modal-backdrop" onClick={handleBackdropClick}>
      <section
        className="profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="profile-modal-close"
          type="button"
          onClick={onClose}
          disabled={saving || uploadingPicture}
          aria-label="Close profile"
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>

        <header className="profile-modal-hero">
          <div className="profile-modal-avatar">
            {profile.profilePicture ? (
              <img src={profile.profilePicture} alt={`${fullName || "User"} profile`} />
            ) : (
              <span>{initials}</span>
            )}
            <button
              type="button"
              className="profile-modal-photo-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPicture || loading}
              aria-label="Change profile photo"
              title="Change profile photo"
            >
              <FontAwesomeIcon icon={faCamera} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePictureChange}
              hidden
            />
          </div>
          <div className="profile-modal-heading">
            <span className="profile-modal-eyebrow">ACCOUNT PROFILE</span>
            <h2 id="profile-modal-title">{fullName || "Your profile"}</h2>
            <p>{profile.email || initialUser.email}</p>
            <span className="profile-modal-role">
              <FontAwesomeIcon icon={faShieldHalved} />
              {profile.role || initialUser.role || "Account"}
            </span>
          </div>
        </header>

        <div className="profile-modal-body">
          {uploadingPicture && <p className="profile-modal-status" role="status">Uploading photo…</p>}
          {error && <p className="profile-modal-error" role="alert">{error}</p>}

          {loading ? (
            <div className="profile-modal-loading" role="status">Loading profile…</div>
          ) : (
            <>
              <div className="profile-modal-section-heading">
                <div>
                  <span className="profile-modal-eyebrow">PERSONAL INFORMATION</span>
                  <h3>Your details</h3>
                </div>
                {!editing && (
                  <button
                    type="button"
                    className="profile-modal-edit-button"
                    onClick={() => { setError(""); setEditing(true); }}
                  >
                    <FontAwesomeIcon icon={faPen} /> Edit details
                  </button>
                )}
              </div>

              {editing ? (
                <form className="profile-modal-form" onSubmit={handleSave}>
                  <label>
                    <span>First name</span>
                    <input
                      name="firstName"
                      autoComplete="given-name"
                      required
                      value={form.firstName}
                      onChange={(event) => setForm({ ...form, firstName: event.target.value })}
                    />
                  </label>
                  <label>
                    <span>Last name</span>
                    <input
                      name="lastName"
                      autoComplete="family-name"
                      required
                      value={form.lastName}
                      onChange={(event) => setForm({ ...form, lastName: event.target.value })}
                    />
                  </label>
                  <label>
                    <span>Suffix</span>
                    <select
                      name="suffix"
                      value={form.suffix}
                      onChange={(event) => setForm({ ...form, suffix: event.target.value })}
                    >
                      <option value="">None</option>
                      {["Sr.", "Jr.", "II", "III", "IV", "V"].map((suffix) => (
                        <option key={suffix} value={suffix}>{suffix}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Email address</span>
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={form.email}
                      onChange={(event) => setForm({ ...form, email: event.target.value })}
                    />
                  </label>
                  <label>
                    <span>Contact number</span>
                    <input
                      name="contactNumber"
                      type="tel"
                      autoComplete="tel"
                      inputMode="numeric"
                      maxLength={11}
                      required
                      value={form.contactNumber}
                      onChange={(event) => setForm({ ...form, contactNumber: event.target.value })}
                    />
                  </label>
                  <label className="profile-modal-field-wide">
                    <span>Home address</span>
                    <input
                      name="address"
                      autoComplete="street-address"
                      required
                      value={form.address}
                      onChange={(event) => setForm({ ...form, address: event.target.value })}
                    />
                  </label>
                  <div className="profile-modal-readonly profile-modal-field-wide">
                    <span>Account role</span>
                    <strong>{profile.role || initialUser.role || "Account"}</strong>
                    <small>Roles and permissions are managed by an administrator.</small>
                  </div>
                  <div className="profile-modal-form-actions profile-modal-field-wide">
                    <button className="profile-modal-primary" type="submit" disabled={saving}>
                      {saving ? "Saving…" : "Save changes"}
                    </button>
                    <button
                      className="profile-modal-secondary"
                      type="button"
                      disabled={saving}
                      onClick={() => { setForm(createProfileForm(profile)); setError(""); setEditing(false); }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="profile-modal-details">
                  <div><span>First name</span><strong>{profile.firstName || "—"}</strong></div>
                  <div><span>Last name</span><strong>{profile.lastName || "—"}</strong></div>
                  <div><span>Suffix</span><strong>{profile.suffix || "—"}</strong></div>
                  <div><span>Email address</span><strong>{profile.email || "—"}</strong></div>
                  <div><span>Contact number</span><strong>{profile.contactNumber || "—"}</strong></div>
                  <div className="profile-modal-field-wide"><span>Home address</span><strong>{profile.address || "—"}</strong></div>
                  <div className="profile-modal-field-wide">
                    <span>Account role</span>
                    <strong>{profile.role || initialUser.role || "Account"}</strong>
                  </div>
                </div>
              )}

              <div className="profile-modal-security">
                <div>
                  <strong>Password &amp; security</strong>
                  <span>Keep your account protected with a strong password.</span>
                </div>
                <ChangePasswordButton email={profile.email || initialUser.email} />
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default ProfileModal;
