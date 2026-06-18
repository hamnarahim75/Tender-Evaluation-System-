import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setAuthTokenGetter } from "@workspace/api-client-react";

// Configure API client to get token from localStorage
setAuthTokenGetter(() => {
  // Check for both user_token and admin_token, prioritize whichever is present
  const userToken = localStorage.getItem("user_token");
  const adminToken = localStorage.getItem("admin_token");
  return userToken || adminToken || null;
});

createRoot(document.getElementById("root")!).render(<App />);
