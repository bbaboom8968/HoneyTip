import { state, saveBentoSlots } from './state.js';
import { BENTO_LAYOUT, getAllCategories, getCategoryName } from './utils.js';

// ========== DOM Elements ==========
const gridContainer = document.getElementById('masonry-grid');
const bentoGrid = document.getElementById('bento-grid');
const categoryHeader = document.getElementById('category-header');
const categoryTitle = document.getElementById('current-category-title');
const featuredSection = document.getElementById('featured-section');
const viewBtns = document.querySelectorAll('.switch-btn');
const activePill = document.querySelector('.active-pill');

// ========== Masonry Layout Engine ==========
export class MasonryGrid {
    constructor(container, items) {
        this.container = container;
        // [FIX] 컨테이너에 relative 포지션 강제 설정 (자식 absolute 배치를 위해 필수)
        this.container.style.position = 'relative';
        this.items = items;
        this.columns = 4;
        this.gap = 16;
        this.init();
    }

    init() {
        window.addEventListener('resize', () => {
            this.resize();
            updatePillPosition();
        });
        this.render();
    }

    getColumns() {
        const containerWidth = this.container.offsetWidth || window.innerWidth;
        const minColWidth = 160;
        const cols = Math.floor((containerWidth + this.gap) / (minColWidth + this.gap));
        return Math.max(1, cols);
    }

    resize() { this.layout(); }

    render() {
        this.container.innerHTML = '';
        this.items.forEach(item => {
            const el = document.createElement('div');
            el.className = 'masonry-item';
            el.dataset.aspect = item.height / 600;
            // [FIX] box-sizing 명시적 설정
            el.style.boxSizing = 'border-box';
            // [NEW] Redesigned Slot HTML
            el.innerHTML = `
                <div class="thumb-container" style="width: 100%; position: relative; overflow: hidden;">
                    <img src="${item.thumb}" class="tip-thumb" style="width: 100%; height: 100%; object-fit: cover; display: block;" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=600&h=400';">
                    <!-- Category Badge on Image (Top-Left) -->
                    <span class="category-badge-overlay" style="position: absolute; top: 12px; left: 12px; background: rgba(0,0,0,0.6); color: white; padding: 4px 10px; border-radius: 12px; font-size: 0.75rem; font-weight: 600; backdrop-filter: blur(4px);">
                        ${getCategoryName(item.category)}
                    </span>
                    <!-- Saved Indicator (Top-Right) -->
                    ${item.saved ? `<span style="position: absolute; top: 12px; right: 12px; color: #FFB300; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));"><i class="ph-fill ph-bookmark-simple" style="font-size: 1.2rem;"></i></span>` : ''}
                </div>
                <div class="tip-content" style="padding: 1rem; display: flex; flex-direction: column; justify-content: flex-end; height: 100%;">
                    <h3 style="margin: 0; font-size: 1rem; font-weight: 600; line-height: 1.4; color: #333; margin-bottom: 0.5rem;">${item.title}</h3>
                    <div class="meta-row" style="display: flex; align-items: center; gap: 8px; font-size: 0.85rem; color: #888;">
                        <span style="display: flex; align-items: center; gap: 4px;">
                            <i class="${item.liked ? 'ph-fill' : 'ph-bold'} ph-heart" style="color: ${item.liked ? '#ff4b4b' : '#888'};"></i>
                            ${item.likes || 0}
                        </span>
                    </div>
                </div>
            `;
            // Actions removed from grid view
            // const likeBtn = el.querySelector('.action-btn.like');
            // const saveBtn = el.querySelector('.action-btn.save');

            // [NEW] 배경색 추가 및 클릭 시 링크 이동
            el.style.backgroundColor = '#fff';
            el.style.borderRadius = '16px';
            el.style.overflow = 'hidden'; // 라운드 처리 적용
            el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
            el.style.cursor = 'pointer';

            // [FIX] 초기 렌더링 시 깜빡임(FOUC) 방지 및 날아오는 애니메이션 제거
            el.style.position = 'absolute';
            el.style.top = '0';
            el.style.left = '0';
            el.style.opacity = '0';
            el.style.transition = 'opacity 0.3s ease, transform 0.2s ease, box-shadow 0.2s ease'; // 호버 효과를 위한 transition

            // [NEW] 호버 효과 추가
            el.addEventListener('mouseenter', () => {
                el.style.transform = 'translateY(-5px)';
                el.style.boxShadow = '0 12px 20px rgba(0,0,0,0.1)';
                el.style.zIndex = '10'; // 호버 시 위로 올라오게
            });
            el.addEventListener('mouseleave', () => {
                el.style.transform = 'translateY(0)';
                el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
                el.style.zIndex = '1';
            });

            // [FIX] Click Behavior Update (Pinterest Style)
            el.addEventListener('click', () => {
                console.log('[DEBUG] Grid item clicked:', item.id);
                console.log('[DEBUG] openTipDetailModal exists:', !!window.openTipDetailModal);

                // All items now open the enhanced Detail Modal
                if (window.openTipDetailModal) {
                    try {
                        window.openTipDetailModal(item.id);
                    } catch (e) {
                        console.error('[DEBUG] Error opening modal:', e);
                        alert('상세보기를 여는 중 오류가 발생했습니다: ' + e.message);
                    }
                } else {
                    console.error('[DEBUG] window.openTipDetailModal is undefined!');
                    // Fallback
                    if (item.url) window.open(item.url, '_blank');
                }
            });

            this.container.appendChild(el);
            item.el = el;
        });
        // [FIX] 레이아웃 계산 지연 시간 증가 (이미지 로딩 고려) 및 requestAnimationFrame 사용
        requestAnimationFrame(() => {
            setTimeout(() => this.layout(), 100);
        });
    }

    layout() {
        this.columns = this.getColumns();
        const containerWidth = this.container.offsetWidth;
        if (containerWidth === 0) return; // 화면에 보이지 않을 때는 계산 중단

        const colWidth = (containerWidth - (this.columns - 1) * this.gap) / this.columns;
        const colHeights = new Array(this.columns).fill(0);

        this.items.forEach(item => {
            if (!item.el) return;
            const minH = Math.min(...colHeights);
            const colIdx = colHeights.indexOf(minH);
            const x = colIdx * (colWidth + this.gap);
            const y = minH;

            item.el.style.width = `${colWidth}px`;

            const thumbContainer = item.el.querySelector('.thumb-container');
            const content = item.el.querySelector('.tip-content');
            const aspectRatio = parseFloat(item.el.dataset.aspect) || 1;
            const finalThumbHeight = colWidth * aspectRatio;

            if (thumbContainer) thumbContainer.style.height = `${finalThumbHeight}px`;

            // [FIX] 높이 계산 시 offsetHeight가 0일 경우 대비 (기본값 설정)
            const actualContentHeight = content ? (content.offsetHeight || 80) : 0;
            const totalItemHeight = finalThumbHeight + actualContentHeight;

            item.el.style.position = 'absolute';
            item.el.style.left = `${x}px`;
            item.el.style.top = `${y}px`;
            item.el.style.opacity = '1';

            colHeights[colIdx] += totalItemHeight + this.gap;
        });
        this.container.style.height = `${Math.max(...colHeights)}px`;
    }

    add(item) {
        this.items.unshift(item);
        this.render();
    }
}

let masonry;

// ========== Render View ==========
export function renderView() {
    if (state.view === 'my') {
        featuredSection.classList.add('hidden');
        if (state.subView === 'categories') {
            renderBentoGrid();
            bentoGrid.classList.remove('hidden');
            gridContainer.classList.add('hidden');
            categoryHeader.classList.add('hidden');
        } else {
            bentoGrid.classList.add('hidden');
            gridContainer.classList.remove('hidden');
            categoryHeader.classList.remove('hidden');
            categoryTitle.textContent = getCategoryName(state.currentCategory);
            renderTipsList();
        }
    } else if (state.view === 'community') {
        bentoGrid.classList.add('hidden');
        categoryHeader.classList.add('hidden');
        gridContainer.classList.remove('hidden');
        featuredSection.classList.remove('hidden');
        renderFeatured();
        renderCommunityTips();
    } else if (state.view === 'saved') {
        bentoGrid.classList.add('hidden');
        categoryHeader.classList.add('hidden');
        gridContainer.classList.remove('hidden');
        featuredSection.classList.add('hidden');
        renderSavedTips();
    }

    viewBtns.forEach(btn => {
        if (btn.dataset.view === state.view) btn.classList.add('active');
        else btn.classList.remove('active');
    });
    updatePillPosition();
}

// ========== Bento Grid ==========
let draggedSlotIndex = null;

export function renderBentoGrid() {
    bentoGrid.innerHTML = '';
    let categorySlotIndex = 0; // 카테고리 슬롯 전용 인덱스

    BENTO_LAYOUT.forEach((layout, layoutIndex) => {
        const slot = document.createElement('div');
        slot.className = `bento-slot ${layout.size}`;

        if (layout.type === 'ad') {
            // 광고 배너 슬롯
            slot.classList.add('ad-slot');
            slot.innerHTML = `
                <div class="ad-content">
                    <i class="ph-bold ph-megaphone-simple"></i>
                    <span>AD</span>
                </div>
            `;
            // 광고 슬롯은 드래그/클릭 불가
        } else {
            // 카테고리 슬롯
            const slotIdx = categorySlotIndex;
            const categoryId = state.bentoSlots[slotIdx];
            slot.dataset.slotIndex = slotIdx;

            if (categoryId) {
                // 지정된 슬롯 (기본 + 커스텀 카테고리)
                const allCategories = getAllCategories();
                const category = allCategories.find(c => c.id === categoryId);
                if (category) {
                    slot.classList.add('assigned');
                    // [FIX] Use img tag for better reliability and error handling
                    slot.draggable = true;
                    const showDesc = layout.size === 'large' || layout.size === 'wide' || layout.size === 'tall';



                    // Fallback image if load fails
                    const fallbackImage = 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=600&h=400';

                    // [FIX] 이모지 렌더링 복구 (TossFace 적용)
                    // category.icon이 있으면 그것을 쓰고, 없으면 이름에서 파싱 시도
                    const emojiChar = category.icon || (category.name.split(' ')[0]) || '✨';
                    const nameOnly = category.icon ? category.name : (category.name.split(' ').length > 1 ? category.name.split(' ').slice(1).join(' ') : category.name);

                    slot.innerHTML = `
                        <img src="${category.image}" class="slot-bg-image" style="background-color: #f0f0f0;" onerror="if(!this.dataset.error){ this.dataset.error='true'; this.src='${fallbackImage}'; } else { this.src='https://placehold.co/600x400/e0e0e0/a0a0a0?text=No+Image'; }" alt="${category.name}">
                        <div class="slot-overlay">
                            <h3>${nameOnly}</h3>
                            ${showDesc ? `<p>${category.desc}</p>` : ''}
                        </div>
                        <div class="drag-handle"><i class="ph-bold ph-dots-six"></i></div>
                        <div class="slot-edit-btn" onclick="openCategoryManageModal(event, ${slotIdx})">
                            <i class="ph-bold ph-dots-three-vertical"></i>
                        </div>
                    `;
                    slot.onclick = (e) => {
                        if (!e.target.closest('.drag-handle') && !e.target.closest('.slot-edit-btn')) {
                            enterCategory(categoryId);
                        }
                    };

                    // 드래그 이벤트
                    slot.addEventListener('dragstart', (e) => {
                        draggedSlotIndex = slotIdx;
                        slot.classList.add('dragging');
                        e.dataTransfer.effectAllowed = 'move';
                    });
                    slot.addEventListener('dragend', () => {
                        slot.classList.remove('dragging');
                        draggedSlotIndex = null;
                    });
                }
            } else {
                // 미지정 슬롯
                slot.classList.add('empty');
                slot.innerHTML = `
                    <i class="ph-bold ph-plus"></i>
                    <span>카테고리 추가</span>
                `;
                slot.onclick = () => {
                    if (window.openCategoryModal) window.openCategoryModal(slotIdx);
                };
            }

            // 드롭 이벤트 (모든 카테고리 슬롯)
            slot.addEventListener('dragover', (e) => {
                e.preventDefault();
                if (draggedSlotIndex !== null && draggedSlotIndex !== slotIdx) {
                    slot.classList.add('drag-over');
                }
            });
            slot.addEventListener('dragleave', () => {
                slot.classList.remove('drag-over');
            });
            slot.addEventListener('drop', (e) => {
                e.preventDefault();
                slot.classList.remove('drag-over');
                if (draggedSlotIndex !== null && draggedSlotIndex !== slotIdx) {
                    swapSlots(draggedSlotIndex, slotIdx);
                }
            });

            categorySlotIndex++;
        }

        bentoGrid.appendChild(slot);
    });
}

function swapSlots(fromIndex, toIndex) {
    const temp = state.bentoSlots[fromIndex];
    state.bentoSlots[fromIndex] = state.bentoSlots[toIndex];
    state.bentoSlots[toIndex] = temp;
    saveBentoSlots();
    renderBentoGrid();
}

export function enterCategory(categoryId) {
    state.subView = 'tipsList';
    state.currentCategory = categoryId;
    renderView();
}

export function goBackToCategories() {
    state.subView = 'categories';
    state.currentCategory = null;
    renderView();
}

// ========== Tips List ==========
export function renderTipsList() {
    const items = state.tips.filter(t => t.type === 'my' && t.category === state.currentCategory);
    if (!masonry) {
        masonry = new MasonryGrid(gridContainer, items);
    } else {
        masonry.items = items;
        masonry.render();
    }
}

export function renderCommunityTips() {
    const items = state.tips.filter(t => t.type === 'community');
    if (!masonry) {
        masonry = new MasonryGrid(gridContainer, items);
    } else {
        masonry.items = items;
        masonry.render();
    }
}

export function renderSavedTips() {
    const items = state.tips.filter(t => t.saved);
    if (!masonry) {
        masonry = new MasonryGrid(gridContainer, items);
    } else {
        masonry.items = items;
        masonry.render();
    }
}

export function renderFeatured() {
    const featuredContainer = document.querySelector('.featured-scroll');
    if (!featuredContainer) return;
    const featuredItems = state.tips.filter(t => t.likes > 100).slice(0, 3);
    featuredContainer.innerHTML = featuredItems.map(item => `
        <div class="featured-item" style="background-image: linear-gradient(to bottom, transparent, rgba(0,0,0,0.8)), url(${item.thumb});" onclick="window.openTipDetailModal(${item.id})">
             <img src="${item.thumb}" style="display: none;" onerror="this.parentElement.style.backgroundImage='linear-gradient(to bottom, transparent, rgba(0,0,0,0.8)), url(https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=600&h=400)'">
            <div class="featured-badge">TRENDING</div>
            <h3>${item.title}</h3>
        </div>
    `).join('');
}

export function updatePillPosition() {
    if (!activePill) return;
    const activeBtn = document.querySelector('.switch-btn.active');
    if (activeBtn) {
        activePill.style.width = `${activeBtn.offsetWidth}px`;
        activePill.style.height = `${activeBtn.offsetHeight}px`;
        activePill.style.left = `${activeBtn.offsetLeft}px`;
        activePill.style.top = `${activeBtn.offsetTop}px`;
    }
}

export function updateCategoryDropdown() {
    console.log('[DEBUG] updateCategoryDropdown called');
    const allCategories = getAllCategories();
    console.log('[DEBUG] All categories count:', allCategories.length);

    // 벤토 그리드에 할당된 카테고리만 필터링
    const assignedCategoryIds = state.bentoSlots.filter(id => id !== null);
    console.log('[DEBUG] Assigned Slot IDs:', assignedCategoryIds);

    const assignedCategories = allCategories.filter(cat => assignedCategoryIds.includes(cat.id));
    console.log('[DEBUG] Assigned Categories found:', assignedCategories.map(c => c.name));

    // 중복 제거 (혹시 모를 경우 대비)
    const uniqueAssignedCategories = [...new Map(assignedCategories.map(item => [item.id, item])).values()];

    // 기본 카테고리 옵션
    let html = uniqueAssignedCategories.map(cat => {
        // [FIX] TossFace 스타일 적용을 위해 이모지 + 이름 조합
        // cat.icon이 있으면(기본 카테고리) 합치고, 없으면(커스텀) 이름 그대로 사용
        const displayName = cat.icon ? `${cat.icon} ${cat.name}` : cat.name;
        return `<option value="${cat.id}">${displayName}</option>`;
    }).join('');

    // 카테고리 추가 옵션
    const addOption = `<option value="add_new_category" style="font-weight: bold; color: #FFB300;">+ 새 카테고리 추가</option>`;

    // 1. 새 꿀팁 추가 모달 드롭다운
    const categorySelect = document.getElementById('tip-category');
    if (categorySelect) {
        const currentValue = categorySelect.value;
        categorySelect.innerHTML = html + addOption;
        // 값 유지 시도 (만약 현재 값이 유효하다면)
        if (currentValue && uniqueAssignedCategories.find(c => c.id === currentValue)) {
            categorySelect.value = currentValue;
        }

        categorySelect.onchange = (e) => {
            if (e.target.value === 'add_new_category') {
                if (window.handleAddNewCategorySelect) window.handleAddNewCategorySelect(e);
            }
        };
    }

    // 2. 꿀팁 수정 모달 드롭다운
    const editCategorySelect = document.getElementById('edit-tip-category');
    if (editCategorySelect) {
        const currentValue = editCategorySelect.value;
        editCategorySelect.innerHTML = html + addOption;
        if (currentValue && uniqueAssignedCategories.find(c => c.id === currentValue)) {
            editCategorySelect.value = currentValue;
        }

        editCategorySelect.onchange = (e) => {
            if (e.target.value === 'add_new_category') {
                if (window.handleAddNewCategorySelect) window.handleAddNewCategorySelect(e);
            }
        };
    }
}

export function updateServiceButtons() {
    const openaiBtn = document.querySelector('.service-btn.openai');
    const geminiBtn = document.querySelector('.service-btn.gemini');

    if (!openaiBtn || !geminiBtn) return;

    // Remove all badges and active classes first
    document.querySelectorAll('.service-badge').forEach(b => b.remove());
    openaiBtn.classList.remove('service-active');
    geminiBtn.classList.remove('service-active');

    // Add status badges
    const hasOpenAIKey = !!state.openaiApiKey;
    const hasGeminiKey = !!state.geminiApiKey;

    if (hasOpenAIKey) {
        const badge = document.createElement('div');
        badge.className = 'service-badge' + (state.activeService === 'openai' ? ' active' : ' saved');

        if (state.activeService === 'openai') {
            badge.innerHTML = '<i class="ph-fill ph-check-circle"></i>';
        } else {
            badge.innerHTML = '<i class="ph-bold ph-check"></i>';
        }

        openaiBtn.appendChild(badge);

        // Add glowing border to active service
        if (state.activeService === 'openai') {
            openaiBtn.classList.add('service-active');
        }
    }

    if (hasGeminiKey) {
        const badge = document.createElement('div');
        badge.className = 'service-badge' + (state.activeService === 'gemini' ? ' active' : ' saved');

        if (state.activeService === 'gemini') {
            badge.innerHTML = '<i class="ph-fill ph-check-circle"></i>';
        } else {
            badge.innerHTML = '<i class="ph-bold ph-check"></i>';
        }

        geminiBtn.appendChild(badge);

        // Add glowing border to active service
        if (state.activeService === 'gemini') {
            geminiBtn.classList.add('service-active');
        }
    }
}

export function updateAccountUI(user) {
    // Header Elements
    const loginBtn = document.getElementById('header-login-btn');
    const userProfile = document.getElementById('header-user-profile');
    const avatar = document.getElementById('header-avatar');
    const username = document.getElementById('header-username');

    // Settings Modal Elements (Legacy)
    const loggedOutDiv = document.getElementById('account-logged-out');
    const loggedInDiv = document.getElementById('account-logged-in');
    const settingsUserAvatar = document.getElementById('user-avatar');
    const settingsUserName = document.getElementById('user-name');
    const settingsUserEmail = document.getElementById('user-email');

    console.log('[UI] updateAccountUI called with:', user);

    // Check if user is "local" (from localStorage string or object) or Firebase user object
    let displayUser = null;

    if (user) {
        if (typeof user === 'string') {
            displayUser = { displayName: user, photoURL: null };
        } else {
            displayUser = user;
        }
    }

    if (displayUser) {
        // Logged In State
        if (loginBtn) loginBtn.classList.add('hidden'); // Hide Login Button
        if (loginBtn) loginBtn.style.display = 'none'; // Safer

        if (userProfile) {
            userProfile.classList.remove('hidden'); // Show Profile
            userProfile.style.display = 'flex'; // Explicit
        }

        const name = displayUser.displayName || '사용자';
        const photo = displayUser.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`;

        if (avatar) avatar.src = photo;
        if (username) username.textContent = name;

        // Update Settings Modal as well
        if (loggedOutDiv) loggedOutDiv.classList.add('hidden');
        if (loggedInDiv) loggedInDiv.classList.remove('hidden');
        if (settingsUserAvatar) settingsUserAvatar.src = photo;
        if (settingsUserName) settingsUserName.textContent = name;
        if (settingsUserEmail) settingsUserEmail.textContent = displayUser.email || 'Local Account';

    } else {
        // Logged Out State
        if (loginBtn) {
            loginBtn.classList.remove('hidden');
            loginBtn.style.display = 'flex';
        }

        if (userProfile) {
            userProfile.classList.add('hidden');
            userProfile.style.display = 'none';
        }

        // Update Settings Modal
        if (loggedOutDiv) loggedOutDiv.classList.remove('hidden');
        if (loggedInDiv) loggedInDiv.classList.add('hidden');
    }
}
