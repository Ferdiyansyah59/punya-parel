// PERBAIKAN: 'https-story-api...' diubah menjadi 'https://story-api...'
const API_ENDPOINT = "https://story-api.dicoding.dev/v1";

async function postData(url, data, auth = false) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (auth) {
    const token = localStorage.getItem("token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: headers,
      body: JSON.stringify(data),
    });
    return res.json();
  } catch (err) {
    console.error("API PostData error:", err);
    return { error: true, message: err.message };
  }
}

async function postFormData(url, data, auth = false) {
  const headers = {};
  if (auth) {
    const token = localStorage.getItem("token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: headers,
      body: data, // FormData, jangan di-stringify
    });
    return res.json();
  } catch (err) {
    console.error("API PostFormData error:", err);
    return { error: true, message: err.message };
  }
}

async function getData(url, auth = false) {
  const headers = {};
  if (auth) {
    const token = localStorage.getItem("token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const res = await fetch(url, { method: "GET", headers: headers });
    return res.json();
  } catch (err) {
    console.error("API GetData error:", err);
    return { error: true, message: err.message };
  }
}

// === AUTH ===
export const register = ({ name, email, password }) =>
  postData(`${API_ENDPOINT}/register`, { name, email, password });

export const login = ({ email, password }) =>
  postData(`${API_ENDPOINT}/login`, { email, password });

// === STORIES ===
export const getAllStories = ({ token, page = 1, size = 10, location = 0 }) =>
  getData(
    `${API_ENDPOINT}/stories?page=${page}&size=${size}&location=${location}`,
    !!token
  );

export const getStoryDetail = (id, token) =>
  getData(`${API_ENDPOINT}/stories/${id}`, !!token);

export const addStory = ({ token, description, file, lat, lon }) => {
  const formData = new FormData();
  formData.append("description", description);
  formData.append("photo", file);
  if (lat !== undefined) formData.append("lat", lat);
  if (lon !== undefined) formData.append("lon", lon);

  return postFormData(`${API_ENDPOINT}/stories`, formData, true); // Auth = true
};

export const addGuestStory = ({ description, file, lat, lon }) => {
  const formData = new FormData();
  formData.append("description", description);
  formData.append("photo", file);
  if (lat !== undefined) formData.append("lat", lat);
  if (lon !== undefined) formData.append("lon", lon);

  return postFormData(`${API_ENDPOINT}/stories/guest`, formData, false); // Auth = false
};
