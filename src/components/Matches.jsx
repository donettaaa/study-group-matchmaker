// src/components/Matches.jsx
// Matches page with a Memory-style matching mini-game:
// - Flip tiles to match student <-> their top skill
// - Correct match => confetti, sound, and auto-invite student
// - Keeps particle background, anonymous names, normal matches below
// + Messaging integration: ChatPanel opens when you click "Message" on a match card

import React, { useEffect, useState, useRef } from "react";
import ParticleCanvas from "./ParticleCanvas";
import ChatPanel from "./ChatPanel";
import { db, auth } from "../firebase";
import { collection, getDocs } from "firebase/firestore";
import { FaPaperPlane, FaUniversity } from "react-icons/fa";
import { playClick, playHover, playSuccess } from "../utils/sounds";

/* --- helper: display name respects anonymous flag --- */
function displayName(profile) {
  if (!profile) return "Unknown";
  if (!profile.anonymous) return profile.name || profile.email || "Student";
  const nick = ["Learner","Ace","Buddy","Nova","Sage","Pixel","Breeze","Comet","Echo","Zen"];
  const seed = (profile.uid || "").split("").reduce((s,c)=> s + c.charCodeAt(0), 0);
  const pick = nick[seed % nick.length];
  const suffix = (profile.uid || "").slice(-4).toUpperCase();
  return `${pick}-${suffix}`;
}

/* --- simple computeScore fallback --- */
function computeScore(myProfile, otherProfile) {
  if(!otherProfile) return 0;
  const mySkills = (myProfile?.skills || []).map(s => s.toLowerCase().trim()).filter(Boolean);
  const otherSkills = (otherProfile.skills || []).map(s => s.toLowerCase().trim()).filter(Boolean);

  const common = mySkills.filter(s => otherSkills.includes(s)).length;
  const uniqueOther = otherSkills.filter(s => !mySkills.includes(s)).length;

  let timeScore = 0;
  if (myProfile?.nextSession && otherProfile.nextSession) {
    const diff = Math.abs(new Date(myProfile.nextSession) - new Date(otherProfile.nextSession));
    const hours = diff / (1000*60*60);
    timeScore = hours <= 48 ? 1 : (hours <= 168 ? 0.5 : 0);
  } else {
    timeScore = 0.3;
  }

  const score = (common * 1.8) + (uniqueOther * 0.9) + (timeScore * 1.6);
  return Math.min(1, score / 6);
}

/* --- confetti helper --- */
function confettiBurst(){
  const wrap = document.createElement("div");
  wrap.className = "confetti-wrap";
  const colors = ["#FFB997","#276EF1","#4DB6A3","#A79DF7","#F48C3B","#F8D049"];
  for(let i=0;i<28;i++){
    const p = document.createElement("div");
    p.className = "confetti-piece";
    p.style.background = colors[Math.floor(Math.random()*colors.length)];
    p.style.left = (10 + Math.random()*80) + "%";
    p.style.top = (-10 - Math.random()*30) + "vh";
    p.style.width = (8 + Math.random()*20) + "px";
    p.style.height = (12 + Math.random()*22) + "px";
    p.style.animationDelay = (Math.random()*300) + "ms";
    wrap.appendChild(p);
  }
  document.body.appendChild(wrap);
  setTimeout(()=> wrap.remove(), 1600);
}

/* --- Memory-match game logic helpers --- */
function prepareGameTiles(profiles, maxPairs = 6) {
  // Build pairs from the top N profiles (highest score or first N)
  // Each pair will be { type: "name"|"skill", id, label, ownerUid }
  // Choose up to maxPairs distinct profiles that have at least one skill
  const candidates = profiles.filter(p => (p.skills || []).length > 0).slice(0, maxPairs);
  // If not enough, fall back to any profile
  while(candidates.length < maxPairs && candidates.length < profiles.length) {
    const p = profiles[candidates.length];
    if(!candidates.includes(p)) candidates.push(p);
    else break;
  }

  // Build tiles: for each profile, name tile and skill tile (top skill or first skill)
  const tiles = [];
  candidates.forEach((p, idx) => {
    const topSkill = (p.skills && p.skills.length > 0) ? p.skills[0] : "Learns";
    const nameTile = { uid: p.uid, ownerUid: p.uid, type: "name", label: displayName(p), key: `n-${p.uid}` };
    const skillTile = { uid: p.uid, ownerUid: p.uid, type: "skill", label: topSkill, key: `s-${p.uid}` };
    tiles.push(nameTile, skillTile);
  });

  // Shuffle tiles
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}

export default function Matches(){
  const [list, setList] = useState([]);
  const [invited, setInvited] = useState({});
  const [gameActive, setGameActive] = useState(false);
  const [tiles, setTiles] = useState([]);
  const [flipped, setFlipped] = useState([]); // keys flipped currently
  const [matchedKeys, setMatchedKeys] = useState(new Set());
  const [moves, setMoves] = useState(0);
  const [pairsFound, setPairsFound] = useState(0);
  const [gameMessage, setGameMessage] = useState("");
  const [openChatWith, setOpenChatWith] = useState(null); // <-- messaging state
  const bgRef = useRef(null);
  const me = auth.currentUser; // current logged-in user

  useEffect(()=>{
    const load = async ()=> {
      const q = await getDocs(collection(db,"profiles"));
      setList(q.docs.map(d=>d.data()));
    };
    load();
  },[]);

  /* --- NOTE: myProfile reference - derive from list and me --- */
  const myProfile = list.find(p => p.uid === (me && me.uid));

  /* build scored list for below matches grid */
  const scored = list
    .filter(p => me ? p.uid !== me.uid : true)
    .map(p => ({ ...p, score: computeScore(myProfile || {skills:[]}, p) }))
    .sort((a,b) => b.score - a.score)
    .slice(0,12);

  /* background icons */
  const icons = [
    { id:"m1", cls:"bubble-icon c2 in-left slow", style:{ left:"4%", top:"8%" }, label:"📘" },
    { id:"m2", cls:"bubble-icon c5 in-right fast", style:{ right:"8%", top:"12%" }, label:"⚡" },
    { id:"m3", cls:"bubble-icon c3 in-left fast", style:{ left:"18%", bottom:"12%" }, label:"⭐" },
  ];

  /* Invite helper (UI only) */
  function sparkleAt(x,y){
    const s = document.createElement("div"); s.className="sparkle-mini";
    s.style.left = x + "px"; s.style.top = y + "px";
    document.body.appendChild(s); setTimeout(()=> s.remove(), 700);
  }
  function invite(uid, e){
    setInvited(prev=>({...prev, [uid]: true}));
    const rect = e?.currentTarget?.getBoundingClientRect?.() || { left: 200, top: 200, width: 40 };
    sparkleAt(rect.left + rect.width/2, rect.top + 12);
    confettiBurst(); playClick();
    const t = document.createElement("div"); t.className="toast"; t.innerText="Invite sent!";
    document.body.appendChild(t); setTimeout(()=> t.remove(), 1400);
    // (Could also write invites to Firestore here)
  }

  /* --- Game start / reset --- */
  function startGame() {
    const newTiles = prepareGameTiles(scored.length ? scored : list, 6); // up to 6 pairs
    setTiles(newTiles);
    setFlipped([]);
    setMatchedKeys(new Set());
    setMoves(0);
    setPairsFound(0);
    setGameMessage("Find pairs: student ↔ skill");
    setGameActive(true);
  }

  function resetGame() {
    startGame();
  }

  /* --- Game actions: flip and check --- */
  function onFlip(tile) {
    // prevent flipping matched or already flipped same tile
    if (matchedKeys.has(tile.key)) return;
    if (flipped.includes(tile.key)) return;
    if (flipped.length === 2) return; // wait for check to finish

    const nextFlipped = [...flipped, tile.key];
    setFlipped(nextFlipped);

    // If now two flipped, check
    if (nextFlipped.length === 2) {
      setMoves(m => m + 1);
      const t1 = tiles.find(t => t.key === nextFlipped[0]);
      const t2 = tiles.find(t => t.key === nextFlipped[1]);

      // Match if ownerUid equal and types are different (name vs skill)
      const isMatch = t1 && t2 && t1.ownerUid === t2.ownerUid && t1.type !== t2.type;

      if (isMatch) {
        // mark matched after a tiny delay so user sees flip
        setTimeout(() => {
          setMatchedKeys(prev => {
            const copy = new Set(prev);
            copy.add(t1.key); copy.add(t2.key);
            return copy;
          });
          setPairsFound(p => p + 1);
          setFlipped([]); // clear flipped
          // Invite the matched student
          setInvited(prev => ({ ...prev, [t1.ownerUid]: true }));
          playSuccess(); confettiBurst();
          setGameMessage("Nice! Auto-invited that student 🎉");

          // If all pairs found -> done
          const allPairs = tiles.length / 2;
          if (pairsFound + 1 >= allPairs) {
            setTimeout(() => setGameMessage(`All matched! You found ${pairsFound + 1} pairs in ${moves + 1} moves.`), 300);
          }
        }, 500);
      } else {
        // not a match: flip back after short delay
        setTimeout(() => {
          setFlipped([]);
          setGameMessage("Try again ✨");
        }, 700);
      }
    }
  }

  /* convenience: tile face state */
  function isTileFaceUp(tile) {
    return flipped.includes(tile.key) || matchedKeys.has(tile.key);
  }

  return (
    <div style={{position:"relative", overflow:"visible"}}>
      {/* particles behind */}
      <div style={{position:"absolute", inset:0, zIndex:0}} aria-hidden>
        <ParticleCanvas intensity={1.2} keyPrefix="matches" />
      </div>

      {/* background icons */}
      <div className="icon-cloud" ref={bgRef} aria-hidden>
        {icons.map(ic => (
          <div key={ic.id} className={ic.cls} style={{position:"absolute", ...ic.style}} onMouseEnter={playHover} onMouseDown={()=>{ playClick(); }}>
            <div style={{fontSize:26}}>{ic.label}</div>
          </div>
        ))}
      </div>

      <div className="panel-playful page-content card playful" style={{maxWidth:1100, margin:"28px auto", position:"relative", zIndex:2}}>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
          <div>
            <h2 style={{margin:0}}>Matches — play & invite</h2>
            <p style={{color:"var(--muted)"}}>Play the matching game or browse matches below. Correct pairs auto-invite that student.</p>
          </div>

          <div style={{display:"flex", gap:12, alignItems:"center"}}>
            <button className="super-btn peach" onClick={()=>{ playClick(); startGame(); }}>{gameActive ? "Restart Game" : "Play Match Game"}</button>
            <button className="super-btn blue" onClick={()=>{ playClick(); confettiBurst(); }}>Random Confetti</button>
          </div>
        </div>

        {/* Game area */}
        {gameActive && tiles.length > 0 && (
          <div style={{marginTop:16}}>
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8}}>
              <div>
                <strong>{gameMessage}</strong>
                <div style={{color:"var(--muted)", fontSize:13}}>Pairs found: {pairsFound} • Moves: {moves}</div>
              </div>
              <div style={{display:"flex", gap:8}}>
                <button className="super-btn mint" onClick={()=>{ playClick(); resetGame(); }}>Shuffle & Play Again</button>
              </div>
            </div>

            <div className="game-grid" style={{display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(110px,1fr))", gap:12}}>
              {tiles.map(tile => {
                const faceUp = isTileFaceUp(tile);
                return (
                  <div key={tile.key}
                       className={`memory-tile ${faceUp ? "flipped" : ""}`}
                       onClick={() => { if(!faceUp) { playClick(); onFlip(tile); } }}
                       role="button"
                       aria-pressed={faceUp}
                       style={{cursor: faceUp ? "default" : "pointer"}}
                  >
                    <div className="tile-inner">
                      <div className="tile-front"></div>
                      <div className="tile-back">
                        <div style={{padding:8, textAlign:"center"}}>
                          <div style={{fontWeight:800, fontSize:15}}>{tile.label}</div>
                          <div style={{fontSize:12, color:"var(--muted)", marginTop:6}}>{tile.type === "name" ? "Student" : "Skill"}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Normal matches list (keeps the rest of the page) */}
        <div style={{marginTop:20}}>
          <h3 style={{marginTop:0}}>Suggested Matches</h3>
          <div className="grid-3" style={{marginTop:12}}>
            {scored.map((p, idx) => (
              <div key={p.uid} className="match-card" style={{animationDelay:`${idx*80}ms`}}>
                <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                  <div>
                    <h4 style={{margin:0}}>{displayName(p)}</h4>
                    <small style={{color:"var(--muted)"}}>{p.anonymous ? "Anonymous • " : ""}{p.university || p.email}</small>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:12, color:"var(--muted)"}}>Match</div>
                    <div style={{fontWeight:900, fontSize:18, color:"var(--p-blue)"}}>{Math.round((p.score||0)*100)}%</div>
                  </div>
                </div>

                <div style={{marginTop:10}}>
                  <strong>Skills</strong>
                  <p style={{margin:"6px 0"}}>{(p.skills||[]).join(", ")}</p>
                  <div style={{marginTop:6}}>
                    <span className="chip blue">Skill-based</span>
                    <span className="chip mint">Calendar OK</span>
                  </div>
                </div>

                <div style={{display:"flex", gap:8, marginTop:8}}>
                  <button className="super-btn mint" style={{flex:1}} onClick={(e)=>invite(p.uid,e)}> <FaPaperPlane /> {invited[p.uid] ? "Invited" : "Invite"}</button>
                  <button className="super-btn peach" onClick={()=>{ playClick(); alert("Profile preview coming soon!"); }}> <FaUniversity /> View</button>

                  {/* NEW: Message button */}
                  <button className="super-btn lav" style={{marginLeft:6}} onClick={() => setOpenChatWith(p)}>
                    💬 Message
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Chat panel overlay (renders when user clicks Message) */}
      { openChatWith && me && (
        <ChatPanel
          currentUser={me}
          other={openChatWith}
          onClose={() => setOpenChatWith(null)}
        />
      )}
    </div>
  );
}












