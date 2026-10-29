import { File } from "expo-file-system";
import { SERVER_URL } from "@/src/config/api";
// src/services/userService.js
import { getAuthToken } from "./authService";

const BASE_URL = `${SERVER_URL}/api/users`;

export const updateProfile = async (name, phone, imageUri) => {
  try {
    const authToken = await getAuthToken();
    const formData = new FormData();
    formData.append("name", name);
    formData.append("phone", phone);

    // Only attach if there is a new local image selected
    if (imageUri && imageUri.startsWith("file://")) {
      // SDK 58 fetch accepts File/Blob parts; the legacy { uri, name, type }
      // object is not a valid multipart part for Expo's standards-based fetch.
      const file = new File(imageUri);
      formData.append("profile_image", file);

    }

    const response = await fetch(`${BASE_URL}/update-profile`, {
      method: "PUT",
      body: formData,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${authToken}`,
      },
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || data.error || "Profile update failed.");
    return data;
  } catch (error) {
    console.error("User Service Error:", error);
    throw error;
  }
};

// src/services/userService.js

export const getProfile = async () => {
  try {
    const token = await getAuthToken();
    const response = await fetch(`${BASE_URL}/profile`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });
    return await response.json();
  } catch (error) {
    console.error("Fetch Profile Error:", error);
    throw error;
  }
};

/**
 * Change Password Service
 */
export const changePassword = async (oldPassword, newPassword) => {
  try {
    const token = await getAuthToken();
    const response = await fetch(`${BASE_URL}/change-password`, {
      method: "PUT",
      body: JSON.stringify({ oldPassword, newPassword }),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    return await response.json();
  } catch (error) {
    throw error;
  }
};

// Fetch current notification preferences
// export const getNotificationSettings = async () => {
//   try {
//     const token = await getAuthToken();
//     const response = await fetch(`${BASE_URL}/settings/notifications`, {
//       method: "GET",
//       headers: {
//         Authorization: `Bearer ${token}`,
//         Accept: "application/json",
//       },
//     });
//     return await response.json();
//   } catch (error) {
//     throw error;
//   }
// };

export const getNotificationSettings = async () => {
  const token = await getAuthToken();

  const response = await fetch(`${BASE_URL}/settings/notifications`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  const text = await response.text();
  console.log("Raw response:", response.status, text);

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON response");
  }

  if (!response.ok) {
    throw new Error(data?.message || "Request failed");
  }

  return data;
};

// Update a specific setting
export const updateNotificationSetting = async (key, value) => {
  try {
    const token = await getAuthToken();
    const response = await fetch(`${BASE_URL}/settings/notifications`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ key, value: value ? 1 : 0 }),
    });
    return await response.json();
  } catch (error) {
    throw error;
  }
};
