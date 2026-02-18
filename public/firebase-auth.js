// ========== Firebase Authentication ==========
// 익명 인증을 사용하여 사용자 식별

let currentUserId = null;

// 익명 로그인 또는 기존 세션 복원
async function signInAnonymously() {
    try {
        const auth = getFirebaseAuth();

        // 이미 로그인된 경우 기존 사용자 사용
        if (auth.currentUser) {
            currentUserId = auth.currentUser.uid;
            console.log('✅ 기존 사용자 세션 복원:', currentUserId);
            return currentUserId;
        }

        // 익명 로그인
        const userCredential = await auth.signInAnonymously();
        currentUserId = userCredential.user.uid;
        console.log('✅ 익명 사용자 로그인 성공:', currentUserId);

        return currentUserId;
    } catch (error) {
        console.error('익명 로그인 실패:', error);
        throw error;
    }
}

// [NEW] 구글 로그인
async function signInWithGoogle() {
    try {
        const auth = getFirebaseAuth();
        const provider = new firebase.auth.GoogleAuthProvider();

        // 팝업으로 로그인
        const result = await auth.signInWithPopup(provider);
        const user = result.user;
        currentUserId = user.uid;

        console.log('✅ 구글 로그인 성공:', user.displayName, user.email);
        return user;
    } catch (error) {
        console.error('구글 로그인 실패:', error);
        throw error;
    }
}

// 인증 상태 변경 리스너
function onAuthStateChanged(callback) {
    const auth = getFirebaseAuth();
    return auth.onAuthStateChanged((user) => {
        if (user) {
            currentUserId = user.uid;
            console.log('사용자 인증 상태:', user.uid);
        } else {
            currentUserId = null;
            console.log('사용자 로그아웃 상태');
        }
        callback(user);
    });
}

// 현재 사용자 ID 가져오기
function getUserId() {
    return currentUserId;
}

// 로그아웃 (필요한 경우)
async function signOut() {
    try {
        const auth = getFirebaseAuth();
        await auth.signOut();
        currentUserId = null;
        console.log('✅ 로그아웃 성공');
    } catch (error) {
        console.error('로그아웃 실패:', error);
        throw error;
    }
}

// Global Exports
window.signInAnonymously = signInAnonymously;
window.signInWithGoogle = signInWithGoogle;
window.onAuthStateChanged = onAuthStateChanged;
window.getUserId = getUserId;
window.signOut = signOut;

// UI Helpers
window.handleGoogleLogin = async function () {
    try {
        await signInWithGoogle();
        if (window.closeLoginModal) window.closeLoginModal();
    } catch (e) {
        alert('로그인 실패: ' + e.message);
    }
};

window.handleLogout = async function () {
    try {
        await signOut();
        localStorage.removeItem('currentUser');
        location.reload();
    } catch (e) {
        console.error(e);
    }
};
