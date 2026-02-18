import { CATEGORY_CONFIG } from './utils.js';

const MOCK_DATA = [
    {
        id: 1705000000001,
        title: '베이킹소다로 주방 찌든때 제거하기',
        category: 'cleaning',
        url: 'https://example.com/cleaning-tip',
        thumb: 'https://images.unsplash.com/photo-1528740561666-dc24705f08a7?w=600&h=400&fit=crop', // Fixed URL
        height: 400,
        type: 'community',
        likes: 154,
        saved: false,
        tags: ['#cleaning', '#kitchen', '#homehack'],
        date: new Date().toISOString()
    },
    {
        id: 1705000000002,
        title: '좁은 방 넓어 보이는 가구 배치',
        category: 'interior',
        url: 'https://example.com/interior-tip',
        thumb: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&h=400&fit=crop', // Fixed URL
        height: 500,
        type: 'community',
        likes: 89,
        saved: true,
        tags: ['#interior', '#smallroom', '#furniture'],
        date: new Date().toISOString()
    },
    {
        id: 1705000000003,
        title: '10분 컷! 초간단 김치볶음밥',
        category: 'cooking',
        url: 'https://example.com/cooking-tip',
        thumb: 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=600&h=400&fit=crop', // Fixed URL
        height: 350,
        type: 'community',
        likes: 230,
        saved: false,
        tags: ['#cooking', '#recipe', '#quickmeal'],
        date: new Date().toISOString()
    }
];

export const state = {
    tips: [], // loadTips()에서 초기화됨
    view: 'my', // my, community, saved
    subView: 'categories', // categories | tipsList
    currentCategory: null,
    // 벤토 슬롯에 할당된 카테고리 (인덱스 = 슬롯 번호, 값 = 카테고리 id 또는 null)
    bentoSlots: loadBentoSlots(),
    openaiApiKey: '',
    geminiApiKey: '',
    activeService: null, // 'openai' | 'gemini' | null
    // 선택된 모델
    selectedTextModel: '',
    selectedImageModel: 'pollinations'
};

export function loadBentoSlots() {
    try {
        const saved = localStorage.getItem('bentoSlots');
        if (saved) {
            const parsed = JSON.parse(saved);
            // 8개 카테고리 슬롯만 (광고 슬롯 제외)
            if (parsed.length === 8) {
                // 유효하지 않은 카테고리 ID를 null로 치환 (마이그레이션)
                const customCategories = JSON.parse(localStorage.getItem('customCategories') || '[]');
                const allCategories = [...CATEGORY_CONFIG, ...customCategories];
                const validIds = allCategories.map(c => c.id);
                return parsed.map(id => {
                    if (id === null) return null;
                    if (validIds.includes(id)) return id;
                    // 이전 카테고리 ID의 경우 null로 초기화
                    return null;
                });
            }
        }
    } catch (e) {
        console.error('Failed to load bento slots:', e);
        localStorage.removeItem('bentoSlots');
    }
    // 기본값: 8개 카테고리 슬롯
    return [null, null, null, null, null, null, null, null];
}

export function saveBentoSlots() {
    localStorage.setItem('bentoSlots', JSON.stringify(state.bentoSlots));
}

export function loadTips() {
    const saved = localStorage.getItem('honeytips_data');
    if (saved) {
        state.tips = JSON.parse(saved);
        // [FIX] 기존 데이터에 height가 없거나 고정값일 수 있으므로 랜덤 높이 재할당 (핀터레스트 스타일)
        state.tips.forEach(tip => {
            if (!tip.height || tip.height === 400) { // 400은 이전 기본값
                tip.height = Math.floor(Math.random() * (600 - 300 + 1)) + 300;
            }
            // [FIX] 깨진 이미지 URL 교체
            const brokenUrls = [
                'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=600&h=400',
                'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=600&h=400',
                'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600&h=400'
            ];
            if (brokenUrls.includes(tip.thumb)) {
                if (tip.category === 'cleaning') tip.thumb = 'https://images.unsplash.com/photo-1528740561666-dc24705f08a7?w=600&h=400&fit=crop';
                else if (tip.category === 'interior') tip.thumb = 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&h=400&fit=crop';
                else if (tip.category === 'cooking') tip.thumb = 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=600&h=400&fit=crop';
            }
        });
    } else {
        state.tips = [...MOCK_DATA];
        // [FIX] 초기 데이터에도 랜덤 높이 적용
        state.tips.forEach(tip => {
            tip.height = Math.floor(Math.random() * (600 - 300 + 1)) + 300;
        });
    }
}

export function saveTips() {
    localStorage.setItem('honeytips_data', JSON.stringify(state.tips));
}

export function initApiKey() {
    state.openaiApiKey = localStorage.getItem('honeytip_openai_key') || '';
    state.geminiApiKey = localStorage.getItem('honeytip_gemini_key') || '';

    // Load active service
    const savedActiveService = localStorage.getItem('honeytip_active_service');
    if (savedActiveService) {
        state.activeService = savedActiveService;
    } else {
        // Auto-select if keys exist but no active service selected
        if (state.geminiApiKey) state.activeService = 'gemini';
        else if (state.openaiApiKey) state.activeService = 'openai';
    }
}

export function loadModelPreferences() {
    state.selectedTextModel = localStorage.getItem('selectedTextModel') || '';
    state.selectedImageModel = localStorage.getItem('selectedImageModel') || 'pollinations';
}

export function saveModelPreferences() {
    const textModel = document.getElementById('gemini-text-model')?.value;
    const imageModel = document.getElementById('gemini-image-model')?.value;

    if (textModel) {
        state.selectedTextModel = textModel;
        localStorage.setItem('selectedTextModel', textModel);
    }

    if (imageModel) {
        state.selectedImageModel = imageModel;
        localStorage.setItem('selectedImageModel', imageModel);
    }
}

export function setActiveService(service) {
    state.activeService = service;
    localStorage.setItem('honeytip_active_service', service);
    console.log('Active service switched to:', service);
}
