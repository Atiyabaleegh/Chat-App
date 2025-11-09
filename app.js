// app.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js";
import { getDatabase, ref, set, push, onChildAdded, onChildChanged, onChildRemoved, serverTimestamp, remove, get } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-database.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js";

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyAr9qRyLiTW44Hw_fBaa5oCmz9Qn7Ah4GE",
  authDomain: "real-time-database-87e09.firebaseapp.com",
  databaseURL: "https://real-time-database-87e09-default-rtdb.firebaseio.com",
  projectId: "real-time-database-87e09",
  storageBucket: "real-time-database-87e09.appspot.com",
  messagingSenderId: "25538622627",
  appId: "1:25538622627:web:c208e157ea2981cf41fb16",
  measurementId: "G-72VT24HQVF"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// Elements
const email = document.getElementById("email");
const password = document.getElementById("password");
const signupBtn = document.getElementById("signup");
const loginBtn = document.getElementById("login");
const googleBtn = document.getElementById("google-btn");
const verifyBtn = document.getElementById("VerifyBtn");
const usernameInput = document.getElementById("username");
const continueBtn = document.getElementById("user-btn");
const logoutBtn = document.getElementById("logoutBtn");
const logoutChatBtn = document.getElementById("log-out");
const msgInput = document.getElementById("message");
const sendBtn = document.getElementById("sendBtn");
const msgBox = document.getElementById("messages");

// ===================== Auth & Navigation =====================

// Redirect to Auth
if (verifyBtn) verifyBtn.addEventListener("click", () => window.location.href="auth.html");

// Signup
if (signupBtn) {
  signupBtn.addEventListener("click", () => {
    if(!email.value || !password.value) return swal("Error","Fill all fields!","warning");
    createUserWithEmailAndPassword(auth,email.value,password.value)
      .then(()=> swal("Signup ✅","Redirecting...","success").then(()=>window.location.href="user.html"))
      .catch(e=>swal("Signup Failed ❌",e.message,"error"));
  });
}

// Login
if (loginBtn) {
  loginBtn.addEventListener("click", () => {
    if(!email.value || !password.value) return swal("Error","Fill all fields!","warning");
    signInWithEmailAndPassword(auth,email.value,password.value)
      .then(()=> swal("Login ✅","Redirecting...","success").then(()=>window.location.href="user.html"))
      .catch(e=>swal("Login Failed ❌",e.message,"error"));
  });
}

// Google Login
if (googleBtn) {
  googleBtn.addEventListener("click", () => {
    signInWithPopup(auth,provider)
      .then(result => swal("Google Login ✅",`Welcome ${result.user.displayName}`,"success")
        .then(()=>window.location.href="user.html"))
      .catch(e=>swal("Google Login Failed ❌",e.message,"error"));
  });
}

// Auth Check
onAuthStateChanged(auth,user=>{
  const page = window.location.pathname;
  if(!user && (page.includes("user.html") || page.includes("chat.html"))) 
    swal("Not Logged In!","Please login first.","warning").then(()=>window.location.href="index.html");
});

// Continue to Chat (set username)
if(continueBtn){
  continueBtn.addEventListener("click",()=>{
    const username = usernameInput.value.trim();
    const user = auth.currentUser;
    if(!username) return swal("Error","Enter username!","warning");
    if(!user) return swal("Error","Please login again!","error");

    set(ref(db,"users/"+user.uid),{username,email:user.email})
      .then(()=> swal("Welcome 🎉",`Hello ${username}! Redirecting...`,"success").then(()=>window.location.href="chat.html"))
      .catch(e=>swal("Error ❌",e.message,"error"));
  });
}

// Logout
[logoutBtn,logoutChatBtn].forEach(btn=>{
  if(btn) btn.addEventListener("click",()=>{
    signOut(auth).then(()=>swal("Logged Out ✅","You are logged out","success").then(()=>window.location.href="index.html"))
    .catch(e=>swal("Logout Failed ❌",e.message,"error"));
  });
});

// ===================== Chat =====================

// Send message
if(sendBtn){
  sendBtn.addEventListener("click",()=>{
    const text = msgInput.value.trim();
    const user = auth.currentUser;
    if(!text || !user) return;

    get(ref(db,"users/"+user.uid)).then(snapshot=>{
      const username = snapshot.val()?.username || "You";
      push(ref(db,"messages"),{uid:user.uid,text,type:"text",timestamp:serverTimestamp(),username});
    });

    msgInput.value="";
  });
}

// Display messages
const displayedMsgs = new Set(); // prevent duplicates

function displayMessage(msg,msgId){
  if(displayedMsgs.has(msgId)) return;
  displayedMsgs.add(msgId);

  const user = auth.currentUser;
  const isMine = user && msg.uid===user.uid;

  const msgDiv = document.createElement("div");
  msgDiv.classList.add("message",isMine?"mine":"other");
  msgDiv.id=msgId;

  // Username
  const usernameDiv = document.createElement("div");
  usernameDiv.className="msg-username";
  usernameDiv.textContent=msg.username || (isMine?"You":"Someone");
  msgDiv.appendChild(usernameDiv);

  // Message content
  if(msg.type==="voice"){
    const audio=document.createElement("audio");
    audio.src=msg.audioURL;
    audio.controls=true;
    msgDiv.appendChild(audio);
  } else {
    const textDiv=document.createElement("div");
    textDiv.className="msg-text";
    textDiv.textContent=msg.text;
    msgDiv.appendChild(textDiv);
  }

  // Edit/Delete buttons on hover
  if(isMine && msg.type==="text"){
    const btnContainer = document.createElement("div");
    btnContainer.className="msg-btns";

    const editBtn=document.createElement("button");
    editBtn.innerHTML="✏️";
    editBtn.title="Edit";
    editBtn.onclick=()=>{
      const newText=prompt("Edit your message:",msg.text);
      if(newText){
        set(ref(db,"messages/"+msgId),{...msg,text:newText,timestamp:serverTimestamp(),uid:user.uid,username:msg.username});
      }
    };

    const delBtn=document.createElement("button");
    delBtn.innerHTML="🗑️";
    delBtn.title="Delete";
    delBtn.onclick=()=>{
      if(confirm("Delete this message?")) remove(ref(db,"messages/"+msgId));
    };

    btnContainer.appendChild(editBtn);
    btnContainer.appendChild(delBtn);
    msgDiv.appendChild(btnContainer);
  }

  msgBox.appendChild(msgDiv);
  msgBox.scrollTop = msgBox.scrollHeight;
}

// Listen for messages
onChildAdded(ref(db,"messages"),snap=>{
  const msg=snap.val();
  displayMessage(msg,snap.key);
});

// Listen for edits
onChildChanged(ref(db,"messages"),snap=>{
  const msg=snap.val();
  const msgDiv=document.getElementById(snap.key);
  if(msgDiv){
    const textDiv=msgDiv.querySelector(".msg-text");
    if(textDiv) textDiv.textContent=msg.text;
  }
});

// Listen for deletions
onChildRemoved(ref(db,"messages"),snap=>{
  const msgDiv=document.getElementById(snap.key);
  if(msgDiv) msgDiv.remove();
  displayedMsgs.delete(snap.key);
});

// ===================== Emoji =====================
if(msgInput){
  const emojiBtn=document.createElement("button");
  emojiBtn.textContent="😊";
  emojiBtn.className="emojiBtn";
  document.querySelector(".inputBox").prepend(emojiBtn);

  emojiBtn.addEventListener("click",()=>{
    const emojis=["😀","😂","😍","😎","🤔","😭","👍","🔥"];
    const panel=document.createElement("div");
    panel.className="emoji-panel";
    emojis.forEach(em=>{
      const span=document.createElement("span");
      span.textContent=em;
      span.style.cursor="pointer";
      span.style.fontSize="20px";
      span.style.margin="2px";
      span.onclick=()=>{ msgInput.value+=em; panel.remove(); };
      panel.appendChild(span);
    });
    document.body.appendChild(panel);
    setTimeout(()=>panel.remove(),5000);
  });
}

// ===================== Voice =====================
if(msgInput){
  const voiceBtn=document.createElement("button");
  voiceBtn.textContent="🎤";
  voiceBtn.className="voiceBtn";
  document.querySelector(".inputBox").prepend(voiceBtn);

  let recorder,chunks=[];
  voiceBtn.addEventListener("click",async()=>{
    const user=auth.currentUser;
    if(!user) return swal("Error","Login first!","error");

    if(!recorder || recorder.state==="inactive"){
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      recorder=new MediaRecorder(stream);

      recorder.ondataavailable=e=>chunks.push(e.data);
      recorder.onstop=async()=>{
        const blob=new Blob(chunks,{type:"audio/webm"});
        const audioURL=URL.createObjectURL(blob);

        // Get username
        const snap = await get(ref(db,"users/"+user.uid));
        const username = snap.val()?.username || "You";

        push(ref(db,"messages"),{uid:user.uid,audioURL,type:"voice",timestamp:serverTimestamp(),username});
        chunks=[];
        swal("Sent 🎤","Voice message sent!","success");
      };

      recorder.start();
      swal("Recording 🎙️","Click again to stop.","info");
    } else recorder.stop();
  });
}
