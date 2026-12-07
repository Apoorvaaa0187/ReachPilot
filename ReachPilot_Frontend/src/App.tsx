
import { useEffect, useState } from "react";
import type { Page } from "./types";

import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import WorkspacePage from "./pages/WorkspacePage";
import { apiRequest } from "./api";

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [checkingAuth, setCheckingAuth] = useState(true);

  const go = (next: Page) => {
    setPage(next);
    localStorage.setItem("rp-page", next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem("rp-token");

      if (!token) {
        setCheckingAuth(false);
        return;
      }

      try {
        const data = await apiRequest("/auth/me");

        localStorage.setItem(
          "rp-user",
          JSON.stringify(data.user)
        );

        const savedPage = localStorage.getItem("rp-page") as Page | null;

        const validPages: Page[] = [
  "profile",
  "discover",
  "startups",
  "studio",
  "tracker"
];

        setPage(
          savedPage && validPages.includes(savedPage)
            ? savedPage
            : "profile"
        );
      } catch (error) {
        localStorage.removeItem("rp-token");
        localStorage.removeItem("rp-user");
        localStorage.removeItem("rp-page");

        setPage("home");
      } finally {
        setCheckingAuth(false);
      }
    };

    restoreSession();
  }, []);

  if (checkingAuth) {
    return (
      <div className="loading-screen">
        <h2>ReachPilot</h2>
        <p>Restoring your workspace...</p>
      </div>
    );
  }

  if (page === "home") {
    return <LandingPage go={go} />;
  }

  if (page === "signup" || page === "login") {
    return <AuthPage go={go} mode={page} />;
  }

    return <WorkspacePage page={page} go={go} onLogout={() => {
      localStorage.removeItem("rp-token");
      localStorage.removeItem("rp-user");
      localStorage.removeItem("rp-page");
      setPage("home");
    }} />;
}
