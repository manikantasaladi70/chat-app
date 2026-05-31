import { useState } from "react";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { useNavigate, Link } from "react-router-dom";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleRegister(e) {
    e.preventDefault();
    setError("");
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(user, { displayName: name });
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        name,
        email,
        phone: phone || "",
        createdAt: new Date(),
      });
      navigate("/chat");
    } catch (err) {
      if (err.code === "auth/email-already-in-use") setError("An account with this email already exists.");
      else setError("Something went wrong. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>💬</div>
        <h2 style={s.title}>Create account</h2>
        <p style={s.sub}>Start chatting in seconds</p>
        {error && <p style={s.error}>{error}</p>}
        <form onSubmit={handleRegister} style={s.form}>
          <label style={s.label}>Full name</label>
          <input style={s.input} type="text" placeholder="Your name" value={name} onChange={e => setName(e.target.value)} required />
          <label style={s.label}>Email</label>
          <input style={s.input} type="email" placeholder="you@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
          <label style={s.label}>Phone number <span style={{color:"#bbb",fontWeight:400}}>(optional)</span></label>
          <input style={s.input} type="tel" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} />
          <label style={s.label}>Password</label>
          <input style={s.input} type="password" placeholder="Min. 6 characters" value={password} onChange={e => setPassword(e.target.value)} required />
          <button style={s.btn} disabled={loading}>{loading ? "Creating account…" : "Create account"}</button>
        </form>
        <p style={s.footer}>Already have an account? <Link to="/login" style={s.link}>Sign in</Link></p>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"#f4f4f8" },
  card: { background:"#fff", borderRadius:16, padding:"36px 32px", width:"100%", maxWidth:420, border:"1px solid #e5e5e5" },
  logo: { fontSize:36, textAlign:"center", marginBottom:12 },
  title: { fontSize:22, fontWeight:600, marginBottom:4, color:"#1a1a1a", textAlign:"center" },
  sub: { fontSize:14, color:"#888", marginBottom:24, textAlign:"center" },
  form: { display:"flex", flexDirection:"column", gap:6 },
  label: { fontSize:13, fontWeight:500, color:"#444" },
  input: { padding:"9px 12px", borderRadius:8, border:"1px solid #ddd", fontSize:14, marginBottom:8, outline:"none", width:"100%" },
  btn: { marginTop:8, padding:"11px", borderRadius:8, background:"#534AB7", color:"#fff", fontSize:14, fontWeight:500, border:"none", cursor:"pointer", width:"100%" },
  error: { background:"#fff0f0", color:"#c0392b", fontSize:13, padding:"8px 12px", borderRadius:8, marginBottom:12 },
  footer: { fontSize:13, color:"#888", textAlign:"center", marginTop:20 },
  link: { color:"#534AB7", fontWeight:500 },
};
