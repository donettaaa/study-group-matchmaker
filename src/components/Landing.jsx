// src/components/Landing.jsx
import React from "react";
import { Link } from "react-router-dom";
import { FaCalendarAlt, FaUsers, FaMagic } from "react-icons/fa";

export default function Landing(){
  return (
    <div>
      <section className="hero container" style={{position:"relative", zIndex:2}}>
        {/* Floating decorative icons (homepage-only) */}
        <div className="float-icon float-1" aria-hidden>✨</div>
        <div className="float-icon float-2" aria-hidden>📚</div>
        <div className="float-icon float-3" aria-hidden>🎯</div>

        <div className="hero-left">
          <h2 className="hero-title">Find the perfect study group — fast & fun</h2>
          <p className="hero-sub">
            Match with students who share your course, skill set, and free times.
            Create balanced groups, schedule sessions, and study together with people who help you actually learn.
          </p>

          <div style={{display:"flex",gap:12, marginTop:10}}>
            <Link to="/signup">
              <button className="play-btn blue bubble-btn">
                <span className="icon-bounce">👥</span>
                Get Started
                <span className="ripple" aria-hidden></span>
              </button>
            </Link>

            <Link to="/profile">
              <button className="play-btn peach bubble-btn">
                <span className="icon-bounce">📅</span>
                My Profile
                <span className="ripple" aria-hidden></span>
              </button>
            </Link>
          </div>

          <div className="badges" style={{marginTop:20}}>
            <div className="badge blue"><FaUsers /> Skill-based Match</div>
            <div className="badge peach"><FaCalendarAlt /> Calendar Sync</div>
            <div className="badge mint"><FaMagic /> AI Suggestions</div>
            <div className="badge lav">Anonymous Mode</div>
          </div>

          <div style={{marginTop:18, color:"var(--muted)"}}>
            <strong>Why it works:</strong>
            <ul>
              <li>Groups formed by complementary skills so everyone contributes</li>
              <li>Built-in scheduling to avoid time clashes</li>
              <li>Anonymous option helps shy students join comfortably</li>
            </ul>
          </div>
        </div>

        <div className="hero-right" aria-hidden>
          <div className="hero-visual" style={{position:"relative"}}>
            <div className="panel">
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                <div style={{display:"flex", gap:12, alignItems:"center"}}>
                  <div className="avatar" />
                  <div>
                    <div style={{fontWeight:800}}>CS101 - Monday Group</div>
                    <div style={{fontSize:12, color:"var(--muted)"}}>Mon 6pm • 3 members</div>
                  </div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div className="tag-blue">High match</div>
                </div>
              </div>

              <div style={{display:"flex", gap:8, marginTop:12}}>
                <div className="mini">Alice • Coding</div>
                <div className="mini">John • Writing</div>
                <div className="mini">Sethu • Maths</div>
              </div>

              <div style={{marginTop:"auto", display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                <div style={{fontSize:12, color:"var(--muted)"}}>Starts in 4 days</div>
                <button className="play-btn mint bubble-btn">Join</button>
              </div>
            </div>

            {/* keep a couple of tiny floating shapes inside visual so hero looks alive */}
            <div className="float-icon float-4" style={{right:6, bottom:12}} aria-hidden>🔵</div>
            <div className="float-icon float-5" style={{left:8, top:12}} aria-hidden>🟣</div>
          </div>
        </div>
      </section>
    </div>
  );
}





