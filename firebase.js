import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyB-oWWKpHwueHLK-u4fLTbYL3BqSHekcMU",
    authDomain: "pinduoduo-tracking.firebaseapp.com",
    projectId: "pinduoduo-tracking",
    storageBucket: "pinduoduo-tracking.firebasestorage.app",
    messagingSenderId: "968673464772",
    appId: "1:968673464772:web:f262b5a6a7f649347c1491",
    measurementId: "G-MZ4410HJX1"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

window.currentUser = null;

window.loginWithGoogle = () => signInWithPopup(auth, provider);
window.logoutGoogle = () => signOut(auth);

onAuthStateChanged(auth, (user) => {
    const loggedOutView = document.getElementById('logged-out-view');
    const loggedInView = document.getElementById('logged-in-view');
    const userInfoEl = document.getElementById('user-info');
    const avatarImg = document.getElementById('user-avatar-img');
    const avatarFallback = document.getElementById('user-avatar-fallback');

    if (user) {
        window.currentUser = user;
        if (loggedOutView) loggedOutView.classList.add('hidden');
        if (loggedInView) loggedInView.classList.remove('hidden');

        // 显示用户名（优先显示 Google 昵称，其次邮箱）
        const displayName = user.displayName || user.email || '已登入用户';
        if (userInfoEl) {
            userInfoEl.innerText = displayName;
            userInfoEl.title = user.email ? `${displayName} (${user.email})` : displayName;
        }

        // 设置用户头像（若无头像或图片加载失败则显示默认人像 SVG）
        if (avatarImg && avatarFallback) {
            if (user.photoURL) {
                avatarImg.onload = () => {
                    avatarImg.classList.remove('hidden');
                    avatarFallback.classList.add('hidden');
                };
                avatarImg.onerror = () => {
                    avatarImg.classList.add('hidden');
                    avatarFallback.classList.remove('hidden');
                };
                avatarImg.src = user.photoURL;
            } else {
                avatarImg.src = '';
                avatarImg.classList.add('hidden');
                avatarFallback.classList.remove('hidden');
            }
        }

        onSnapshot(doc(db, "users", user.uid), (docSnap) => {
            if (docSnap.exists()) {
                window.records = docSnap.data().records || [];
            } else {
                window.records = [];
            }
            if (window.renderTable) window.renderTable();
        });
    } else {
        window.currentUser = null;
        window.records = [];
        if (loggedOutView) loggedOutView.classList.remove('hidden');
        if (loggedInView) loggedInView.classList.add('hidden');
        if (avatarImg) {
            avatarImg.src = '';
            avatarImg.classList.add('hidden');
        }
        if (avatarFallback) avatarFallback.classList.remove('hidden');

        if (window.renderTable) window.renderTable();
        window.showToast("未登录：请登录 Google 账号以同步云端数据", "info");
    }
});

window.saveRecords = function () {
    if (!window.currentUser) {
        window.showToast("请先登录 Google 账号！", "error");
        return;
    }
    setDoc(doc(db, "users", window.currentUser.uid), {
        records: window.records
    }).catch(error => {
        console.error("云端同步失败:", error);
        window.showToast("云同步失败，请检查网络", "error");
    });
};
