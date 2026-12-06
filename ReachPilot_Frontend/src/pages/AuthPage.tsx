
import { useState, type FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { Page } from "../types";
import TopNav from "../components/layout/TopNav";
import Footer from "../components/layout/Footer";
import Button from "../components/ui/Button";
import { apiRequest } from "../api";

export default function AuthPage({
  go,
  mode
}: {
  go: (p: Page) => void;
  mode: "signup" | "login";
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const signup = mode === "signup";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setNotice("");

    try {
      const data = await apiRequest(
        `/auth/${signup ? "register" : "login"}`,
        {
          method: "POST",
          body: JSON.stringify({ name, email, password })
        }
      );

      sessionStorage.setItem("rp-token", data.token);
      localStorage.setItem(
        "rp-user",
        JSON.stringify(data.user)
      );

      setNotice(signup ? "Account created!" : "Welcome back!");

      setTimeout(() => go("profile"), 400);
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Authentication failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <TopNav go={go} />

      <div className="auth-card">
        <small>YOUR NEXT CHAPTER STARTS HERE</small>
        <h2>{signup ? "Find your people." : "Welcome back."}</h2>
        <p>
          {signup
            ? "Create your ReachPilot account."
            : "Pick up where your next connection begins."}
        </p>

        <form onSubmit={handleSubmit}>
          {signup && (
            <label>
              Your name
              <input
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your name"
              />
            </label>
          )}

          <label>
            Email address
            <input
              required
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>

          <label>
            Password
            <input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
          </label>

          <Button type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : signup
                ? "Create account"
                : "Log in"}
            <ArrowRight size={17} />
          </Button>
        </form>

        {notice && (
          <p className="success-note">
            <Check size={15} /> {notice}
          </p>
        )}

        <p className="auth-switch">
          {signup ? "Already have an account?" : "New to ReachPilot?"}
          <button onClick={() => go(signup ? "login" : "signup")}>
            {signup ? "Log in" : "Create an account"}
          </button>
        </p>
      </div>

      <Footer />
    </div>
  );
}
