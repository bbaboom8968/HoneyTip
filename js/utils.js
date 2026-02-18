// ========== 카테고리 설정 (20-40대 타겟) ==========
// [FIX] TossFace 스타일 적용을 위해 이모지로 롤백
export const CATEGORY_CONFIG = [
    { id: 'cleaning', name: '살림/정리', icon: '🧹', desc: '청소, 정리정돈, 수납 팁', image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=600&h=400' },
    { id: 'interior', name: '인테리어', icon: '🪴', desc: '꾸미기, 가구배치, 식물', image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=600&h=400' },
    { id: 'cooking', name: '요리', icon: '🍳', desc: '간편 요리, 밀키트, 레시피', image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600&h=400' },
    { id: 'finance', name: '재테크', icon: '💸', desc: '저축, 투자, 지출관리', image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=600&h=400' },
    { id: 'shopping', name: '쇼핑/할인', icon: '🛒', desc: '특가, 쿠폰, 핫딜 정보', image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&h=400' },
    { id: 'health', name: '건강/운동', icon: '💪', desc: '홈트, 다이어트, 건강관리', image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600&h=400' },
    { id: 'beauty', name: '뷰티/패션', icon: '💄', desc: '스킨케어, 메이크업, 코디', image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&h=400' },
    { id: 'travel', name: '여행', icon: '✈️', desc: '국내/해외 여행 꿀팁', image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&h=400' },
    { id: 'car', name: '자동차', icon: '🚗', desc: '내차 관리, 운전 팁', image: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=600&h=400' },
    { id: 'app', name: '앱/IT', icon: '📱', desc: '유용한 앱, 스마트폰 팁', image: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=600&h=400' },
    { id: 'productivity', name: '생산성', icon: '⚡', desc: '시간관리, 자기계발', image: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=600&h=400' },
    { id: 'culture', name: '문화/취미', icon: '🎬', desc: '영화, 책, 전시 추천', image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&h=400' },
];

// 벤토 그리드 슬롯 레이아웃 (8개 카테고리 슬롯 + 1개 광고 배너)
// 그리드 4열 기준, dense 옵션으로 빈 공간 자동 채움
export const BENTO_LAYOUT = [
    { size: 'large', type: 'category' },     // 0: 2x2 (큰 정사각형)
    { size: 'tall', type: 'category' },      // 1: 1x2 (세로로 긴)
    { size: 'wide', type: 'category' },      // 2: 2x1 (가로로 긴)
    { size: 'normal', type: 'category' },    // 3: 1x1
    { size: 'normal', type: 'category' },    // 4: 1x1
    { size: 'tall', type: 'category' },      // 5: 1x2
    { size: 'wide', type: 'ad' },            // 6: 2x1 (광고 배너)
    { size: 'normal', type: 'category' },    // 7: 1x1
    { size: 'normal', type: 'category' },    // 8: 1x1
];

// 모든 카테고리 가져오기 (기본 + 커스텀)
export function getAllCategories() {
    try {
        const customCategories = JSON.parse(localStorage.getItem('customCategories') || '[]');
        return [...CATEGORY_CONFIG, ...customCategories];
    } catch (e) {
        console.error('Failed to load custom categories:', e);
        localStorage.removeItem('customCategories');
        return [...CATEGORY_CONFIG];
    }
}

export function getCategoryName(categoryId) {
    const allCategories = getAllCategories();
    const cat = allCategories.find(c => c.id === categoryId);
    return cat ? cat.name : categoryId;
}
