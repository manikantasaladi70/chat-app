import { useEffect, useRef, useState } from "react";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";

export default function MessageList({ chatId, currentUser }) {
  const [messages, setMessages] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!chatId) return;
    const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, snap => setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    return unsub;
  }, [chatId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function formatTime(ts) {
    if (!ts) return "";
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function formatDate(ts) {
    if (!ts) return "";
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    const today = new Date();
    const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return "Today";
    if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  }

  if (!chatId) {
    return (
      <div style={s.empty}>
        <div style={s.emptyIcon}>💬</div>
        <p style={s.emptyText}>Select a contact to start chatting</p>
      </div>
    );
  }

  let lastDate = null;

  return (
    <div style={s.list}>
      {messages.length === 0 && <p style={s.noMessages}>No messages yet. Say hello! 👋</p>}
      {messages.map((msg) => {
        const isMe = msg.senderId === currentUser.uid;
        const msgDate = msg.createdAt ? formatDate(msg.createdAt) : null;
        const showDate = msgDate && msgDate !== lastDate;
        if (showDate) lastDate = msgDate;
        return (
          <div key={msg.id}>
            {showDate && (
              <div style={s.dateDivider}>
                <span style={s.dateLabel}>{msgDate}</span>
              </div>
            )}
            <div style={{...s.row, justifyContent: isMe ? "flex-end" : "flex-start"}}>
              <div style={{maxWidth:"65%"}}>
                <div style={{...s.bubble, ...(isMe ? s.bubbleMe : s.bubbleThem)}}>
                  {msg.text}
                </div>
                <div style={{...s.time, textAlign: isMe ? "right" : "left"}}>
                  {formatTime(msg.createdAt)} {isMe && <span style={s.tick}>✓✓</span>}
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}

const s = {
  list: { flex:1, overflowY:"auto", padding:"16px 16px 8px", display:"flex", flexDirection:"column", gap:2 },
  empty: { flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:12 },
  emptyIcon: { fontSize:48 },
  emptyText: { fontSize:14, color:"#bbb" },
  noMessages: { fontSize:13, color:"#bbb", textAlign:"center", marginTop:20 },
  dateDivider: { display:"flex", alignItems:"center", justifyContent:"center", margin:"12px 0 8px" },
  dateLabel: { fontSize:11, color:"#bbb", background:"#f5f5f5", padding:"3px 12px", borderRadius:20 },
  row: { display:"flex", marginBottom:2 },
  bubble: { padding:"9px 13px", borderRadius:16, fontSize:14, lineHeight:1.5, wordBreak:"break-word" },
  bubbleMe: { background:"#534AB7", color:"#fff", borderBottomRightRadius:4 },
  bubbleThem: { background:"#f0f0f0", color:"#1a1a1a", borderBottomLeftRadius:4 },
  time: { fontSize:10, color:"#bbb", marginTop:3, paddingLeft:4, paddingRight:4 },
  tick: { color:"#534AB7", fontSize:10 },
};
