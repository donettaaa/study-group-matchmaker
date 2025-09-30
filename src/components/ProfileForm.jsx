// src/components/ProfileForm.jsx
// Profile page: retains playful design, adds anonymous toggle, nextSession (datetime),
// export .ics and open Google Calendar, saves anonymous to Firestore, keeps particles & sounds.

import React, { useEffect, useState, useRef } from "react";
import ParticleCanvas from "./ParticleCanvas";
import { auth, db } from "../firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { FaGlobe } from "react-icons/fa";
import { playClick, playHover, playSuccess } from "../utils/sounds";

// --- small helpers ---
function confettiBurst() {
  const wrap = document.createElement("div");
  wrap.className = "confetti-wrap";
  const colors = ["#FFB997","#276EF1","#4DB6A3","#A79DF7","#F48C3B","#F8D049"];
  for (let i=0;i<28;i++){
    const p = document.createElement("div");
    p.className = "confetti-piece";
    p.style.background = colors[Math.floor(Math.random()*colors.length)];
    p.style.left = (8 + Math.random()*84) + "%";
    p.style.top = (-8 - Math.random()*22) + "vh";
    p.style.width = (8 + Math.random()*20) + "px";
    p.style.height = (10 + Math.random()*24) + "px";
    p.style.animationDelay = (Math.random()*300) + "ms";
    wrap.appendChild(p);
  }
  document.body.appendChild(wrap);
  setTimeout(()=> wrap.remove(), 1600);
}

function downloadICS({ title="Study session", description="", startISO, durationMinutes=60 }) {
  if (!startISO) { alert("Pick a date/time first."); return; }
  // convert to UTC-ish format (basic)
  const start = new Date(startISO);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

  const pad = (n) => String(n).padStart(2,"0");
  const fmt = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;

  const dtStart = fmt(start);
  const dtEnd = fmt(end);
  const uid = Math.random().toString(36).slice(2,10);

  const ics =
`BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//StudyMatch//EN
BEGIN:VEVENT
UID:${uid}
DTSTAMP:${dtStart}
DTSTART:${dtStart}
DTEND:${dtEnd}
SUMMARY:${title}
DESCRIPTION:${description}
END:VEVENT
END:VCALENDAR`;

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "study-session.ics";
  a.click();
  URL.revokeObjectURL(url);
}

function openGoogleCalendar({ title="Study session", details="", startISO, durationMinutes=60 }) {
  if (!startISO) { alert("Pick a date/time first."); return; }
  const start = new Date(startISO);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

  const toGoogle = (d) => {
    // Google wants YYYYMMDDTHHMMSSZ-style but URL encode will handle
    const pad = (n) => String(n).padStart(2,"0");
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
  };

  const url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent(details)}&dates=${toGoogle(start)}/${toGoogle(end)}`;
  window.open(url, "_blank");
}

// --- component ---
export default function ProfileForm(){
  const [profile, setProfile] = useState({
    name: "",
    university: "",
    skills: "",
    availability: "",
    nextSession: "",
    anonymous: false
  });
  const [saving, setSaving] = useState(false);
  const bgRef = useRef(null);

  useEffect(()=>{
    // load profile from Firestore if logged in
    const user = auth.currentUser;
    async function load() {
      if(!user) return;
      const ref = doc(db,"profiles", user.uid);
      const snap = await getDoc(ref);
      if(snap.exists()){
        const data = snap.data();
        setProfile({
          name: data.name || "",
          university: data.university || "",
          skills: (data.skills || []).join(", "),
          availability: data.availability || "",
          nextSession: data.nextSession || "",
          anonymous: !!data.anonymous
        });
      } else {
        // if no doc exists, create a lightweight doc so other systems have a profile record
        await setDoc(ref, { uid: user.uid, email: user.email, name: "", skills: [], anonymous: false });
      }
    }
    load();
  }, []);

  async function save(){
    const user = auth.currentUser;
    if(!user){ alert("Please sign in to save profile."); return; }
    setSaving(true);
    const skillsArr = profile.skills.split(",").map(s => s.trim()).filter(Boolean);
    try {
      await updateDoc(doc(db,"profiles", user.uid), {
        name: profile.name,
        university: profile.university,
        skills: skillsArr,
        availability: profile.availability,
        nextSession: profile.nextSession || null,
        anonymous: !!profile.anonymous
      });
      setSaving(false);
      playSuccess();
      confettiBurst();
      const t = document.createElement("div"); t.className="toast"; t.innerText="Profile saved! 🎉";
      document.body.appendChild(t); setTimeout(()=> t.remove(), 1600);
    } catch(err){
      setSaving(false);
      alert("Save error: " + (err.message || err));
      console.error(err);
    }
  }

  // background icons (click plays sound)
  const icons = [
    { id:"p1", cls:"bubble-icon c1 in-left slow", style:{ left:"6%", top:"6%" }, label:"📘" },
    { id:"p2", cls:"bubble-icon c2 in-right fast", style:{ right:"6%", top:"18%" }, label:"📚" },
    { id:"p3", cls:"bubble-icon c3 in-left slow", style:{ left:"14%", bottom:"10%" }, label:"✏️" },
  ];

  function iconClicked(){
    playClick();
    const t = document.createElement("div"); t.className="toast"; t.innerText="Nice!";
    document.body.appendChild(t); setTimeout(()=> t.remove(), 800);
  }

  return (
    <div style={{position:"relative", overflow:"visible"}}>
      {/* Particle canvas behind */}
      <div style={{position:"absolute", inset:0, zIndex:0}} aria-hidden>
        <ParticleCanvas intensity={1.1} keyPrefix="profile" />
      </div>

      {/* floating icons */}
      <div className="icon-cloud" ref={bgRef} aria-hidden>
        {icons.map(ic => (
          <div key={ic.id}
               className={ic.cls}
               style={{ position:"absolute", ...ic.style, zIndex:1 }}
               onMouseEnter={playHover}
               onMouseDown={iconClicked}
          >
            <div style={{fontSize:28}}>{ic.label}</div>
          </div>
        ))}
      </div>

      {/* content */}
      <div className="panel-playful page-content card playful" style={{maxWidth:920, margin:"28px auto", position:"relative", zIndex:2}}>
        <h2 style={{marginTop:0}}>Your profile — make it sparkle ✨</h2>
        <p style={{color:"var(--muted)"}}>Tell us about yourself so we can match you better.</p>

        <label>Name</label>
        <input className="input" value={profile.name} onChange={e=>setProfile({...profile, name:e.target.value})} onFocus={playHover} />

        <label>University</label>
        <div style={{display:"flex", gap:8}}>
          <input className="input" value={profile.university} onChange={e=>setProfile({...profile, university:e.target.value})} placeholder="e.g., KNUST, UG" onFocus={playHover} />
          <div style={{display:"flex", alignItems:"center", paddingLeft:8}}><FaGlobe style={{color:"var(--muted)"}}/></div>
        </div>

        <label>Skills (comma separated)</label>
        <input className="input" value={profile.skills} onChange={e=>setProfile({...profile, skills:e.target.value})} placeholder="python, calculus, essay-writing" />

        <label>Availability / short note</label>
        <input className="input" value={profile.availability} onChange={e=>setProfile({...profile, availability:e.target.value})} placeholder="Mon evenings, weekends etc." />

        <label>Next session (optional)</label>
        <input className="input" type="datetime-local" value={profile.nextSession || ""} onChange={e=>setProfile({...profile, nextSession: e.target.value})} />

        <div style={{display:"flex", gap:12, marginTop:12, alignItems:"center"}}>
          <button className="super-btn mint big" onClick={save} onMouseEnter={playHover}>{saving ? "Saving..." : "Save profile"}</button>

          <button className="super-btn peach" onClick={() => { playClick(); downloadICS({ title: `${profile.name || "Study session"}`, description: `Study with ${profile.name || "group"}`, startISO: profile.nextSession, durationMinutes: 90 }); }}>
            Export .ics
          </button>

          <button className="super-btn blue" onClick={() => { playClick(); openGoogleCalendar({ title: `${profile.name || "Study session"}`, details: `Study with ${profile.name || "group"}`, startISO: profile.nextSession, durationMinutes: 90 }); }}>
            Open Google Calendar
          </button>

          <div style={{marginLeft:"auto"}}>
            <label style={{display:"flex", alignItems:"center", gap:10}}>
              <input type="checkbox" checked={profile.anonymous || false} onChange={e=>setProfile({...profile, anonymous: e.target.checked})} />
              <strong>Anonymous mode</strong>
            </label>
            <small style={{color:"var(--muted)"}}>Hide your real name in matches (use pseudonym)</small>
          </div>
        </div>

        <div style={{marginTop:14}}>
          <small style={{color:"var(--muted)"}}>Tip: set a next session time so AI suggestions can match availability.</small>
        </div>
      </div>
    </div>
  );
}






