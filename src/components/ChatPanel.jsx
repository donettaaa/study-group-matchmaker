// src/components/ChatPanel.jsx
// Realtime one-to-one chat panel using Firestore subcollection: chats/{chatId}/messages
// Usage: <ChatPanel currentUser={me} other={otherProfile} onClose={() => setOpen(false)} />
import React, { useEffect, useRef, useState } from "react";
import { db, auth } from "../firebase";
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  doc,
  setDoc
} from "firebase/firestore";
import { FaTimes } from "react-icons/fa";

// helper to derive stable chat id for two uids
function chatIdFor(u1, u2) {
  if (!u1 || !u2) return null;
  return u1 < u2 ? `${u1}_${u2}` : `${u2}_${u1}`;
}

export default function ChatPanel({ currentUser, other, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);

  if (!currentUser || !other) return null;
  const cid = chatIdFor(currentUser.uid, other.uid);
  const messagesRef = collection(db, "chats", cid, "messages");

  useEffect(() => {
    if (!cid) return;
    const q = query(messagesRef, orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMessages(msgs);
      setLoading(false);
      // scroll to bottom
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      }, 80);
    }, (err) => {
      console.error("chat onSnapshot error", err);
      setLoading(false);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid]);

  async function ensureChatDoc() {
    // ensure the parent chat doc exists (optional metadata)
    try {
      const docRef = doc(db, "chats", cid);
      await setDoc(docRef, {
        participants: [currentUser.uid, other.uid],
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (e) {
      console.warn("ensureChatDoc failed", e);
    }
  }

  useEffect(() => { ensureChatDoc(); /* eslint-disable-next-line */ }, [cid]);

  async function sendMessage(e) {
    e?.preventDefault();
    const text = input.trim();
    if (!text) return;
    try {
      await addDoc(messagesRef, {
        senderUid: currentUser.uid,
        text,
        createdAt: serverTimestamp()
      });
      setInput("");
      // update parent doc timestamp
      await setDoc(doc(db, "chats", cid), { updatedAt: serverTimestamp(), lastMessage: text }, { merge: true });
    } catch (err) {
      console.error("sendMessage error", err);
      alert("Message failed to send.");
    }
  }

  return (
    <div style={{
      position: "fixed",
      right: 18,
      bottom: 18,
      width: 360,
      maxWidth: "calc(100% - 40px)",
      zIndex: 20000,
      borderRadius: 12,
      boxShadow: "0 20px 60px rgba(16,20,40,0.2)",
      overflow: "hidden",
      background: "linear-gradient(180deg,#ffffff,#f8fbff)"
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 12, borderBottom: "1px solid rgba(16,20,40,0.04)" }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: "linear-gradient(90deg,#FFB997,#276EF1)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>
            {other.name ? other.name[0].toUpperCase() : other.email?.[0]?.toUpperCase() || "S"}
          </div>
          <div>
            <div style={{ fontWeight: 800 }}>{other.anonymous ? (other.name || ("User")) : (other.name || other.email)}</div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>{other.university || ""}</div>
          </div>
        </div>

        <button onClick={onClose} style={{ border: "none", background: "transparent", cursor: "pointer", padding: 8 }}>
          <FaTimes style={{ color: "var(--muted)" }} />
        </button>
      </div>

      <div style={{ maxHeight: 380, overflowY: "auto", padding: 12, background: "linear-gradient(180deg,#fbfdff,#ffffff)" }}>
        {loading && <div style={{ color: "var(--muted)" }}>Loading messages...</div>}
        {!loading && messages.length === 0 && <div style={{ color: "var(--muted)" }}>No messages yet. Say hi 👋</div>}
        {messages.map(m => {
          const mine = m.senderUid === currentUser.uid;
          return (
            <div key={m.id} style={{ display: "flex", justifyContent: mine ? "flex-end" : "flex-start", marginBottom: 10 }}>
              <div style={{
                maxWidth: "82%",
                background: mine ? "linear-gradient(90deg,#276EF1,#1e63e9)" : "linear-gradient(90deg,#f1f5ff,#ffffff)",
                color: mine ? "white" : "var(--text)",
                padding: "10px 12px",
                borderRadius: 12,
                boxShadow: "0 8px 18px rgba(16,20,40,0.06)",
                fontSize: 14,
                lineHeight: 1.3
              }}>
                <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>
                <div style={{ fontSize: 11, marginTop: 6, color: mine ? "rgba(255,255,255,0.85)" : "var(--muted)" }}>
                  {m.createdAt && m.createdAt.toDate ? new Date(m.createdAt.toDate()).toLocaleString() : ""}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      <form onSubmit={sendMessage} style={{ display: "flex", gap: 8, padding: 10, borderTop: "1px solid rgba(16,20,40,0.04)" }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          style={{
            flex: 1,
            padding: "10px 12px",
            borderRadius: 10,
            border: "1px solid rgba(16,20,40,0.06)",
            fontSize: 14
          }}
          onFocus={() => { /* optional sound */ }}
        />
        <button type="submit" className="super-btn mint" style={{ padding: "9px 12px" }}>Send</button>
      </form>
    </div>
  );
}
