export const SERVER_URL = (process.env.EXPO_PUBLIC_SERVER_URL || "http://localhost:8080").replace(/\/$/, "");
export const API_URL = `${SERVER_URL}/api`;

export function resolveImageUrl(path) {
  if (!path) return null;
  return /^https?:\/\//i.test(path) ? path : `${SERVER_URL}${path}`;
}
