// src/components/SignUp.jsx  — full replacement
import React, { useState, useEffect, useRef } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { FaUniversity } from "react-icons/fa";

/* Helper to play small beep */
function beep(){
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine"; o.frequency.value = 720;
    g.gain.value = 0.03;
    o.connect(g); g.connect(ctx.destination);
    o.start(); setTimeout(()=>{ o.stop(); ctx.close(); }, 120);
  } catch(e){}
}

/* small confetti util */
function confettiBurst(){
  const wrap = document.createElement("div");
  wrap.className = "confetti-wrap";
  const colors = ["#FFB997","#276EF1","#4DB6A3","#A79DF7","#F48C3B","#F8D049"];
  for(let i=0;i<36;i++){
    const p = document.createElement("div");
    p.className = "confetti-piece";
    p.style.background = colors[Math.floor(Math.random()*colors.length)];
    p.style.left = (5 + Math.random()*90) + "%";
    p.style.top = (-10 - Math.random()*20) + "vh";
    p.style.width = (8 + Math.random()*18) + "px";
    p.style.height = (10 + Math.random()*22) + "px";
    p.style.animationDelay = (Math.random()*300) + "ms";
    wrap.appendChild(p);
  }
  document.body.appendChild(wrap);
  setTimeout(()=> wrap.remove(), 1700);
}

/* small toast util */
function showToast(msg){
  const t = document.createElement("div");
  t.className = "toast";
  t.innerText = msg;
  document.body.appendChild(t);
  setTimeout(()=> t.remove(), 1800);
}

export default function SignUp(){
  const [name,setName] = useState("");
  const [email,setEmail] = useState("");
  const [pw,setPw] = useState("");
  const [university,setUniversity] = useState("");
  const [loading,setLoading] = useState(false);
  const navigate = useNavigate();
  const bgRef = useRef(null);

  /* background icons configuration (positions are % / px for variety) */
  const icons = [
    { id:"i1", className:"bg-icon sketch slow", style:{ left:"6%", top:"8%" }, label:"📘" },
    { id:"i2", className:"bg-icon book fast", style:{ right:"6%", top:"14%" }, label:"📚" },
    { id:"i3", className:"bg-icon star slow", style:{ left:"12%", bottom:"8%" }, label:"⭐" },
    { id:"i4", className:"bg-icon bolt fast", style:{ right:"10%", bottom:"18%" }, label:"⚡" },
    { id:"i5", className:"bg-icon note slow sm", style:{ left:"48%", top:"6%" }, label:"✏️" },
    { id:"i6", className:"bg-icon book sm fast", style:{ left:"78%", top:"30%" }, label:"🎧" },
  ];

  /* parallax: move icons slightly with mouse movement */
  useEffect(()=>{
    function onMove(e){
      const rect = bgRef.current?.getBoundingClientRect();
      if(!rect) return;
      const cx = rect.left + rect.width/2;
      const cy = rect.top + rect.height/2;
      const dx = (e.clientX - cx) / rect.width; // -0.5..0.5
      const dy = (e.clientY - cy) / rect.height;
      // update each icon transform based on dataset speed
      const nodes = bgRef.current?.querySelectorAll(".bg-icon");
      if(nodes){
        nodes.forEach((n, idx)=>{
          const speed = n.className.includes("fast") ? 28 : 14;
          const tx = dx * speed * (idx%2===0 ? 1 : -1);
          const ty = dy * speed * (idx%2===0 ? -1 : 1);
          n.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        });
      }
    }
    window.addEventListener("mousemove", onMove);
    return ()=> window.removeEventListener("mousemove", onMove);
  },[]);

  /* small click on bg icon - playful effect */
  function handleIconClick(e, id){
    const el = e.currentTarget;
    // quick sparkle
    const sp = document.createElement("div");
    sp.className = "sparkle-mini";
    sp.style.left = (el.getBoundingClientRect().left + el.offsetWidth/2) + "px";
    sp.style.top  = (el.getBoundingClientRect().top + el.offsetHeight/2) + "px";
    document.body.appendChild(sp);
    setTimeout(()=> sp.remove(), 800);
    beep();
    showToast("Nice pick!");
  }

  async function handleSignUp(e){
    e.preventDefault();
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pw);
      const uid = cred.user.uid;
      await setDoc(doc(db,"profiles", uid), {
        uid, name, email, university, skills: [], availability: ""
      });
      setLoading(false);
      confettiBurst();
      beep();
      showToast("Welcome! Account ready 🎉");
      setTimeout(()=> navigate("/profile"), 800);
    } catch(err){
      setLoading(false);
      alert("Error: " + err.message);
    }
  }

  return (
    <div style={{position:"relative", overflow:"visible"}}>
      {/* animated background - placed under the card */}
      <div className="animated-bg" ref={bgRef} aria-hidden>
        {icons.map(ic => (
          <div key={ic.id}
               className={ic.className + " parallax"}
               style={{ position:"absolute", ...ic.style, zIndex:1 }}
               onMouseDown={(e)=>handleIconClick(e, ic.id)}
               role="button"
               aria-label="decorative"
          >
            <div style={{fontSize:28}}>{ic.label}</div>
          </div>
        ))}
      </div>

      <div className="page-card-with-bg card playful page-content" style={{maxWidth:720, margin:"28px auto", position:"relative"}}>
        <h2 style={{marginTop:0}}>Sign up — join the community</h2>
        <p style={{color:"var(--muted)"}}>Create an account to find students from your university.</p>

        <form onSubmit={handleSignUp} style={{marginTop:12}}>
          <label>Name</label>
          <input className="input" value={name} onChange={e=>setName(e.target.value)} required />

          <label>University</label>
          <div style={{display:"flex", gap:8, alignItems:"center"}}>
            <input className="input" value={university} onChange={e=>setUniversity(e.target.value)} placeholder="e.g., University of Ghana" required />
            <div style={{paddingLeft:8}}><FaUniversity style={{color:"var(--muted)"}}/></div>
          </div>

          <label>Email</label>
          <input className="input" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />

          <label>Password</label>
          <input className="input" type="password" value={pw} onChange={e=>setPw(e.target.value)} required />

          <div style={{display:"flex", gap:12, marginTop:14}}>
            <button type="submit" className="super-btn blue" onClick={()=>{ /* ripple handled globally if desired */ }}>
              {loading ? "Creating..." : "Create account"}
            </button>
            <button type="button" className="super-btn peach" onClick={() => { confettiBurst(); beep(); showToast("Cancelled"); }}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}




