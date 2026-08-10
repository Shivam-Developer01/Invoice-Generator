import { getToken } from "./token";

/**
 * Formats company logo URL for rendering.
 * Supports Base64 Data URIs (data:image/...), external HTTP/HTTPS URLs,
 * and backend GridFS endpoint paths (/api/v1/companies/:id/logo).
 *
 * @param {string} logoUrl
 * @returns {string}
 */
export const getLogoUrl = (logoUrl) => {
  if (!logoUrl) return "";

  if (
    logoUrl.startsWith("data:") ||
    logoUrl.startsWith("http://") ||
    logoUrl.startsWith("https://")
  ) {
    return logoUrl;
  }

  const serverUrl = import.meta.env.VITE_SERVER_URL || "";
  const baseUrl = serverUrl ? serverUrl.replace(/\/+$/, "") : "";
  const path = logoUrl.startsWith("/") ? logoUrl : `/${logoUrl}`;
  const fullUrl = `${baseUrl}${path}`;

  const token = getToken();
  if (token && fullUrl.includes("/api/") && !fullUrl.includes("token=")) {
    const separator = fullUrl.includes("?") ? "&" : "?";
    return `${fullUrl}${separator}token=${encodeURIComponent(token)}`;
  }

  return fullUrl;
};

export default getLogoUrl;
