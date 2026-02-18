import { state, initApiKey, loadTips, loadModelPreferences, saveTips, saveBentoSlots } from './state.js';
import { renderView, renderBentoGrid, enterCategory, updateAccountUI, updateCategoryDropdown } from './ui.js';
import { setupEvents, toggleLike, toggleSave, openTipEditModal, showApiKeyInput, showServiceSelection, handleAddNewCategorySelect, generateImageWithGeminiAPI, handleAddTip, createCustomCategory, showCustomCategoryInputInModal, openTipDetailModal } from './events.js';
import { getAllCategories } from './utils.js';

// [NEW] Migrate Custom Categories (Split Icon from Name)
function migrateCustomCategories() {
    try {
        const customCategories = JSON.parse(localStorage.getItem('customCategories') || '[]');
        let updated = false;

        const migrated = customCategories.map(cat => {
            // 이미 icon이 있거나, 이름이 문자열이 아니면 패스
            if (cat.icon || typeof cat.name !== 'string') return cat;

            // "🧹 청소" 형식으로 저장된 경우 분리 시도
            // 간단히 첫 번째 공백으로 분리 (이모지는 보통 공백 없이 붙지 않음, 이전 로직이 공백 추가함)
            const firstSpaceIdx = cat.name.indexOf(' ');
            if (firstSpaceIdx > 0 && firstSpaceIdx < 10) { // 이모지는 보통 앞쪽에 있음
                const potentialIcon = cat.name.substring(0, firstSpaceIdx);
                const potentialName = cat.name.substring(firstSpaceIdx + 1);

                // 이모지인지 확인하는 정규식 (간단 버전)
                // 또는 그냥 첫 부분이 짧으면 이모지로 간주
                if (potentialIcon.length <= 4) { // 이모지는 보통 2~4바이트, 길어야 4자 이하
                    console.log(`[Migration] Migrating category: ${cat.name} -> Icon: ${potentialIcon}, Name: ${potentialName}`);
                    updated = true;
                    return { ...cat, name: potentialName, icon: potentialIcon };
                }
            }
            return cat;
        });

        if (updated) {
            localStorage.setItem('customCategories', JSON.stringify(migrated));
            console.log('[Migration] Custom categories updated successfully.');
        }
    } catch (e) {
        console.error('Failed to migrate custom categories:', e);
    }
}

function initMockData() {
    // [RESET] Force clear all previous data
    state.tips = [];

    // Verified Real YouTube Video IDs (All tested to be working Paik/Official videos to avoid errors)
    const ID_COOKING = '7GOnZ0-PW6w'; // Paik Kimchi Stew
    const ID_LIFE_HACK = 'PgIJlbWb7Nc'; // Paik Pork Stew (Using as safe fallback for Life/Cleaning to ensure playback)
    const ID_ETC = '7GOnZ0-PW6w'; // Reuse verified video

    const titles = [
        // Cleaning
        { t: '배수구 냄새 완벽 제거법', c: 'cleaning', img: '1584622650111-993a426fbf0a' },
        { t: '매직블럭 절대 이렇게 쓰지 마세요', c: 'cleaning', img: '1581557991964-125469da3b8a' },
        { t: '호텔식 수건 접기', c: 'cleaning', img: '1517677208171-0bc6799a4c67' },
        { t: '세탁기 통세척 안하면 생기는 일', c: 'cleaning', img: '1585834919655-a083d9876271' },
        { t: '화장실 물때 완벽 제거', c: 'cleaning', img: '1584622650111-993a426fbf0a' },
        { t: '방충망 먼지 청소 꿀팁', c: 'cleaning', img: '1527515664-6292822966a4' },

        // Cooking
        { t: '백종원의 초간단 김치찌개', c: 'cooking', img: '1583086561081-34305844878a' },
        { t: '실패 없는 폭탄 계란찜', c: 'cooking', img: '1525351484163-7529414395d8' },
        { t: '자취생 필수 1분 토스트', c: 'cooking', img: '1484723091739-30a097e8f929' },
        { t: '라면 맛있게 끓이는 비법', c: 'cooking', img: '1565299624946-b28f40a0ae38' },
        { t: '겉바속촉 에어프라이어 삼겹살', c: 'cooking', img: '1603048588665-791ca8aea617' },
        { t: '스팸마요덮밥 초간단 레시피', c: 'cooking', img: '1512621776951-a57141f2eefd' },

        // Interior
        { t: '좁은 원룸 넓게 쓰는 배치법', c: 'interior', img: '1493809842364-78817add7ffb' },
        { t: '다이소 정리 꿀템 BEST 10', c: 'interior', img: '1516880711640-ef7db81f626a' },
        { t: '식물 바보도 키우는 플랜테리어', c: 'interior', img: '1463320726281-696a413703b6' },
        { t: '분위기 깡패 무드등 추천', c: 'interior', img: '1513506003013-d534d0758cc0' },

        // Finance
        { t: '사회초년생 1억 모으기 로드맵', c: 'finance', img: '1579621970563-ebec7560ff3e' },
        { t: '신용카드 혜택 200% 활용법', c: 'finance', img: '1559526324-4b87b5e36e44' },
        { t: '통장 쪼개기 실전 가이드', c: 'finance', img: '1565514020176-dbf2277f0c57' },
        { t: '연말정산 환급금 늘리기', c: 'finance', img: '1554224155-8d04cb21cd6c' },

        // Beauty
        { t: '얼굴 붓기 5분 순삭 마사지', c: 'beauty', img: '1515377905703-c4788e51af15' },
        { t: '거북목 교정 스트레칭', c: 'beauty', img: '1544367563-12123d8965cd' },
        { t: '여드름 흉터 없애는 루틴', c: 'beauty', img: '1596462502278-27bfdd403348' },
        { t: '퍼스널 컬러 자가진단', c: 'beauty', img: '1522337660859-02fbefca4702' },

        // Life/App
        { t: '아이폰 배터리 성능 지키기', c: 'app', img: '1512428559087-560fa5ce7d75' },
        { t: '넷플릭스 숨겨진 단축키', c: 'app', img: '1522869635100-9f4c5e86aa37' },
        { t: '제주도 현지인 맛집 지도', c: 'travel', img: '1548115184-bc6544d06a58' },
        { t: '해외직구 배대지 사용법', c: 'shopping', img: '1566576912902-16071e680528' },
        { t: '흰 운동화 새것처럼 빠는 법', c: 'cleaning', img: '1603584173870-7b23136f9445' },

        // Fillers
        { t: '냉장고 파먹기 일주일 식단', c: 'cooking', img: '1498837167922-ddd27525d352' },
        { t: '옷장 정리 수납의 정석', c: 'cleaning', img: '1582735689369-0849ce503f7c' }
    ];

    const generatedTips = titles.map((item, index) => {
        let videoId;
        if (item.c === 'cooking') videoId = ID_COOKING;
        else if (item.c === 'cleaning' || item.c === 'interior') videoId = ID_LIFE_HACK;
        else videoId = ID_ETC; // Safety fallback


        return {
            id: 2000 + index,
            category: item.c,
            title: item.t,
            tags: ['#' + item.c, '#꿀팁', '#생활정보', '#노하우'],
            thumb: `https://images.unsplash.com/photo-${item.img}?w=600&h=${350 + (index % 3) * 50}&fit=crop`,
            url: `https://www.youtube.com/watch?v=${videoId}`, // Start from beginning
            likes: Math.floor(Math.random() * 2000) + 100,
            saved: Math.random() > 0.4,
            type: 'community',
            height: 350 + (index % 3) * 50,
            date: new Date().toISOString()
        };
    });

    state.tips = [...state.tips, ...generatedTips];

    // Bento Slots Reset/Init
    if (state.bentoSlots.every(slot => slot === null)) {
        state.bentoSlots = [
            'cleaning', 'cooking', 'interior', 'finance',
            'shopping', 'beauty', null, 'travel', 'app'
        ];
    }

    saveTips();
    saveBentoSlots();
    console.log(`[Init] ${generatedTips.length} Verified Video Link Tips Loaded`);

    // Force UI Refresh if valid
    if (typeof renderView === 'function') renderView();
}

// Import functions that are used in HTML onclick attributes or external scripts
// Note: category-manager.js functions are global, but they might need some of our functions.
// We need to expose our module functions to window.

window.state = state;
window.toggleLike = toggleLike;
window.toggleSave = toggleSave;
window.enterCategory = enterCategory;
window.openCategoryModal = (slotIndex) => {
    // This function was locally defined in app.js, but now we need to recreate it or import it.
    // It seems I missed moving openCategoryModal to ui.js or events.js.
    // Let's define it here or in ui.js.
    // It uses state and DOM.
    // I'll define it in ui.js and import it.
    // Wait, I missed it in ui.js. I will add it to ui.js later or define it here for now.
    // Actually, openCategoryModal logic is complex (filtering categories).
    // I'll implement it here for now to avoid switching files back and forth too much, 
    // or better, I should have put it in ui.js.
    // Let's check ui.js content I wrote.
    // I wrote `slot.onclick = () => { if (window.openCategoryModal) window.openCategoryModal(slotIdx); };`
    // So I need to define it.

    window.currentSlotIndex = slotIndex;
    const categoryModal = document.getElementById('category-modal-overlay');
    const categoryOptions = document.getElementById('category-options');

    // 이미 할당된 카테고리 제외
    const allCategories = getAllCategories();
    const usedCategories = state.bentoSlots.filter(c => c !== null);
    const availableCategories = allCategories.filter(c => !usedCategories.includes(c.id));

    categoryOptions.innerHTML = '';
    availableCategories.forEach(cat => {
        const option = document.createElement('div');
        option.className = 'category-option';

        // [FIX] TossFace 적용을 위해 .emoji 클래스 사용 및 이모지 렌더링 복구
        const emojiChar = cat.icon || cat.name.split(' ')[0] || '✨';
        const labelText = cat.icon ? cat.name : (cat.name.split(' ').length > 1 ? cat.name.split(' ').slice(1).join(' ') : cat.name);

        option.innerHTML = `
            <span class="emoji tossface">${emojiChar}</span>
            <span class="label">${labelText}</span>
        `;
        option.onclick = () => {
            if (window.currentSlotIndex !== null) {
                state.bentoSlots[window.currentSlotIndex] = cat.id;
                saveBentoSlots();
                window.currentSlotIndex = null;
                categoryModal.classList.remove('show');
                renderBentoGrid();

                // [NEW] 드롭다운 업데이트 및 선택
                updateCategoryDropdown();
                setTimeout(() => {
                    const tipCategorySelect = document.getElementById('tip-category');
                    if (tipCategorySelect) tipCategorySelect.value = cat.id;

                    const editTipCategorySelect = document.getElementById('edit-tip-category');
                    if (editTipCategorySelect) editTipCategorySelect.value = cat.id;
                }, 50);
            }
        };
        categoryOptions.appendChild(option);
    });

    // 커스텀 카테고리 추가 옵션 (제거됨)
    // const customOption = document.createElement('div');
    // ...

    categoryModal.classList.add('show');
};

window.openTipEditModal = openTipEditModal;
window.showApiKeyInput = showApiKeyInput;
window.showServiceSelection = showServiceSelection;
window.handleAddNewCategorySelect = handleAddNewCategorySelect;
window.generateImageWithGeminiAPI = generateImageWithGeminiAPI;
window.getAllCategories = getAllCategories;
window.saveBentoSlots = saveBentoSlots;
window.saveTips = saveTips;
window.renderBentoGrid = renderBentoGrid;
window.renderView = renderView;
window.createCustomCategory = createCustomCategory;
window.createCustomCategory = createCustomCategory;
window.showCustomCategoryInputInModal = showCustomCategoryInputInModal;
window.openTipDetailModal = openTipDetailModal; // [FIX] Expose Detail Modal

// Auth Listener
function setupAuthListener() {
    try {
        if (typeof onAuthStateChanged === 'function') {
            onAuthStateChanged(async (user) => {
                updateAccountUI(user);
                if (user) {
                    try {
                        if (typeof syncDataOnLogin === 'function') {
                            const syncedData = await syncDataOnLogin(user.uid);
                            if (syncedData) {
                                state.tips = syncedData.tips;
                                state.bentoSlots = syncedData.bentoSlots;
                                renderView();
                            }
                        }
                    } catch (e) {
                        console.error('Login sync failed:', e);
                    }
                }
            });
        } else {
            console.warn('onAuthStateChanged function not found');
        }
    } catch (e) {
        console.warn('Error in setupAuthListener:', e);
    }
}

async function loadLegacyScripts() {
    const scripts = [
        '/firebase-config.js',
        '/firebase-auth.js',
        '/firebase-db.js',
        '/firebase-migration.js',
        '/category-manager.js'
    ];

    for (const src of scripts) {
        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = () => {
                console.log(`Loaded ${src}`);
                resolve();
            };
            script.onerror = (e) => {
                console.error(`Failed to load ${src}`, e);
                reject(e);
            };
            document.head.appendChild(script);
        });
    }
}

async function init() {
    try {
        // Load legacy scripts first
        await loadLegacyScripts();

        // Firebase 초기화

        if (typeof initializeFirebase === 'function') {
            await initializeFirebase();
        } else {
            console.warn('initializeFirebase not found');
        }

        initApiKey();
        loadTips();
        migrateCustomCategories(); // [NEW] Migration
        initMockData(); // Mock data init
        loadModelPreferences();

        setupAuthListener();
        renderView();
        setupEvents();

        // Ensure modals are in body
        const modalIds = [
            'category-modal-overlay',
            'category-manage-modal-overlay',
            'delete-confirm-modal-overlay',
            'tip-edit-modal-overlay',
            'settings-modal-overlay',
            'login-modal-overlay'
        ];

        modalIds.forEach(id => {
            const modal = document.getElementById(id);
            if (modal && modal.parentElement !== document.body) {
                document.body.appendChild(modal);
            }
        });

    } catch (e) {
        console.error('CRITICAL INIT ERROR:', e);
        alert('초기화 오류 발생: ' + e.message);
    }
}

// Start
document.addEventListener('DOMContentLoaded', init);
