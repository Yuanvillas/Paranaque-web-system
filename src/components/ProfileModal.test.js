import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import axios from "axios";
import ProfileModal from "./ProfileModal";

jest.mock("axios", () => ({
  get: jest.fn(),
  put: jest.fn()
}));
jest.mock("./ChangePasswordButton", () => () => null);

const profile = {
  _id: "user-1",
  firstName: "Joey",
  lastName: "Tolentino",
  suffix: "",
  email: "joey@example.com",
  contactNumber: "09123456789",
  address: "Parañaque City",
  role: "admin",
  profilePicture: ""
};

describe("ProfileModal", () => {
  const onClose = jest.fn();
  const onUserUpdated = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    axios.get.mockResolvedValue({ data: profile });
  });

  test("edits and saves profile fields without sending role changes", async () => {
    const updatedUser = { ...profile, firstName: "Joseph", address: "New address" };
    axios.put.mockResolvedValue({
      data: { message: "Profile updated successfully", user: updatedUser }
    });

    render(
      <ProfileModal
        initialUser={{ email: profile.email, role: profile.role }}
        onClose={onClose}
        onUserUpdated={onUserUpdated}
      />
    );

    fireEvent.click(await screen.findByRole("button", { name: /edit details/i }));
    fireEvent.change(screen.getByLabelText("First name"), {
      target: { value: "Joseph" }
    });
    fireEvent.change(screen.getByLabelText("Home address"), {
      target: { value: "New address" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(axios.put).toHaveBeenCalledWith(
        `https://paranaque-web-system.onrender.com/api/auth/profile/${encodeURIComponent(profile.email)}`,
        {
          firstName: "Joseph",
          lastName: "Tolentino",
          suffix: "",
          email: profile.email,
          contactNumber: profile.contactNumber,
          address: "New address"
        }
      );
    });
    expect(onUserUpdated).toHaveBeenCalledWith(updatedUser);
    expect(JSON.parse(localStorage.getItem("user"))).toMatchObject(updatedUser);
    expect(JSON.parse(localStorage.getItem("user")).role).toBe("admin");
  });

  test("uploads a selected profile photo and updates the dashboard avatar", async () => {
    const updatedUser = { ...profile, profilePicture: "https://example.com/profile.png" };
    axios.put.mockResolvedValue({ data: { user: updatedUser } });

    const { container } = render(
      <ProfileModal
        initialUser={{ email: profile.email, role: profile.role }}
        onClose={onClose}
        onUserUpdated={onUserUpdated}
      />
    );

    await screen.findByRole("button", { name: /edit details/i });
    const photo = new File(["profile image"], "profile.png", { type: "image/png" });
    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [photo] }
    });

    await waitFor(() => {
      expect(axios.put).toHaveBeenCalledWith(
        `https://paranaque-web-system.onrender.com/api/auth/profile/upload-image/${encodeURIComponent(profile.email)}`,
        { profilePicture: expect.stringMatching(/^data:image\/png;base64,/) }
      );
    });
    await waitFor(() => expect(onUserUpdated).toHaveBeenCalledWith(updatedUser));
    expect(screen.getByRole("img", { name: "Joey Tolentino profile" })).toHaveAttribute(
      "src",
      updatedUser.profilePicture
    );
  });
});
