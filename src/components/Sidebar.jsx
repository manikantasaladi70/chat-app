import { useState, useEffect } from "react";
import { collection, query, where, getDocs, doc, setDoc, onSnapshot } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { db, auth } from "../firebase";

export default function Sidebar({ currentUser, onSelectContact, selectedContact }) {
  const [contacts, setContacts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [searchEmail, setSearchEmail] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [searching, setSearching] = useState(false);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (!currentUser) return;
    const ref = collection(db, "users", currentUser.uid, "contacts");
    const unsub = onSnapshot(ref, snap => setContacts(snap.docs.map(d => d.data())));
    return unsub;
  }, [currentUser]);

  async function searchUser() {
    setSearchError(""); setSearchResult(null);
    if (!searchEmail.trim()) return;
    setSearching(true);
    try {
      const q = query(collection(db, "users"), where("email", "==", searchEmail.trim()));
      const snap = await getDocs(q);
      if (snap.empty) setSearchError("No user found with that email.");
      else {
        const user = snap.docs[0].data();
        if (user.uid === currentUser.uid) setSearchError("You can't add yourself.");
        else setSearchResult(user);
      }
    } catch { setSearchError("Something went wrong."); }
    setSearching(false);
  }

  async function addContact() {
    if (!searchResult) return;
    await setDoc(doc(db, "users", currentUser.uid, "contacts", searchResult.uid), searchResult);
    closeModal();
  }

  function closeModal() {
    setShowModal(false); setSearchEmail(""); setSearchResult(null); setSearchError("");
  }

  function getInitials(name) {
    return name ? name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) : "?";
  }

  const colors = ["#EEEDFE","#E1F5EE","#FAECE7","#FAEEDA","#E6F1FB","#FBEAF0"];
  const textColors = ["#3C3489","#085041","#712B13","#633806","#0C447C","#72243E"];

  const filtered = contacts.filter(c =>
    c.name.toLowerCase().includes(filter.toLowerCase()) ||
    c.email.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div style={s.sidebar}>
      {/* Header */}
      <div style={s.header}>
        <div style={s.headerLeft} onClick={() => setShowProfile(true)}>
          <div style={{...s.avatar, background:"#EEEDFE", color:"#3C3489", cursor:"pointer"}}>
            {getInitials(currentUser?.displayName)}
          </div>
          <div>
            <p style={s.headerName}>{currentUser?.displayName}</p>
            <p style={s.headerStatus}>● online</p>
          </div>
        </div>
        <button style={s.logoutBtn} onClick={() => signOut(auth)} title="Logout">⇥</button>
      </div>

      {/* Search bar */}
      <div style={s.searchBar}>
        <span style={s.searchIcon}>🔍</span>
        <input style={s.searchInput} placeholder="Search contacts…" value={filter} onChange={e => setFilter(e.target.value)} />
      </div>

      {/* Contacts header */}
      <div style={s.contactsHeader}>
        <span style={s.contactsTitle}>Contacts ({contacts.length})</span>
        <button style={s.addBtn} onClick={() => setShowModal(true)} title="Add contact">+</button>
      </div>

      {/* Contact list */}
      <div style={s.contactList}>
        {filtered.length === 0 && (
          <p style={s.empty}>{contacts.length === 0 ? "No contacts yet. Add one!" : "No results found."}</p>
        )}
        {filtered.map((c, i) => {
          const idx = i % colors.length;
          const isSelected = selectedContact?.uid === c.uid;
          return (
            <div key={c.uid} style={{...s.contactItem, background: isSelected ? "#f0eeff" : "transparent", borderLeft: isSelected ? "3px solid #534AB7" : "3px solid transparent"}} onClick={() => onSelectContact(c)}>
              <div style={{...s.avatar, background: colors[idx], color: textColors[idx]}}>{getInitials(c.name)}</div>
              <div style={{flex:1, minWidth:0}}>
                <p style={s.contactName}>{c.name}</p>
                <p style={s.contactSub}>{c.phone || c.email}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Profile modal */}
      {showProfile && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={{textAlign:"center", marginBottom:16}}>
              <div style={{...s.avatar, width:64, height:64, fontSize:22, background:"#EEEDFE", color:"#3C3489", margin:"0 auto 12px"}}>{getInitials(currentUser?.displayName)}</div>
              <h3 style={s.modalTitle}>{currentUser?.displayName}</h3>
              <p style={{fontSize:13, color:"#999"}}>{currentUser?.email}</p>
            </div>
            <div style={s.profileRow}><span style={s.profileLabel}>📧 Email</span><span style={s.profileVal}>{currentUser?.email}</span></div>
            <div style={s.profileRow}><span style={s.profileLabel}>🆔 User ID</span><span style={{...s.profileVal, fontSize:10, wordBreak:"break-all"}}>{currentUser?.uid}</span></div>
            <div style={s.modalActions}>
              <button style={s.cancelBtn} onClick={() => setShowProfile(false)}>Close</button>
              <button style={{...s.cancelBtn, color:"#e74c3c", borderColor:"#e74c3c"}} onClick={() => signOut(auth)}>Log out</button>
            </div>
          </div>
        </div>
      )}

      {/* Add contact modal */}
      {showModal && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <h3 style={s.modalTitle}>Add contact</h3>
            <p style={s.modalSub}>Search by their email address</p>
            <input style={s.input} placeholder="friend@email.com" value={searchEmail} onChange={e => setSearchEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && searchUser()} />
            {searchError && <p style={s.error}>{searchError}</p>}
            {searchResult && (
              <div style={s.resultCard}>
                <div style={{...s.avatar, background:"#EEEDFE", color:"#3C3489"}}>{getInitials(searchResult.name)}</div>
                <div>
                  <p style={s.contactName}>{searchResult.name}</p>
                  <p style={s.contactSub}>{searchResult.email}</p>
                  {searchResult.phone && <p style={s.contactSub}>📞 {searchResult.phone}</p>}
                </div>
              </div>
            )}
            <div style={s.modalActions}>
              <button style={s.cancelBtn} onClick={closeModal}>Cancel</button>
              {!searchResult
                ? <button style={s.searchBtn} onClick={searchUser} disabled={searching}>{searching ? "Searching…" : "Search"}</button>
                : <button style={s.addContactBtn} onClick={addContact}>Add contact</button>
              }
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  sidebar: { width:270, background:"#fafafa", borderRight:"1px solid #eee", display:"flex", flexDirection:"column", height:"100vh" },
  header: { padding:"14px", borderBottom:"1px solid #eee", display:"flex", alignItems:"center", justifyContent:"space-between" },
  headerLeft: { display:"flex", alignItems:"center", gap:10 },
  headerName: { fontSize:13, fontWeight:600, color:"#1a1a1a" },
  headerStatus: { fontSize:11, color:"#1D9E75", marginTop:1 },
  logoutBtn: { background:"none", border:"none", fontSize:20, cursor:"pointer", color:"#bbb" },
  searchBar: { padding:"8px 12px", borderBottom:"1px solid #eee", display:"flex", alignItems:"center", gap:8 },
  searchIcon: { fontSize:13 },
  searchInput: { flex:1, border:"none", outline:"none", fontSize:13, background:"transparent", color:"#333" },
  contactsHeader: { padding:"10px 14px 6px", display:"flex", alignItems:"center", justifyContent:"space-between" },
  contactsTitle: { fontSize:11, fontWeight:600, color:"#bbb", textTransform:"uppercase", letterSpacing:"0.05em" },
  addBtn: { width:26, height:26, borderRadius:"50%", background:"#534AB7", color:"#fff", border:"none", fontSize:18, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" },
  contactList: { flex:1, overflowY:"auto" },
  empty: { fontSize:12, color:"#bbb", textAlign:"center", marginTop:24, padding:"0 16px" },
  contactItem: { padding:"10px 14px", display:"flex", alignItems:"center", gap:10, cursor:"pointer", transition:"all 0.15s" },
  avatar: { width:36, height:36, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:600, flexShrink:0 },
  contactName: { fontSize:13, fontWeight:500, color:"#1a1a1a", margin:0 },
  contactSub: { fontSize:11, color:"#999", margin:0, marginTop:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" },
  overlay: { position:"fixed", inset:0, background:"rgba(0,0,0,0.4)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:100 },
  modal: { background:"#fff", borderRadius:14, padding:"24px 22px", width:320, boxShadow:"0 8px 32px rgba(0,0,0,0.12)" },
  modalTitle: { fontSize:16, fontWeight:600, color:"#1a1a1a", marginBottom:4 },
  modalSub: { fontSize:13, color:"#999", marginBottom:16 },
  input: { width:"100%", padding:"9px 12px", borderRadius:8, border:"1px solid #ddd", fontSize:13, outline:"none", marginBottom:8 },
  error: { fontSize:12, color:"#e74c3c", marginBottom:8 },
  resultCard: { display:"flex", alignItems:"center", gap:10, padding:"10px 12px", background:"#f8f8ff", borderRadius:8, marginBottom:12 },
  modalActions: { display:"flex", gap:8, justifyContent:"flex-end", marginTop:12 },
  cancelBtn: { padding:"8px 16px", borderRadius:8, border:"1px solid #ddd", background:"#fff", fontSize:13, cursor:"pointer" },
  searchBtn: { padding:"8px 16px", borderRadius:8, border:"none", background:"#534AB7", color:"#fff", fontSize:13, cursor:"pointer" },
  addContactBtn: { padding:"8px 16px", borderRadius:8, border:"none", background:"#1D9E75", color:"#fff", fontSize:13, cursor:"pointer" },
  profileRow: { display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:"1px solid #f0f0f0" },
  profileLabel: { fontSize:12, color:"#999" },
  profileVal: { fontSize:13, color:"#333", maxWidth:180, textAlign:"right" },
};
