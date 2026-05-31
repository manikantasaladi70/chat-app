import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import { useNavigate, Link } from "react-router-dom";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/chat");
    } catch (err) {
      setError("Invalid email or password. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <h2 style={s.title}>Welcome back</h2>
        <p style={s.sub}>Sign in to your account</p>

        {error && <p style={s.error}>{error}</p>}

        <form onSubmit={handleLogin} style={s.form}>
          <label style={s.label}>Email</label>
          <input
            style={s.input}
            type="email"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label style={s.label}>Password</label>
          <input
            style={s.input}
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button style={s.btn} disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p style={s.footer}>
          No account? <Link to="/register" style={s.link}>Create one</Link>
        </p>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f4f8" },
  card: { background: "#fff", borderRadius: 14, padding: "36px 32px", width: "100%", maxWidth: 400, border: "1px solid #e5e5e5" },
  title: { fontSize: 22, fontWeight: 600, marginBottom: 4, color: "#1a1a1a" },
  sub: { fontSize: 14, color: "#888", marginBottom: 24 },
  form: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 13, fontWeight: 500, color: "#444" },
  input: { padding: "9px 12px", borderRadius: 8, border: "1px solid #ddd", fontSize: 14, marginBottom: 8, outline: "none", width: "100%" },
  btn: { marginTop: 8, padding: "11px", borderRadius: 8, background: "#534AB7", color: "#fff", fontSize: 14, fontWeight: 500, border: "none", cursor: "pointer", width: "100%" },
  error: { background: "#fff0f0", color: "#c0392b", fontSize: 13, padding: "8px 12px", borderRadius: 8, marginBottom: 12 },
  footer: { fontSize: 13, color: "#888", textAlign: "center", marginTop: 20 },
  link: { color: "#534AB7", fontWeight: 500 },
};
