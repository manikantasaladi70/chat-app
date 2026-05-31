import { useState, useEffect, useRef } from "react";
import { doc, setDoc, onSnapshot, collection, addDoc, deleteDoc, getDocs } from "firebase/firestore";
import { db } from "../firebase";

const servers = {
  iceServers: [
    { urls: ["stun:stun1.l.google.com:19302", "stun:stun2.l.google.com:19302"] }
  ]
};

export default function CallManager({ currentUser, contact, chatId, onClose }) {
  const [callState, setCallState] = useState("idle"); // idle | calling | receiving | active
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [incomingCall, setIncomingCall] = useState(null);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const timerRef = useRef(null);
  const callDocRef = useRef(null);

  const callSignalId = chatId;

  // Listen for incoming calls
  useEffect(() => {
    if (!currentUser || !callSignalId) return;
    const ref = doc(db, "calls", callSignalId);
    const unsub = onSnapshot(ref, (snap) => {
      const data = snap.data();
      if (!data) return;
      if (data.to === currentUser.uid && data.type === "offer" && callState === "idle") {
        setIncomingCall(data);
        setCallState("receiving");
      }
      if (data.type === "ended") {
        endCall(false);
      }
    });
    return unsub;
  }, [currentUser, callSignalId, callState]);

  // Timer
  useEffect(() => {
    if (callState === "active") {
      timerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000);
    } else {
      clearInterval(timerRef.current);
      setCallDuration(0);
    }
    return () => clearInterval(timerRef.current);
  }, [callState]);

  function formatDuration(sec) {
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  async function getMedia() {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    localStreamRef.current = stream;
    if (localVideoRef.current) localVideoRef.current.srcObject = stream;
    return stream;
  }

  async function startCall() {
    setCallState("calling");
    const stream = await getMedia();
    const pc = new RTCPeerConnection(servers);
    pcRef.current = pc;
    stream.getTracks().forEach(track => pc.addTrack(track, stream));
    pc.ontrack = (e) => { if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0]; };

    const callRef = doc(db, "calls", callSignalId);
    callDocRef.current = callRef;

    // Collect ICE candidates
    const offerCandidates = collection(db, "calls", callSignalId, "offerCandidates");
    pc.onicecandidate = (e) => { if (e.candidate) addDoc(offerCandidates, e.candidate.toJSON()); };

    const offerDesc = await pc.createOffer();
    await pc.setLocalDescription(offerDesc);

    await setDoc(callRef, {
      type: "offer",
      offer: { sdp: offerDesc.sdp, type: offerDesc.type },
      from: currentUser.uid,
      fromName: currentUser.displayName,
      to: contact.uid,
    });

    // Listen for answer
    onSnapshot(callRef, async (snap) => {
      const data = snap.data();
      if (data?.answer && !pc.currentRemoteDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        setCallState("active");
      }
    });

    // Listen for remote ICE candidates
    const answerCandidates = collection(db, "calls", callSignalId, "answerCandidates");
    onSnapshot(answerCandidates, (snap) => {
      snap.docChanges().forEach(change => {
        if (change.type === "added") pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
      });
    });
  }

  async function answerCall() {
    setCallState("active");
    const stream = await getMedia();
    const pc = new RTCPeerConnection(servers);
    pcRef.current = pc;
    stream.getTracks().forEach(track => pc.addTrack(track, stream));
    pc.ontrack = (e) => { if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0]; };

    const callRef = doc(db, "calls", callSignalId);
    callDocRef.current = callRef;

    const answerCandidates = collection(db, "calls", callSignalId, "answerCandidates");
    pc.onicecandidate = (e) => { if (e.candidate) addDoc(answerCandidates, e.candidate.toJSON()); };

    await pc.setRemoteDescription(new RTCSessionDescription(incomingCall.offer));
    const answerDesc = await pc.createAnswer();
    await pc.setLocalDescription(answerDesc);

    await setDoc(callRef, { ...incomingCall, answer: { type: answerDesc.type, sdp: answerDesc.sdp } });

    const offerCandidates = collection(db, "calls", callSignalId, "offerCandidates");
    onSnapshot(offerCandidates, (snap) => {
      snap.docChanges().forEach(change => {
        if (change.type === "added") pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
      });
    });
  }

  async function endCall(notify = true) {
    if (notify && callDocRef.current) {
      await setDoc(callDocRef.current, { type: "ended", from: currentUser.uid, to: contact.uid });
    }
    pcRef.current?.close();
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    setCallState("idle");
    setIncomingCall(null);
    onClose();
  }

  function toggleMute() {
    const audio = localStreamRef.current?.getAudioTracks()[0];
    if (audio) { audio.enabled = !audio.enabled; setIsMuted(!isMuted); }
  }

  function toggleVideo() {
    const video = localStreamRef.current?.getVideoTracks()[0];
    if (video) { video.enabled = !video.enabled; setIsVideoOff(!isVideoOff); }
  }

  function getInitials(name) {
    return name ? name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) : "?";
  }

  return (
    <div style={s.overlay}>
      <div style={s.callWindow}>
        {/* Remote video (full background) */}
        <video ref={remoteVideoRef} autoPlay playsInline style={s.remoteVideo} />

        {/* Show avatar when no video */}
        {callState !== "active" && (
          <div style={s.avatarBg}>
            <div style={s.bigAvatar}>{getInitials(contact?.name)}</div>
            <p style={s.contactNameBig}>{contact?.name}</p>
            <p style={s.callStatus}>
              {callState === "calling" && "Calling…"}
              {callState === "receiving" && `${incomingCall?.fromName} is calling you…`}
              {callState === "idle" && "Video Call"}
            </p>
            {callState === "active" && <p style={s.timer}>{formatDuration(callDuration)}</p>}
          </div>
        )}

        {callState === "active" && (
          <div style={s.timerBadge}>{formatDuration(callDuration)}</div>
        )}

        {/* Local video (small pip) */}
        <video ref={localVideoRef} autoPlay playsInline muted style={s.localVideo} />

        {/* Controls */}
        <div style={s.controls}>
          {callState === "idle" && (
            <button style={{...s.ctrlBtn, background:"#1D9E75"}} onClick={startCall}>📹 Start Call</button>
          )}
          {callState === "calling" && (
            <button style={{...s.ctrlBtn, background:"#e74c3c"}} onClick={() => endCall()}>End</button>
          )}
          {callState === "receiving" && (
            <>
              <button style={{...s.ctrlBtn, background:"#1D9E75"}} onClick={answerCall}>✅ Answer</button>
              <button style={{...s.ctrlBtn, background:"#e74c3c"}} onClick={() => endCall()}>❌ Decline</button>
            </>
          )}
          {callState === "active" && (
            <>
              <button style={{...s.ctrlBtn, background: isMuted ? "#555" : "#333"}} onClick={toggleMute}>
                {isMuted ? "🔇" : "🎤"}
              </button>
              <button style={{...s.ctrlBtn, background:"#e74c3c"}} onClick={() => endCall()}>📵 End</button>
              <button style={{...s.ctrlBtn, background: isVideoOff ? "#555" : "#333"}} onClick={toggleVideo}>
                {isVideoOff ? "📷" : "📹"}
              </button>
            </>
          )}
          {callState !== "receiving" && (
            <button style={{...s.ctrlBtn, background:"#444"}} onClick={() => { endCall(false); onClose(); }}>✕ Close</button>
          )}
        </div>
      </div>
    </div>
  );
}

const s = {
  overlay: { position:"fixed", inset:0, background:"rgba(0,0,0,0.85)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center" },
  callWindow: { width:480, height:520, background:"#1a1a2e", borderRadius:20, overflow:"hidden", position:"relative", display:"flex", flexDirection:"column" },
  remoteVideo: { position:"absolute", inset:0, width:"100%", height:"100%", objectFit:"cover", borderRadius:20 },
  avatarBg: { flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", zIndex:2, position:"relative" },
  bigAvatar: { width:100, height:100, borderRadius:"50%", background:"#534AB7", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:32, fontWeight:700, marginBottom:16 },
  contactNameBig: { fontSize:22, fontWeight:600, color:"#fff", margin:0 },
  callStatus: { fontSize:14, color:"rgba(255,255,255,0.6)", marginTop:8 },
  timer: { fontSize:18, color:"#1D9E75", marginTop:8, fontWeight:500 },
  timerBadge: { position:"absolute", top:16, left:"50%", transform:"translateX(-50%)", background:"rgba(0,0,0,0.5)", color:"#fff", padding:"4px 14px", borderRadius:20, fontSize:13, zIndex:3 },
  localVideo: { position:"absolute", bottom:80, right:16, width:100, height:130, objectFit:"cover", borderRadius:12, border:"2px solid rgba(255,255,255,0.3)", zIndex:3 },
  controls: { position:"absolute", bottom:0, left:0, right:0, padding:"16px", display:"flex", justifyContent:"center", gap:12, background:"linear-gradient(transparent, rgba(0,0,0,0.8))", zIndex:4 },
  ctrlBtn: { padding:"10px 20px", borderRadius:30, border:"none", color:"#fff", fontSize:14, cursor:"pointer", fontWeight:500 },
};
