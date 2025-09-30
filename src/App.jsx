import React from "react";
import { Routes, Route, Link } from "react-router-dom";
import Landing from "./components/Landing";
import SignUp from "./components/SignUp";
import ProfileForm from "./components/ProfileForm";
import Matches from "./components/Matches";

export default function App(){
  return (
    <div>
      <header className="header">
        <div className="container header-inner">
          <h1 className="brand">Study Group Matchmaker</h1>
          <nav className="nav">
            <Link to="/">Home</Link>
            <Link to="/signup">Sign Up</Link>
            <Link to="/profile">Profile</Link>
            <Link to="/matches">Matches</Link>
          </nav>
        </div>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/profile" element={<ProfileForm />} />
          <Route path="/matches" element={<Matches />} />
        </Routes>
      </main>

      <footer className="footer">
        <div className="container">© {new Date().getFullYear()} Study Group Matchmaker</div>
      </footer>
    </div>
  );
}

