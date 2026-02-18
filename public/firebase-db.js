// ========== Firestore Database Functions ==========
// 꿀팁 저장, 로드, 실시간 동기화 함수

// ========== 꿀팁 CRUD ==========

// 새 꿀팁 저장
async function saveTipToFirestore(tip) {
    try {
        const db = getFirebaseDb();
        const userId = getUserId();

        if (!userId) {
            throw new Error('사용자 인증이 필요합니다.');
        }

        // tips 컬렉션에 문서 추가
        const tipData = {
            ...tip,
            userId: userId,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        // 문서 ID로 tip.id 사용
        await db.collection('tips').doc(String(tip.id)).set(tipData);

        console.log('✅ 꿀팁 저장 성공:', tip.id);
        return tip.id;
    } catch (error) {
        console.error('꿀팁 저장 실패:', error);
        throw error;
    }
}

// 사용자의 모든 꿀팁 로드 (내 꿀팁)
async function loadMyTipsFromFirestore() {
    try {
        const db = getFirebaseDb();
        const userId = getUserId();

        if (!userId) {
            console.warn('사용자 미인증 상태 - 빈 배열 반환');
            return [];
        }

        const snapshot = await db.collection('tips')
            .where('userId', '==', userId)
            .orderBy('createdAt', 'desc')
            .get();

        const tips = [];
        snapshot.forEach((doc) => {
            const data = doc.data();
            tips.push({
                ...data,
                id: parseInt(doc.id) || doc.id,
                date: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
            });
        });

        console.log(`✅ 내 꿀팁 ${tips.length}개 로드 성공`);
        return tips;
    } catch (error) {
        console.error('내 꿀팁 로드 실패:', error);
        return [];
    }
}

// 커뮤니티 꿀팁 로드 (공개된 꿀팁들)
async function loadCommunityTipsFromFirestore() {
    try {
        const db = getFirebaseDb();

        const snapshot = await db.collection('tips')
            .where('isPublic', '==', true)
            .orderBy('createdAt', 'desc')
            .limit(50) // 최근 50개만 로드
            .get();

        const tips = [];
        snapshot.forEach((doc) => {
            const data = doc.data();
            tips.push({
                ...data,
                id: parseInt(doc.id) || doc.id,
                type: 'community',
                date: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
            });
        });

        console.log(`✅ 커뮤니티 꿀팁 ${tips.length}개 로드 성공`);
        return tips;
    } catch (error) {
        console.error('커뮤니티 꿀팁 로드 실패:', error);
        return [];
    }
}

// 꿀팁 공개/비공개 토글
async function toggleTipVisibility(tipId, isPublic) {
    try {
        const db = getFirebaseDb();
        const userId = getUserId();

        if (!userId) {
            throw new Error('사용자 인증이 필요합니다.');
        }

        // 해당 꿀팁이 현재 사용자의 것인지 확인
        const tipRef = db.collection('tips').doc(String(tipId));
        const tipDoc = await tipRef.get();

        if (!tipDoc.exists) {
            throw new Error('꿀팁을 찾을 수 없습니다.');
        }

        if (tipDoc.data().userId !== userId) {
            throw new Error('권한이 없습니다.');
        }

        // 공개 상태 업데이트
        await tipRef.update({
            isPublic: isPublic,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        console.log(`✅ 꿀팁 공개 상태 변경: ${tipId} -> ${isPublic ? '공개' : '비공개'}`);
        return true;
    } catch (error) {
        console.error('공개 상태 변경 실패:', error);
        throw error;
    }
}

// 꿀팁 삭제
async function deleteTipFromFirestore(tipId) {
    try {
        const db = getFirebaseDb();
        const userId = getUserId();

        if (!userId) {
            throw new Error('사용자 인증이 필요합니다.');
        }

        const tipRef = db.collection('tips').doc(String(tipId));
        const tipDoc = await tipRef.get();

        if (!tipDoc.exists) {
            throw new Error('꿀팁을 찾을 수 없습니다.');
        }

        if (tipDoc.data().userId !== userId) {
            throw new Error('권한이 없습니다.');
        }

        await tipRef.delete();
        console.log('✅ 꿀팁 삭제 성공:', tipId);
        return true;
    } catch (error) {
        console.error('꿀팁 삭제 실패:', error);
        throw error;
    }
}

// ========== 실시간 동기화 ==========

// 내 꿀팁 실시간 리스너
function subscribeToMyTips(callback) {
    const db = getFirebaseDb();
    const userId = getUserId();

    if (!userId) {
        console.warn('사용자 미인증 - 실시간 동기화 불가');
        return () => { }; // 빈 unsubscribe 함수 반환
    }

    const unsubscribe = db.collection('tips')
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .onSnapshot((snapshot) => {
            const tips = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                tips.push({
                    ...data,
                    id: parseInt(doc.id) || doc.id,
                    date: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
                });
            });

            console.log(`🔄 실시간 업데이트: 내 꿀팁 ${tips.length}개`);
            callback(tips);
        }, (error) => {
            console.error('실시간 동기화 오류:', error);
        });

    return unsubscribe;
}

// 커뮤니티 꿀팁 실시간 리스너
function subscribeToCommunityTips(callback) {
    const db = getFirebaseDb();

    const unsubscribe = db.collection('tips')
        .where('isPublic', '==', true)
        .orderBy('createdAt', 'desc')
        .limit(50)
        .onSnapshot((snapshot) => {
            const tips = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                tips.push({
                    ...data,
                    id: parseInt(doc.id) || doc.id,
                    type: 'community',
                    date: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
                });
            });

            console.log(`🔄 실시간 업데이트: 커뮤니티 꿀팁 ${tips.length}개`);
            callback(tips);
        }, (error) => {
            console.error('실시간 동기화 오류:', error);
        });

    return unsubscribe;
}

// ========== 카테고리 및 설정 저장 ==========

// 사용자 카테고리 슬롯 저장
async function saveBentoSlotsToFirestore(bentoSlots) {
    try {
        const db = getFirebaseDb();
        const userId = getUserId();

        if (!userId) {
            throw new Error('사용자 인증이 필요합니다.');
        }

        await db.collection('users').doc(userId).set({
            bentoSlots: bentoSlots,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        console.log('✅ 카테고리 슬롯 저장 성공');
        return true;
    } catch (error) {
        console.error('카테고리 슬롯 저장 실패:', error);
        throw error;
    }
}

// 사용자 카테고리 슬롯 로드
async function loadBentoSlotsFromFirestore() {
    try {
        const db = getFirebaseDb();
        const userId = getUserId();

        if (!userId) {
            console.warn('사용자 미인증 - 기본 슬롯 반환');
            return null;
        }

        const doc = await db.collection('users').doc(userId).get();

        if (doc.exists && doc.data().bentoSlots) {
            console.log('✅ 카테고리 슬롯 로드 성공');
            return doc.data().bentoSlots;
        }

        return null;
    } catch (error) {
        console.error('카테고리 슬롯 로드 실패:', error);
        return null;
    }
}

// 커스텀 카테고리 저장
async function saveCustomCategoriesToFirestore(customCategories) {
    try {
        const db = getFirebaseDb();
        const userId = getUserId();

        if (!userId) {
            throw new Error('사용자 인증이 필요합니다.');
        }

        await db.collection('users').doc(userId).set({
            customCategories: customCategories,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        console.log('✅ 커스텀 카테고리 저장 성공');
        return true;
    } catch (error) {
        console.error('커스텀 카테고리 저장 실패:', error);
        throw error;
    }
}

// 커스텀 카테고리 로드
async function loadCustomCategoriesFromFirestore() {
    try {
        const db = getFirebaseDb();
        const userId = getUserId();

        if (!userId) {
            console.warn('사용자 미인증 - 빈 배열 반환');
            return [];
        }

        const doc = await db.collection('users').doc(userId).get();

        if (doc.exists && doc.data().customCategories) {
            console.log('✅ 커스텀 카테고리 로드 성공');
            return doc.data().customCategories;
        }

        return [];
    } catch (error) {
        console.error('커스텀 카테고리 로드 실패:', error);
        return [];
    }
}
// ========== 데이터 동기화 (로그인 시) ==========

async function syncDataOnLogin(userId) {
    console.log('🔄 데이터 동기화 시작:', userId);
    const db = getFirebaseDb();

    try {
        // 1. 로컬 데이터 로드
        const localTips = JSON.parse(localStorage.getItem('honeytips_data') || '[]');
        const localCustomCategories = JSON.parse(localStorage.getItem('customCategories') || '[]');
        const localBentoSlots = JSON.parse(localStorage.getItem('bentoSlots') || '[]');

        // 2. 리모트 데이터 로드
        const remoteTips = await loadMyTipsFromFirestore();
        const remoteCustomCategories = await loadCustomCategoriesFromFirestore();
        const remoteBentoSlots = await loadBentoSlotsFromFirestore();

        // 3. 꿀팁 병합 (ID 기준 중복 제거, 리모트 우선)
        const mergedTipsMap = new Map();

        // 리모트 팁 먼저 추가
        remoteTips.forEach(tip => mergedTipsMap.set(String(tip.id), tip));

        // 로컬 팁 병합 (없는 경우만 추가, 또는 로컬에서 새로 생성된 것)
        // 로컬 팁 중 리모트에 없는 것은 업로드 대상
        const tipsToUpload = [];

        for (const tip of localTips) {
            const tipId = String(tip.id);
            if (!mergedTipsMap.has(tipId)) {
                // 리모트에 없음 -> 업로드 필요
                // 단, 커뮤니티 팁은 제외 (내 팁만)
                if (tip.type === 'my') {
                    mergedTipsMap.set(tipId, tip);
                    tipsToUpload.push(tip);
                }
            }
        }

        // 새 로컬 팁 업로드
        if (tipsToUpload.length > 0) {
            console.log(`📤 로컬 팁 ${tipsToUpload.length}개 업로드 중...`);
            await Promise.all(tipsToUpload.map(tip => saveTipToFirestore(tip)));
        }

        // 최종 병합된 팁 리스트
        const finalTips = Array.from(mergedTipsMap.values());

        // 4. 커스텀 카테고리 병합
        const mergedCategoriesMap = new Map();
        remoteCustomCategories.forEach(cat => mergedCategoriesMap.set(cat.id, cat));

        let categoriesChanged = false;
        localCustomCategories.forEach(cat => {
            if (!mergedCategoriesMap.has(cat.id)) {
                mergedCategoriesMap.set(cat.id, cat);
                categoriesChanged = true;
            }
        });

        const finalCustomCategories = Array.from(mergedCategoriesMap.values());

        if (categoriesChanged) {
            console.log('📤 커스텀 카테고리 동기화 중...');
            await saveCustomCategoriesToFirestore(finalCustomCategories);
        }

        // 5. 벤토 슬롯 병합 (리모트가 있으면 리모트 우선, 없으면 로컬 업로드)
        let finalBentoSlots = remoteBentoSlots;
        if (!finalBentoSlots) {
            // 리모트에 슬롯 정보가 없으면 로컬 정보 업로드
            if (localBentoSlots.length > 0) {
                console.log('📤 벤토 슬롯 설정 업로드 중...');
                await saveBentoSlotsToFirestore(localBentoSlots);
                finalBentoSlots = localBentoSlots;
            } else {
                finalBentoSlots = [null, null, null, null, null, null, null, null];
            }
        }

        // 6. 로컬 스토리지 업데이트
        localStorage.setItem('honeytips_data', JSON.stringify(finalTips));
        localStorage.setItem('customCategories', JSON.stringify(finalCustomCategories));
        localStorage.setItem('bentoSlots', JSON.stringify(finalBentoSlots));

        console.log('✅ 데이터 동기화 완료');
        return {
            tips: finalTips,
            customCategories: finalCustomCategories,
            bentoSlots: finalBentoSlots
        };

    } catch (error) {
        console.error('데이터 동기화 실패:', error);
        throw error;
    }
}
