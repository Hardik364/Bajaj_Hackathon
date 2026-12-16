import axios from 'axios';
import { API_BASE_URL } from '../api/config';

// Authenticated call to the FlexItOut API. Throws an Error whose message is
// safe to show to the user.
export async function api(user, method, path, data) {
  if (!user) throw new Error('Please sign in again.');
  const token = await user.getIdToken();
  try {
    const res = await axios({
      method,
      url: `${API_BASE_URL}${path}`,
      data,
      timeout: 20000,
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  } catch (err) {
    const status = err.response?.status;
    const message = err.response?.data?.message;
    if (!err.response) throw new Error("Can't reach the server. Check your connection and try again.");
    if (status === 401) throw new Error('Your session expired. Please sign in again.');
    if (status === 503) throw new Error('The server is waking up. Try again in a few seconds.');
    throw new Error(message || 'Something went wrong. Please try again.');
  }
}
