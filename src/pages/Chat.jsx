import { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot, doc } from "firebase/firestore";
import { auth, db } from "../firebase";
import Sidebar from "../components/Sidebar";
import MessageList from "../components/MessageList";
import MessageInput from "../components/MessageInput";
import CallManager from "../components/CallManager";

function getChatId(uid1, uid2) {
  return [uid1, uid2].sort().join("_");
}

function getInitials(name) {
  return name ? name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) : "?";
}

export default function Chat() {
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedContact, setSelectedContact] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [showCall, setShowCall] = useState(false);
  const [incomingCall, setIncomingCall] = useState(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, u => setCurrentUser(u));
    return unsub;
  }, []);

  const chatId = selectedContact && currentUser ? getChatId(currentUser.uid, selectedContact.uid) : null;

  // Listen for typing
  useEffect(() => {
    if (!chatId || !currentUser) return;
    const ref = collection(db, "chats", chatId, "typing");
    const unsub = onSnapshot(ref, snap => {
      const others = snap.docs.filter(d => d.id !== currentUser.uid && d.data().typing);
      setIsTyping(others.length > 0);
    });
    return unsub;
  }, [chatId]);

  // Listen for incoming calls globally (any contact calling)
  useEffect(() => {
    if (!currentUser) return;
    // We listen per selected chat, but also show banner if any call comes in
    if (!chatId) return;
    const ref = doc(db, "calls", chatId);
    const unsub = onSnapshot(ref, snap => {
      const data = snap.data();
      if (data?.to === currentUser.uid && data?.type === "offer" && !showCall) {
        setIncomingCall(data);
      }
      if (data?.type === "ended") setIncomingCall(null);
    });
    return unsub;
  }, [chatId, currentUser]);

  if (!currentUser) return <div style={s.loading}>Loading…</div>;

  return (
    <div style={s.page}>
      <Sidebar currentUser={currentUser} onSelectContact={setSelectedContact} selectedContact={selectedContact} />

      <div style={s.main}>
        {/* Incoming call banner */}
        {incomingCall && !showCall && (
          <div style={s.incomingBanner}>
            <span>📹 Incoming call from <strong>{incomingCall.fromName}</strong></span>
            <div style={{display:"flex", gap:8}}>
              <button style={s.answerBtn} onClick={() => { setShowCall(true); setIncomingCall(null); }}>Answer</button>
              <button style={s.declineBtn} onClick={() => setIncomingCall(null)}>Decline</button>
            </div>
          </div>
        )}

        {selectedContact ? (
          <>
            <div style={s.chatHeader}>
              <div style={s.avatar}>{getInitials(selectedContact.name)}</div>
              <div style={{flex:1}}>
                <p style={s.contactName}>{selectedContact.name}</p>
                <p style={s.contactSub}>
                  {isTyping
                    ? <span style={s.typing}>typing…</span>
                    : (selectedContact.phone ? `📞 ${selectedContact.phone}` : selectedContact.email)
                  }
                </p>
              </div>
              <div style={s.headerActions}>
                <button style={s.callIconBtn} onClick={() => setShowCall(true)} title="Video call">
                  📹
                </button>
                {selectedContact.phone && (
                  <button style={s.callIconBtn} onClick={() => window.open(`tel:${selectedContact.phone}`)} title="Phone call">
                    📞
                  </button>
                )}
              </div>
            </div>

            <MessageList chatId={chatId} currentUser={currentUser} />
            <MessageInput chatId={chatId} currentUser={currentUser} contact={selectedContact} />
          </>
        ) : (
          <div style={s.noChat}>
            <div style={{fontSize:64, marginBottom:16}}>💬</div>
            <h2 style={s.noChatTitle}>Welcome, {currentUser.displayName}!</h2>
            <p style={s.noChatSub}>Add a contact and start chatting in real time</p>
            <div style={s.features}>
              <div style={s.featureItem}>✅ Real-time messages</div>
              <div style={s.featureItem}>✅ Add contacts by email</div>
              <div style={s.featureItem}>✅ Typing indicator</div>
              <div style={s.featureItem}>📹 WebRTC video calls</div>
            </div>
          </div>
        )}
      </div>

      {/* Call overlay */}
      {showCall && selectedContact && chatId && (
        <CallManager
          currentUser={currentUser}
          contact={selectedContact}
          chatId={chatId}
          onClose={() => setShowCall(false)}
        />
      )}
    </div>
  );
}

const s = {
  page: { display:"flex", height:"100vh", overflow:"hidden", fontFamily:"sans-serif" },
  loading: { minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", color:"#999" },
  main: { flex:1, display:"flex", flexDirection:"column", overflow:"hidden" },
  incomingBanner: { background:"#534AB7", color:"#fff", padding:"10px 18px", display:"flex", alignItems:"center", justifyContent:"space-between", fontSize:14 },
  answerBtn: { padding:"6px 14px", borderRadius:20, background:"#1D9E75", color:"#fff", border:"none", cursor:"pointer", fontSize:13, fontWeight:500 },
  declineBtn: { padding:"6px 14px", borderRadius:20, background:"#e74c3c", color:"#fff", border:"none", cursor:"pointer", fontSize:13, fontWeight:500 },
  chatHeader: { padding:"12px 18px", borderBottom:"1px solid #eee", display:"flex", alignItems:"center", gap:12, background:"#fff" },
  avatar: { width:40, height:40, borderRadius:"50%", background:"#EEEDFE", color:"#3C3489", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, fontWeight:600, flexShrink:0 },
  contactName: { fontSize:15, fontWeight:600, color:"#1a1a1a", margin:0 },
  contactSub: { fontSize:12, color:"#999", margin:0, marginTop:2 },
  typing: { color:"#534AB7", fontStyle:"italic" },
  headerActions: { display:"flex", gap:4 },
  callIconBtn: { background:"none", border:"none", fontSize:20, cursor:"pointer", padding:"6px 10px", borderRadius:8, transition:"background 0.15s" },
  noChat: { flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24 },
  noChatTitle: { fontSize:24, fontWeight:600, color:"#1a1a1a", marginBottom:8 },
  noChatSub: { fontSize:14, color:"#aaa", marginBottom:24 },
  features: { display:"flex", flexDirection:"column", gap:8, alignItems:"center" },
  featureItem: { fontSize:14, color:"#534AB7", background:"#f0eeff", padding:"6px 16px", borderRadius:20 },
};
