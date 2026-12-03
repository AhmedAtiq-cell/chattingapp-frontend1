// Address of your Talkie server (used for both the API and Socket.io).
// For local testing create a .env file with: VITE_SERVER_URL=http://localhost:5050
export const SERVER_URL = (
  import.meta.env.VITE_SERVER_URL ||
  "https://chattingapp-production-77aae9e7.up.railway.app"
).replace(/\/+$/, "");
