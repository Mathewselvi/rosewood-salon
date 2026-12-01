import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import "bootstrap/dist/css/bootstrap.min.css";
import "./index.css";
import App from "./App";
import store from "./redux/store";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {/* Redux Provider -> Router -> Context Providers -> App */}
    <Provider store={store}>
      {/* useTransitions={false}: React Router 7 normally changes pages as a low-priority update.
          Then on Logout, the user became null before the page moved to "/", so ProtectedRoute
          sent you to /login instead of Home. With false, logout() and navigate("/") happen together. */}
      <BrowserRouter useTransitions={false}>
        <AuthProvider>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </Provider>
  </StrictMode>
);
