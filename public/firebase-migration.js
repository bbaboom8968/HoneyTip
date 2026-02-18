// ========== localStorage → Firebase 마이그레이션 ==========

let migrationCompleted = false;

// 마이그레이션 실행
async function migrateLocalStorageToFirebase() {
    try {
        // 이미 마이그레이션 했는지 확인
        const migrated = localStorage.getItem('honeytip_firebase_migrated');
        if (migrated === 'true') {
            console.log('✅ 이미 마이그레이션 완료됨');
            migrationCompleted = true;
            return { success: true, alreadyMigrated: true };
        }

        const userId = getUserId();
        if (!userId) {
            console.warn('사용자 미인증 - 마이그레이션 불가');
            return { success: false, error: '사용자 미인증' };
        }

        console.log('🔄 localStorage → Firebase 마이그레이션 시작...');

        let migratedCount = 0;
        const errors = [];

        // 1. 꿀팁 데이터 마이그레이션
        const tipsJson = localStorage.getItem('honeytip_tips');
        if (tipsJson) {
            try {
                const tips = JSON.parse(tipsJson);
                console.log(`📦 마이그레이션할 꿀팁: ${tips.length}개`);

                for (const tip of tips) {
                    try {
                        // 타입이 'my'인 것만 마이그레이션
                        if (tip.type === 'my') {
                            const tipData = {
                                ...tip,
                                isPublic: false, // 기존 꿀팁은 기본적으로 비공개
                                userId: userId
                            };
                            await saveTipToFirestore(tipData);
                            migratedCount++;
                        }
                    } catch (err) {
                        console.error(`꿀팁 ${tip.id} 마이그레이션 실패:`, err);
                        errors.push({ type: 'tip', id: tip.id, error: err.message });
                    }
                }
            } catch (err) {
                console.error('꿀팁 데이터 파싱 실패:', err);
                errors.push({ type: 'tips_parse', error: err.message });
            }
        }

        // 2. 벤토 슬롯 마이그레이션
        const bentoSlotsJson = localStorage.getItem('honeytip_bento_slots');
        if (bentoSlotsJson) {
            try {
                const bentoSlots = JSON.parse(bentoSlotsJson);
                await saveBentoSlotsToFirestore(bentoSlots);
                console.log('✅ 카테고리 슬롯 마이그레이션 완료');
            } catch (err) {
                console.error('카테고리 슬롯 마이그레이션 실패:', err);
                errors.push({ type: 'bento_slots', error: err.message });
            }
        }

        // 3. 커스텀 카테고리 마이그레이션
        const customCategoriesJson = localStorage.getItem('customCategories');
        if (customCategoriesJson) {
            try {
                const customCategories = JSON.parse(customCategoriesJson);
                if (customCategories.length > 0) {
                    await saveCustomCategoriesToFirestore(customCategories);
                    console.log(`✅ 커스텀 카테고리 ${customCategories.length}개 마이그레이션 완료`);
                }
            } catch (err) {
                console.error('커스텀 카테고리 마이그레이션 실패:', err);
                errors.push({ type: 'custom_categories', error: err.message });
            }
        }

        // 마이그레이션 완료 표시
        localStorage.setItem('honeytip_firebase_migrated', 'true');
        migrationCompleted = true;

        console.log(`✅ 마이그레이션 완료: ${migratedCount}개 꿀팁 이전`);

        return {
            success: true,
            migratedCount: migratedCount,
            errors: errors.length > 0 ? errors : null
        };

    } catch (error) {
        console.error('마이그레이션 실패:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

// 마이그레이션 결과를 사용자에게 알림
function showMigrationResult(result) {
    if (!result.success) {
        console.error('마이그레이션 실패:', result.error);
        return;
    }

    if (result.alreadyMigrated) {
        return; // 이미 마이그레이션 완료된 경우 알림 안 함
    }

    if (result.migratedCount > 0) {
        const message = `🎉 기존 데이터 ${result.migratedCount}개를 클라우드로 이전했습니다!\n\n이제 여러 기기에서 동일한 꿀팁을 볼 수 있습니다.`;

        // 사용자 친화적인 알림
        setTimeout(() => {
            if (confirm(message + '\n\n확인을 누르면 계속 진행합니다.')) {
                console.log('마이그레이션 확인 완료');
            }
        }, 1000);
    } else {
        console.log('✅ 마이그레이션 완료 (이전할 데이터 없음)');
    }
}
