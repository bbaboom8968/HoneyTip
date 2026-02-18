// ========== Firebase Configuration ==========
// Firebase SDK v9+ (CDN 방식 - compat)

// Firebase 설정 정보 (Firebase Console에서 가져온 실제 값)
const firebaseConfig = {
    apiKey: "AIzaSyBiOVeiflkKiJMnQIpqR-0MPlbb4uKrEBU",
    authDomain: "app-honeytip.firebaseapp.com",
    projectId: "app-honeytip",
    storageBucket: "app-honeytip.firebasestorage.app",
    messagingSenderId: "135992911148",
    appId: "1:135992911148:web:d07446dabf206e300bf889"
};

// Firebase 앱 초기화 (전역 변수)
let app;
let auth;
let db;

// Firebase 초기화 함수
async function initializeFirebase() {
    try {
        // Firebase SDK 동적 로드 (CDN 방식)
        if (typeof firebase === 'undefined') {
            console.error('Firebase SDK가 로드되지 않았습니다. index.html에 Firebase CDN을 추가해주세요.');
            return false;
        }

        // Firebase 앱 초기화
        app = firebase.initializeApp(firebaseConfig);

        // Auth 초기화
        auth = firebase.auth();

        // Firestore 초기화
        db = firebase.firestore();

        // 오프라인 지속성 활성화
        // await db.enablePersistence({ synchronizeTabs: true });

        console.log('✅ Firebase 초기화 성공');
        return true;
    } catch (error) {
        console.error('Firebase 초기화 실패:', error);
        // 지속성 활성화 실패는 무시 (이미 활성화된 경우)
        if (error.code !== 'failed-precondition' && error.code !== 'unimplemented') {
            throw error;
        }
        return true;
    }
}

// 현재 사용자 가져오기
function getCurrentUser() {
    return auth?.currentUser;
}

// Firebase App 인스턴스 내보내기
function getFirebaseApp() {
    return app;
}

function getFirebaseAuth() {
    return auth;
}

function getFirebaseDb() {
    return db;
}
