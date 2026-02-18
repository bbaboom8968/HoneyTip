/* ============================================
 * category-manager.js
 * 카테고리 관련 모든 기능을 관리하는 모듈
 * ============================================ */

// ========== Category Modal Management ==========

/**
 * 카테고리 관리 모달 열기
 * @param {Event} e - 클릭 이벤트
 * @param {number} slotIndex - 슬롯 인덱스
 */
function openCategoryManageModal(e, slotIndex) {
    e.stopPropagation();
    window.currentSlotIndex = slotIndex;
    const categoryManageModal = document.getElementById('category-manage-modal-overlay');
    categoryManageModal.classList.add('show');
}

/**
 * 카테고리 관리 모달 닫기
 */
function closeManageModals() {
    const categoryManageModal = document.getElementById('category-manage-modal-overlay');
    const deleteConfirmModal = document.getElementById('delete-confirm-modal-overlay');

    categoryManageModal.classList.remove('show');
    deleteConfirmModal.classList.remove('show');
    window.currentSlotIndex = null;

    // Reset rename form to button view
    const renameForm = document.getElementById('rename-form');
    const manageButtons = document.getElementById('manage-buttons');
    if (renameForm && manageButtons) {
        renameForm.classList.add('hidden');
        manageButtons.classList.remove('hidden');
    }

    // Remove any error messages
    const errorMsg = document.getElementById('basic-category-error');
    if (errorMsg) {
        errorMsg.remove();
    }

    // Reset Image Change UI
    const imageOptions = document.getElementById('image-change-options');
    const aiGenerator = document.getElementById('ai-image-generator');
    if (imageOptions) imageOptions.classList.add('hidden');
    if (aiGenerator) aiGenerator.classList.add('hidden');
}

// ========== Category Image Management ==========

/**
 * 이미지 교체 옵션 표시
 */
function showChangeImageOptions() {
    console.log('showChangeImageOptions called');
    document.getElementById('manage-buttons').classList.add('hidden');
    document.getElementById('image-change-options').classList.remove('hidden');
}

/**
 * 이미지 교체 옵션 닫기
 */
function closeImageChangeOptions() {
    document.getElementById('image-change-options').classList.add('hidden');
    document.getElementById('manage-buttons').classList.remove('hidden');
}

/**
 * AI 이미지 생성기 표시
 */
function showAiImageGenerator() {
    console.log('showAiImageGenerator called');
    document.getElementById('image-change-options').classList.add('hidden');
    document.getElementById('ai-image-generator').classList.remove('hidden');
    document.getElementById('ai-image-prompt').focus();
}

/**
 * AI 이미지 생성기 닫기
 */
function closeAiImageGenerator() {
    document.getElementById('ai-image-generator').classList.add('hidden');
    document.getElementById('image-change-options').classList.remove('hidden');
}

/**
 * 이미지 업로드 트리거
 */
function triggerImageUpload() {
    console.log('triggerImageUpload called');
    const input = document.getElementById('category-image-upload');
    if (input) {
        input.click();
    } else {
        console.error('File input #category-image-upload not found!');
    }
}

/**
 * 업로드된 이미지 처리
 * @param {HTMLInputElement} input - 파일 입력 요소
 */
function handleCategoryImageUpload(input) {
    console.log('handleCategoryImageUpload called', input.files);
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function (e) {
            console.log('File read success');
            saveCategoryImage(e.target.result);
        };
        reader.readAsDataURL(input.files[0]);
    }
}

/**
 * AI로 카테고리 이미지 생성
 */
async function generateCategoryAiImage() {
    console.log('generateCategoryAiImage called');
    const promptInput = document.getElementById('ai-image-prompt');
    const prompt = promptInput.value.trim();

    if (!prompt) {
        alert('이미지 설명을 입력해주세요.');
        return;
    }

    // 현재 슬롯 인덱스 저장 (모달 닫으면 초기화되므로)
    const targetSlotIndex = window.currentSlotIndex;
    if (targetSlotIndex === null || targetSlotIndex === undefined) {
        console.error('No slot index selected');
        return;
    }

    // 모달 닫기 및 로딩 표시
    closeManageModals();
    showSlotLoading(targetSlotIndex);

    const startTime = Date.now(); // 시작 시간 기록

    try {
        let imageUrl;
        if (window.state.geminiApiKey) {
            try {
                console.log('Generating with Gemini...');
                const base64Image = await window.generateImageWithGeminiAPI(prompt);
                imageUrl = `data:image/jpeg;base64,${base64Image}`;
            } catch (e) {
                console.warn('Gemini image gen failed, falling back to Pollinations:', e);
                if (e.message && e.message.startsWith('POLLINATIONS:')) {
                    imageUrl = e.message.replace('POLLINATIONS:', '');
                } else {
                    throw new Error('Gemini Fail');
                }
            }
        } else {
            console.log('No Gemini key, using Pollinations...');
            throw new Error('No Key');
        }

        console.log('Image generated:', imageUrl ? 'Success' : 'Failed');

        // [FIX] 이미지 프리로드 및 최소 로딩 시간 보장
        const img = new Image();
        img.onload = () => {
            const elapsedTime = Date.now() - startTime;
            const remainingTime = Math.max(0, 1500 - elapsedTime);

            setTimeout(() => {
                hideSlotLoading(targetSlotIndex);
                window.currentSlotIndex = targetSlotIndex;
                saveCategoryImage(imageUrl);
            }, remainingTime);
        };
        img.onerror = () => {
            hideSlotLoading(targetSlotIndex);
            window.currentSlotIndex = targetSlotIndex;
            saveCategoryImage(imageUrl);
        };
        img.src = imageUrl;

    } catch (e) {
        // Fallback to Pollinations
        console.log('Fallback to Pollinations logic...');
        const enhancedPrompt = `high quality, realistic, 4k, ${prompt}, background wallpaper, aesthetic`;
        const encodedPrompt = encodeURIComponent(enhancedPrompt);
        const seed = Math.floor(Math.random() * 10000);
        const imageUrl = `https://pollinations.ai/p/${encodedPrompt}?width=600&height=400&nologo=true&seed=${seed}&model=flux`;
        console.log('Pollinations URL:', imageUrl);

        // [FIX] 이미지 프리로드
        const img = new Image();
        img.onload = () => {
            const elapsedTime = Date.now() - startTime;
            const remainingTime = Math.max(0, 1500 - elapsedTime);

            setTimeout(() => {
                hideSlotLoading(targetSlotIndex);
                window.currentSlotIndex = targetSlotIndex;
                saveCategoryImage(imageUrl);
            }, remainingTime);
        };
        img.onerror = () => {
            hideSlotLoading(targetSlotIndex);
            window.currentSlotIndex = targetSlotIndex;
            saveCategoryImage(imageUrl);
        };
        img.src = imageUrl;
    }
}

/**
 * 슬롯 로딩 표시
 * @param {number} slotIndex
 */
function showSlotLoading(slotIndex) {
    console.log(`showSlotLoading called for index: ${slotIndex}`);
    // 문자열로 변환하여 비교 (안전장치)
    const slot = document.querySelector(`.bento-slot[data-slot-index="${slotIndex}"]`);
    console.log('Found slot:', slot);

    if (slot) {
        // 기존 오버레이 제거
        const existing = slot.querySelector('.slot-loading-overlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.className = 'slot-loading-overlay';
        overlay.innerHTML = `
            <div class="slot-loading-spinner"></div>
            <span>AI가 열심히 그리는 중... 🎨</span>
        `;
        // 스타일 강제 적용 (CSS 로드 실패 대비)
        overlay.style.position = 'absolute';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.background = 'rgba(0, 0, 0, 0.7)';
        overlay.style.display = 'flex';
        overlay.style.flexDirection = 'column';
        overlay.style.justifyContent = 'center';
        overlay.style.alignItems = 'center';
        overlay.style.zIndex = '100';
        overlay.style.borderRadius = '24px';
        overlay.style.color = 'white';
        overlay.style.fontWeight = 'bold';
        overlay.style.backdropFilter = 'blur(4px)';

        slot.appendChild(overlay);
        slot.scrollIntoView({ behavior: 'smooth', block: 'center' });
        console.log('Overlay appended to slot');
    } else {
        console.error(`Slot ${slotIndex} not found! Check data-slot-index attribute.`);
    }
}

/**
 * 슬롯 로딩 숨기기
 * @param {number} slotIndex
 */
function hideSlotLoading(slotIndex) {
    const slot = document.querySelector(`.bento-slot[data-slot-index="${slotIndex}"]`);
    if (slot) {
        const overlay = slot.querySelector('.slot-loading-overlay');
        if (overlay) {
            overlay.remove();
        }
    }
}

/**
 * 카테고리 이미지 저장
 * @param {string} imageUrl - 이미지 URL
 */
function saveCategoryImage(imageUrl) {
    console.log('saveCategoryImage called with URL length:', imageUrl.length);
    console.log('Current slot index:', window.currentSlotIndex);

    if (window.currentSlotIndex === undefined || window.currentSlotIndex === null) {
        console.error('No currentSlotIndex set!');
        alert('오류: 선택된 카테고리가 없습니다.');
        return;
    }

    const categoryId = window.state.bentoSlots[window.currentSlotIndex];
    console.log('Category ID:', categoryId);

    if (!categoryId) {
        console.error('No category ID found for slot:', window.currentSlotIndex);
        return;
    }

    // Update Custom Categories
    const customCategories = JSON.parse(localStorage.getItem('customCategories') || '[]');
    const targetIndex = customCategories.findIndex(c => c.id === categoryId);

    console.log('Target index in customCategories:', targetIndex);

    if (targetIndex !== -1) {
        customCategories[targetIndex].image = imageUrl;
        localStorage.setItem('customCategories', JSON.stringify(customCategories));
        console.log('Saved to localStorage');

        // Update global variable if it exists
        if (window.customCategories) {
            const winIdx = window.customCategories.findIndex(c => c.id === categoryId);
            if (winIdx !== -1) window.customCategories[winIdx].image = imageUrl;
        }

        alert('이미지가 변경되었습니다.');
        closeManageModals();

        // Force re-render
        if (window.renderBentoGrid) {
            console.log('Re-rendering grid...');
            window.renderBentoGrid();
        } else {
            console.error('renderBentoGrid function not found!');
            location.reload(); // Fallback
        }
    } else {
        console.warn('Category not found in customCategories. Is it a default category?');
        alert('기본 카테고리의 이미지는 변경할 수 없습니다.');
    }
}

// ========== Category Rename ==========

/**
 * 카테고리 이름 변경 폼 표시
 */
function showRenameCategoryForm() {
    const categoryId = window.state.bentoSlots[window.currentSlotIndex];
    if (!categoryId) return;

    const allCategories = window.getAllCategories();
    const category = allCategories.find(c => c.id === categoryId);
    if (!category) return;

    // Check if it's a custom category
    if (!category.isCustom && !category.id.startsWith('custom_')) {
        // Show error message in modal instead of alert
        const manageButtons = document.getElementById('manage-buttons');
        if (manageButtons) {
            // Check if error message already exists
            let errorMsg = document.getElementById('basic-category-error');
            if (!errorMsg) {
                errorMsg = document.createElement('div');
                errorMsg.id = 'basic-category-error';
                errorMsg.style.cssText = 'background: #ffebee; color: #c62828; padding: 1rem; border-radius: 12px; margin-bottom: 1rem; text-align: center; font-weight: 600;';
                errorMsg.textContent = '⚠️ 기본 카테고리의 이름은 변경할 수 없습니다.';
                manageButtons.parentElement.insertBefore(errorMsg, manageButtons);

                // Auto remove after 3 seconds
                setTimeout(() => {
                    errorMsg.remove();
                }, 3000);
            }
        }
        return;
    }

    // Show rename form, hide buttons
    document.getElementById('manage-buttons').classList.add('hidden');
    document.getElementById('rename-form').classList.remove('hidden');

    // Pre-fill with current name (remove emoji if present)
    const currentName = category.name.replace('꿀팁 ', '').trim();
    document.getElementById('rename-category-input').value = currentName;
    document.getElementById('rename-category-input').focus();
}

/**
 * 카테고리 이름 변경 취소
 */
function cancelRenameCategory() {
    // Hide rename form, show buttons
    document.getElementById('rename-form').classList.add('hidden');
    document.getElementById('manage-buttons').classList.remove('hidden');
}

/**
 * 카테고리 이름 저장
 */
function saveRenameCategory() {
    const categoryId = window.state.bentoSlots[window.currentSlotIndex];
    const input = document.getElementById('rename-category-input');
    const newName = input.value.trim();

    if (!newName) {
        alert('이름을 입력해주세요.');
        return;
    }

    // Update in localStorage
    const customCategories = JSON.parse(localStorage.getItem('customCategories') || '[]');
    const target = customCategories.find(c => c.id === categoryId);

    if (target) {
        target.name = '꿀팁 ' + newName;
        localStorage.setItem('customCategories', JSON.stringify(customCategories));
        alert('이름이 변경되었습니다.');

        // Reset form and close modal
        cancelRenameCategory();
        closeManageModals();
        window.renderBentoGrid();
    } else {
        console.error('Custom category not found in localStorage');
        alert('카테고리를 찾을 수 없습니다.');
    }
}

// ========== Category Delete ==========

/**
 * 카테고리 삭제 (팁도 함께 삭제)
 */
function deleteCategory() {
    const categoryId = window.state.bentoSlots[window.currentSlotIndex];
    if (!categoryId) return;

    // 1. 슬롯에서 제거
    window.state.bentoSlots[window.currentSlotIndex] = null;
    window.saveBentoSlots();

    // 2. 팁 처리 (무조건 삭제)
    window.state.tips = window.state.tips.filter(tip => tip.category !== categoryId);
    window.saveTips();

    // 3. 커스텀 카테고리 영구 삭제 (LocalStorage에서 제거)
    if (categoryId.startsWith('custom_')) {
        const customCategories = JSON.parse(localStorage.getItem('customCategories') || '[]');
        const newCustomCategories = customCategories.filter(c => c.id !== categoryId);
        localStorage.setItem('customCategories', JSON.stringify(newCustomCategories));
    }

    closeManageModals();
    window.renderBentoGrid();
}

// ========== Export to window ==========
window.openCategoryManageModal = openCategoryManageModal;
window.closeManageModals = closeManageModals;
window.showChangeImageOptions = showChangeImageOptions;
window.closeImageChangeOptions = closeImageChangeOptions;
window.showAiImageGenerator = showAiImageGenerator;
window.closeAiImageGenerator = closeAiImageGenerator;
window.triggerImageUpload = triggerImageUpload;
window.handleCategoryImageUpload = handleCategoryImageUpload;
window.generateCategoryAiImage = generateCategoryAiImage;
window.showRenameCategoryForm = showRenameCategoryForm;
window.cancelRenameCategory = cancelRenameCategory;
window.saveRenameCategory = saveRenameCategory;
window.deleteCategory = deleteCategory;
