// Backend address. Set REACT_APP_API_URL in Vercel (or frontend/.env) to the deployed
// backend, e.g. https://flexitout-api.vercel.app. Falls back to the local dev server.
export const API_BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5001').replace(/\/+$/, '');
