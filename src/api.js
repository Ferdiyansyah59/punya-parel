// src/api.js
const BASE = 'https://story-api.dicoding.dev/v1';

export async function register({name, email, password}) {
  const res = await fetch(`${BASE}/register`, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({name, email, password})
  });
  return res.json();
}

export async function login({email, password}) {
  const res = await fetch(`${BASE}/login`, {
    method:'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({email, password})
  });
  return res.json();
}

export async function getAllStories({token, page=1, size=20, location=0} = {}) {
  const url = new URL(`${BASE}/stories`);
  url.searchParams.set('page', page);
  url.searchParams.set('size', size);
  url.searchParams.set('location', location);
  const res = await fetch(url, {
    headers: {
      Authorization: token ? `Bearer ${token}` : ''
    }
  });
  return res.json();
}

// existing name
export async function getDetail({id, token}) {
  const res = await fetch(`${BASE}/stories/${id}`, {
    headers: {'Authorization': `Bearer ${token}`}
  });
  return res.json();
}

// alias for backward compatibility with views that import getDetailStory
export async function getDetailStory(id, token) {
  // keep same signature as used by detailView (id, token)
  return getDetail({ id, token });
}

export async function addStory({token, description, file, lat, lon}) {
  const form = new FormData();
  form.append('description', description);
  if (file) form.append('photo', file);
  if (lat !== undefined) form.append('lat', String(lat));
  if (lon !== undefined) form.append('lon', String(lon));
  const res = await fetch(`${BASE}/stories`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
      // don't set Content-Type: browser will set multipart boundary
    },
    body: form
  });
  return res.json();
}

export async function addGuestStory({description, file, lat, lon}) {
  const form = new FormData();
  form.append('description', description);
  if (file) form.append('photo', file);
  if (lat !== undefined) form.append('lat', String(lat));
  if (lon !== undefined) form.append('lon', String(lon));
  const res = await fetch(`${BASE}/stories/guest`, {
    method:'POST',
    body: form
  });
  return res.json();
}

export async function subscribePush({token, subscription}) {
  // subscription is PushSubscription object -> convert to body expected
  const keys = subscription.getKey ? {
    p256dh: arrayBufferToBase64(subscription.getKey('p256dh')),
    auth: arrayBufferToBase64(subscription.getKey('auth'))
  } : {};
  const body = {
    endpoint: subscription.endpoint,
    keys
  };
  const res = await fetch(`${BASE}/notifications/subscribe`, {
    method:'POST',
    headers: {
      'Content-Type':'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(body)
  });
  return res.json();
}

export async function unsubscribePush({token, endpoint}) {
  const res = await fetch(`${BASE}/notifications/subscribe`, {
    method:'DELETE',
    headers: {
      'Content-Type':'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({endpoint})
  });
  return res.json();
}

function arrayBufferToBase64(buffer) {
  if (!buffer) return '';
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}
