// src/components/SignUp.jsx
import React, { useState } from "react";
// single import of auth and db from the wrapper — do NOT duplicate
import { auth, db } from "../firebase";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { playClick, playHover, playSuccess } from "../utils/sounds"; // optional, keep if present

export default function SignUp() {
  const [name, setName] = useState("");
  const [university, setUniversity] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  async function handleSignUp(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      // create user with email/password
      const userCred = await createUserWithEmailAndPassword(auth, email, password);

      // set displayName on the Firebase auth profile
      try {
        await updateProfile(userCred.user, { displayName: name });
      } catch (updErr) {
        console.warn("updateProfile error", updErr);
      }

      // write a minimal profile document to Firestore
      try {
        const profileRef = doc(db, "profiles", userCred.user.uid);
        await setDoc(profileRef, {
          uid: userCred.user.uid,
          name: name || "",
          email: userCred.user.email,
          university: university || "",
          skills: [],
          anonymous: false,
          createdAt: new Date().toISOString()
        }, { merge: true });
      } catch (dbErr) {
        console.warn("Failed to write profile to Firestore", dbErr);
      }

      setSuccess("Account created — you can now sign in.");
      playSuccess && playSuccess();
      setName(""); setUniversity(""); setEmail(""); setPassword("");
    } catch (err) {
      console.error("signup error", err);
      setError(err.message || "Sign up failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ position: "relative", padding: 24 }}>
      <div className="panel-playful page-content card playful" style={{ maxWidth: 840, margin: "28px auto", position: "relative" }}>
        <h2 style={{ marginTop: 0 }}>Create an account</h2>
        <p style={{ color: "var(--muted)" }}>Sign up with your email so you can save your profile and matches.</p>

        {error && <div style={{ color: "#E84A4A", marginBottom: 10 }}>{error}</div>}
        {success && <div style={{ color: "#2F9E44", marginBottom: 10 }}>{success}</div>}

        <form onSubmit={handleSignUp} style={{ display: "grid", gap: 10 }}>
          <label style={{ fontWeight: 700 }}>Full name</label>
          <input className="input" value={name} onChange={e => setName(e.target.value)} required onFocus={playHover} />

          <label style={{ fontWeight: 700 }}>University</label>
          <input className="input" value={university} onChange={e => setUniversity(e.target.value)} placeholder="e.g., UG, KNUST" />

          <label style={{ fontWeight: 700 }}>Email</label>
          <input className="input" value={email} onChange={e => setEmail(e.target.value)} type="email" required />

          <label style={{ fontWeight: 700 }}>Password</label>
          <input className="input" value={password} onChange={e => setPassword(e.target.value)} type="password" required />

          <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 8 }}>
            <button
              type="submit"
              className="super-btn mint"
              style={{ padding: "10px 16px" }}
              onMouseDown={playClick}
            >
              {saving ? "Creating..." : "Create account"}
            </button>

            <button
              type="button"
              className="super-btn peach"
              onClick={() => { setName(""); setUniversity(""); setEmail(""); setPassword(""); playClick(); }}
            >
              Clear
            </button>

            <div style={{ marginLeft: "auto", color: "var(--muted)" }}>
              <small>Already have an account? <a href="/signin">Sign in</a></small>
            </div>
          </div>
        </form>

        {/* small floating icons to keep look consistent */}
        <div className="float-icon float-2" style={{ position: "absolute", right: 8, top: -12 }}>📚</div>
        <div className="float-icon float-1" style={{ position: "absolute", left: 12, bottom: -10 }}>✨</div>
      </div>
    </div>
  );
}





