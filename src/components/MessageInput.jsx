import { useState, useEffect } from "react";
import { collection, addDoc, serverTimestamp, doc, setDoc } from "firebase/firestore";
import { db } from "../firebase";

export default function MessageInput({ chatId, currentUser, contact }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!chatId || !currentUser) return;
    const typingRef = doc(db, "chats", chatId, "typing", currentUser.uid);
    if (text.length > 0) {
      setDoc(typingRef, { name: currentUser.displayName, typing: true });
    } else {
      setDoc(typingRef, { name: currentUser.displayName, typing: false });
    }
  }, [text]);

  async function sendMessage() {
    if (!text.trim() || !chatId || sending) return;
    setSending(true);
    try {
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text: text.trim(),
        senderId: currentUser.uid,
        senderName: currentUser.displayName,
        createdAt: serverTimestamp(),
      });
      setText("");
    } catch (e) {
      console.error("Failed to send:", e);
    }
    setSending(false);
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  }

  return (
    <div style={s.bar}>
      <input
        style={s.input}
        placeholder={chatId ? "Type a message… (Enter to send)" : "Select a contact to chat"}
        value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={handleKey}
        disabled={!chatId}
      />
      <button
        style={{...s.btn, opacity: (!text.trim() || !chatId) ? 0.4 : 1}}
        onClick={sendMessage}
        disabled={!text.trim() || !chatId || sending}
      >
        ➤
      </button>
    </div>
  );
}

const s = {
  bar: { padding:"12px 16px", borderTop:"1px solid #eee", display:"flex", gap:10, alignItems:"center", background:"#fff" },
  input: { flex:1, padding:"10px 14px", borderRadius:24, border:"1px solid #e0e0e0", fontSize:14, outline:"none", background:"#f9f9f9" },
  btn: { width:40, height:40, borderRadius:"50%", background:"#534AB7", color:"#fff", border:"none", fontSize:16, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition:"opacity 0.2s" },
};
