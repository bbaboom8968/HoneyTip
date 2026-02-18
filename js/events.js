import { state, saveTips, saveBentoSlots, saveModelPreferences, setActiveService } from './state.js';
import { renderView, renderBentoGrid, renderTipsList, updateCategoryDropdown, updateServiceButtons, enterCategory, goBackToCategories } from './ui.js';
import { getAllCategories, getCategoryName } from './utils.js';

// ========== DOM Elements ==========
const urlInput = document.getElementById('tip-url');
const titleInput = document.getElementById('tip-title');
const modal = document.getElementById('modal-overlay');
const categoryModal = document.getElementById('category-modal-overlay');
const categoryManageModal = document.getElementById('category-manage-modal-overlay');
const deleteConfirmModal = document.getElementById('delete-confirm-modal-overlay');
const aiBtn = document.getElementById('ai-analyze-btn');
const ytSearchBtn = document.getElementById('yt-search-btn');
const ytSearchQuery = document.getElementById('yt-search-query');

// ========== Event Handlers ==========

export function handleAddTip(e) {
    e.preventDefault();

    const url = urlInput.value.trim();
    const title = titleInput.value.trim();
    const categoryId = document.getElementById('tip-category').value;
    const tagsInput = document.getElementById('tip-tags');
    let tags = [];
    if (tagsInput && tagsInput.value.trim()) {
        // Split by comma or space, filter empty, ensure # prefix
        tags = tagsInput.value.split(/[, ]+/).filter(t => t.trim()).map(t => t.startsWith('#') ? t : '#' + t);
    }

    if (!title) {
        alert('제목을 입력해주세요.');
        return;
    }
    if (!categoryId) {
        alert('카테고리를 선택해주세요.');
        return;
    }

    const newTip = {
        id: Date.now(),
        title: title,
        category: categoryId,
        url: url,
        thumb: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=600&h=400', // Default placeholder
        // [FIX] 핀터레스트 스타일을 위해 높이 랜덤 설정 (300 ~ 600)
        height: Math.floor(Math.random() * (600 - 300 + 1)) + 300,
        type: 'my',
        likes: 0,
        saved: true,
        tags: tags, // Saved from input
        date: new Date().toISOString()
    };

    // YouTube 썸네일 추출
    if (url && (url.includes('youtube.com') || url.includes('youtu.be'))) {
        const videoId = url.match(/(?:v=|\/)([0-9A-Za-z_-]{11}).*/);
        if (videoId && videoId[1]) {
            newTip.thumb = `https://img.youtube.com/vi/${videoId[1]}/mqdefault.jpg`;
        }
    } else {
        // 카테고리 이미지 사용
        const allCats = getAllCategories();
        const cat = allCats.find(c => c.id === categoryId);
        if (cat) {
            newTip.thumb = cat.image;
        }
    }

    state.tips.unshift(newTip);
    saveTips();

    alert('꿀팁이 추가되었습니다!');
    modal.classList.remove('show');

    // 폼 초기화
    urlInput.value = '';
    titleInput.value = '';
    if (document.getElementById('tip-tags')) document.getElementById('tip-tags').value = '';
    if (aiBtn) {
        aiBtn.innerText = 'AI 요약';
        aiBtn.disabled = false;
    }

    // 현재 보고 있는 화면 갱신
    if (state.view === 'my' && state.subView === 'tipsList' && state.currentCategory === categoryId) {
        renderTipsList();
    } else if (state.view === 'my' && state.subView === 'categories') {
        renderView();
    }
}

export function handleAddNewCategorySelect(e) {
    // 카테고리 관리 모달 열기 (빈 슬롯 찾아서)
    const emptySlotIndex = state.bentoSlots.findIndex(slot => slot === null);
    if (emptySlotIndex !== -1) {
        if (typeof window.openCategoryModal === 'function') {
            window.openCategoryModal(emptySlotIndex);
        } else {
            alert('카테고리 선택 기능을 불러올 수 없습니다.');
        }
    } else {
        alert('빈 카테고리 슬롯이 없습니다. 기존 카테고리를 삭제하거나 수정해주세요.');
        // 첫 번째 옵션으로 되돌리기
        e.target.selectedIndex = 0;
    }
}

// ========== Tip Edit Modal ==========
let editingTipId = null;

export function openTipEditModal(tipId) {
    const tip = state.tips.find(t => t.id === tipId);
    if (!tip) return;

    editingTipId = tipId;
    const modal = document.getElementById('tip-edit-modal-overlay');
    const thumb = document.getElementById('edit-tip-thumb');
    const titleInput = document.getElementById('edit-tip-title');
    const categorySelect = document.getElementById('edit-tip-category');

    thumb.src = tip.thumb;
    titleInput.value = tip.title;

    // 벤토 그리드에 할당된 카테고리만 표시
    const assignedCategoryIds = state.bentoSlots.filter(id => id !== null);
    const allCategories = getAllCategories();
    const assignedCategories = assignedCategoryIds
        .map(id => allCategories.find(c => c.id === id))
        .filter(c => c !== undefined);

    // 중복 제거
    const uniqueAssignedCategories = [...new Map(assignedCategories.map(item => [item.id, item])).values()];

    categorySelect.innerHTML = uniqueAssignedCategories.map(cat => `
        <option value="${cat.id}" ${cat.id === tip.category ? 'selected' : ''}>${cat.name}</option>
    `).join('');

    modal.classList.add('show');
}

export function closeTipEditModal() {
    const modal = document.getElementById('tip-edit-modal-overlay');
    modal.classList.remove('show');
    // modal.style.display = 'none'; // Removed: caused modal to not reopen
    editingTipId = null;
}

export function saveTipChanges() {
    if (!editingTipId) return;

    const titleInput = document.getElementById('edit-tip-title');
    const categorySelect = document.getElementById('edit-tip-category');
    const newTitle = titleInput.value.trim();
    const newCategory = categorySelect.value;

    if (!newTitle) {
        alert('제목을 입력해주세요.');
        return;
    }

    const tipIndex = state.tips.findIndex(t => t.id === editingTipId);
    if (tipIndex !== -1) {
        state.tips[tipIndex].title = newTitle;
        state.tips[tipIndex].category = newCategory;
        saveTips(); // 로컬 스토리지 저장
        renderView(); // 화면 갱신
        closeTipEditModal();
    }
}

export function deleteTip() {
    if (!editingTipId) return;

    if (confirm('정말 이 꿀팁을 삭제하시겠습니까?')) {
        state.tips = state.tips.filter(t => t.id !== editingTipId);
        saveTips(); // 로컬 스토리지 저장
        renderView(); // 화면 갱신
        closeTipEditModal();
    }
}

// ========== Actions ==========
// ========== Actions ==========
export function toggleLike(id, skipRender = false) {
    const tip = state.tips.find(t => t.id === id);
    if (tip) {
        // Initialize liked state if undefined
        if (typeof tip.liked === 'undefined') {
            tip.liked = false;
        }

        if (tip.liked) {
            tip.likes = Math.max(0, tip.likes - 1);
            tip.liked = false;
        } else {
            tip.likes = (tip.likes || 0) + 1;
            tip.liked = true;
        }

        if (!skipRender) renderView();
    }
}

export function toggleSave(id, skipRender = false) {
    const tip = state.tips.find(t => t.id === id);
    if (tip) {
        tip.saved = !tip.saved;
        if (!skipRender) renderView();
    }
}

// ========== Settings & AI ==========
export function showServiceSelection() {
    document.getElementById('settings-step-1').classList.remove('hidden');
    document.getElementById('settings-step-2').classList.add('hidden');
    updateServiceButtons();
}

export function showApiKeyInput(service) {
    // Check if API key is already saved
    const hasOpenAIKey = !!state.openaiApiKey;
    const hasGeminiKey = !!state.geminiApiKey;

    const hasKey = (service === 'openai' && hasOpenAIKey) || (service === 'gemini' && hasGeminiKey);

    if (hasKey) {
        // If already active, show input to allow editing
        if (state.activeService === service) {
            // Show input form logic (fall through to below)
        } else {
            // API key exists and not active - switch active service
            setActiveService(service);
            updateServiceButtons();
            return;
        }
    }

    // No API key - show input form
    document.getElementById('settings-step-1').classList.add('hidden');
    document.getElementById('settings-step-2').classList.add('hidden'); // Hide step 2 initially

    const title = document.getElementById('selected-service-title');
    const openaiGroup = document.getElementById('openai-input-group');
    const geminiGroup = document.getElementById('gemini-input-group');

    if (service === 'openai') {
        title.textContent = 'OpenAI 설정';
        openaiGroup.classList.remove('hidden');
        geminiGroup.classList.add('hidden');
        document.getElementById('settings-step-2').classList.remove('hidden');

        // [FIX] 기존 키가 있으면 입력창에 표시
        if (state.openaiApiKey) {
            document.getElementById('openai-api-key-input').value = state.openaiApiKey;
        }
    } else if (service === 'gemini') {
        title.textContent = 'Gemini 설정';
        openaiGroup.classList.add('hidden');
        geminiGroup.classList.remove('hidden');
        document.getElementById('settings-step-2').classList.remove('hidden');

        // [FIX] 기존 키가 있으면 입력창에 표시
        if (state.geminiApiKey) {
            document.getElementById('gemini-api-key-input').value = state.geminiApiKey;
        }
    } else {
        showServiceSelection();
    }
}

export async function refreshModelList() {
    if (!state.geminiApiKey) {
        alert('먼저 Gemini API 키를 입력해주세요.');
        return;
    }

    const refreshBtn = document.getElementById('refresh-models-btn');
    if (refreshBtn) {
        refreshBtn.disabled = true;
        refreshBtn.innerHTML = '<i class="ph-bold ph-spinner"></i> 불러오는 중...';
    }

    const models = await fetchAvailableModels();
    populateModelDropdowns(models);

    if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.innerHTML = '<i class="ph-bold ph-arrows-clockwise"></i> 모델 리스트 새로고침';
    }

    localStorage.setItem('availableModels', JSON.stringify(models));
}

export async function onGeminiApiKeyInput() {
    const apiKey = document.getElementById('gemini-api-key-input')?.value;
    if (apiKey && apiKey.length > 20) {
        state.geminiApiKey = apiKey;
        await refreshModelList();
    }
}

async function fetchAvailableModels() {
    if (!state.geminiApiKey) {
        console.warn('No Gemini API key provided');
        return [];
    }

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${state.geminiApiKey}`);
        const data = await response.json();

        if (data.error) {
            console.error('Error fetching models:', data.error);
            return [];
        }

        console.log('Available Models:', data);
        return data.models || [];
    } catch (e) {
        console.error('Failed to fetch models:', e);
        return [];
    }
}

function populateModelDropdowns(models) {
    const textModelSelect = document.getElementById('gemini-text-model');
    const imageModelSelect = document.getElementById('gemini-image-model');

    if (!textModelSelect || !imageModelSelect) return;

    textModelSelect.innerHTML = '<option value="" disabled>모델을 선택하세요</option>';

    const pollinationsOption = imageModelSelect.querySelector('option[value="pollinations"]');
    imageModelSelect.innerHTML = '';
    if (pollinationsOption) {
        imageModelSelect.appendChild(pollinationsOption.cloneNode(true));
    }

    // Add NanoBanana Option
    const nanoOption = document.createElement('option');
    nanoOption.value = 'nanobanana';
    nanoOption.textContent = 'NanoBanana (Premium)';
    if (state.selectedImageModel === 'nanobanana') {
        nanoOption.selected = true;
    }
    imageModelSelect.appendChild(nanoOption);

    const textModels = [];
    const imageModels = [];

    models.forEach(model => {
        const modelName = model.name;
        const displayName = model.displayName || modelName.replace('models/', '');

        // [FIX] Filter text models to show Flash/Pro versions (1.5, 2.x, 3.x)
        if (modelName.includes('gemini') && !modelName.includes('imagen')) {
            // Allow 1.5, 2.0, 2.5, 3.0 etc.
            if (modelName.includes('1.5') || modelName.includes('2.') || modelName.includes('3.')) {
                textModels.push({ name: modelName, display: displayName });
            }
        }
    });

    textModels.forEach(model => {
        const option = document.createElement('option');
        option.value = model.name;
        option.textContent = model.display;
        if (state.selectedTextModel === model.name) {
            option.selected = true;
        }
        textModelSelect.appendChild(option);
    });

    // [FIX] Auto-select NanoBanana (Imagen 3) as default if no selection exists or if previous default 'pollinations' was set
    if ((!state.selectedImageModel || state.selectedImageModel === 'pollinations') && state.geminiApiKey) {
        state.selectedImageModel = 'nanobanana';
        imageModelSelect.value = 'nanobanana';
        localStorage.setItem('selectedImageModel', 'nanobanana');
        console.log('[Auto-Select] Switched to NanoBanana (Imagen 3) as default.');

        // Update UI
        const options = imageModelSelect.options;
        for (let i = 0; i < options.length; i++) {
            if (options[i].value === 'nanobanana') {
                options[i].selected = true;
                break;
            }
        }
    }

    // [FIX] Default text model priority: 1.5 Flash -> 2.0 Flash -> Any
    if (!state.selectedTextModel && textModels.length > 0) {
        // Try to find 1.5 Flash first
        let defaultModel = textModels.find(m => m.name.includes('gemini-1.5-flash'));
        if (!defaultModel) defaultModel = textModels.find(m => m.name.includes('gemini-2.0-flash'));
        if (!defaultModel) defaultModel = textModels[0];

        state.selectedTextModel = defaultModel.name;
        textModelSelect.value = defaultModel.name;
    }

    if (!state.selectedTextModel && textModels.length > 0) {
        state.selectedTextModel = textModels[0].name;
        textModelSelect.value = textModels[0].name;
    }

    const modelSelectionDiv = document.getElementById('gemini-model-selection');
    if (modelSelectionDiv) {
        modelSelectionDiv.classList.remove('hidden');
    }
}

// ========== AI Helpers ==========
export async function generateCategoryAssetsWithGemini(name) {
    const prompt = `
        You are a generic creative assistant.
        For the category name "${name}", provide:
        1. A single representative emoji (e.g., 🧹 for cleaning).
        2. A highly detailed, visually evocative English prompt for generating a high-quality, photorealistic background image suitable for a mobile app card background. Focus on aesthetics, lighting, texture, and composition. Avoid text in the image.
        
        Return JSON: { "emoji": "✨", "imagePrompt": "..." }
    `;

    // Use selected text model, fallback to gemini-1.5-flash
    let modelToUse = state.selectedTextModel || 'models/gemini-1.5-flash';

    // 모델명 정규화 (models/ 접두사 제거 후 재할당)
    if (modelToUse.startsWith('models/')) {
        modelToUse = modelToUse.replace('models/', '');
    }

    // v1beta에서 gemini-1.5-flash-001이 404 에러를 유발하는 경우가 있어 gemini-1.5-flash로 통일
    if (modelToUse.includes('gemini-1.5-flash')) {
        modelToUse = 'gemini-1.5-flash';
    }

    // 최종적으로 models/ 접두사 추가
    modelToUse = 'models/' + modelToUse;

    console.log('Using text model:', modelToUse);

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${modelToUse}:generateContent?key=${state.geminiApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { response_mime_type: "application/json" }
        })
    });

    const data = await response.json();

    if (data.error) {
        throw new Error(data.error.message || 'Gemini API Error');
    }

    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error('Invalid response format from Gemini');
    }

    const text = data.candidates[0].content.parts[0].text;

    // Extract JSON using regex
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
    } else {
        throw new Error('Failed to parse JSON from AI response');
    }
}

export async function generateImageWithGeminiAPI(prompt) {
    const imageModel = state.selectedImageModel || 'pollinations';

    console.log('Using image model:', imageModel);

    // Warn if Gemini API key exists but Pollinations is used
    if (state.geminiApiKey && imageModel === 'pollinations') {
        console.warn('[CHECK] Gemini API Key is set, but Image Model is Pollinations. Select an Imagen model in settings to use Gemini for images.');
    }

    // If Pollinations is selected
    if (imageModel === 'pollinations') {
        const enhancedPrompt = `high quality, realistic, 4k, ${prompt}`;
        const encodedPrompt = encodeURIComponent(enhancedPrompt);
        const seed = Math.floor(Math.random() * 100000);
        const imageUrl = `https://pollinations.ai/p/${encodedPrompt}?width=600&height=400&nologo=true&seed=${seed}&model=flux`;

        console.log('[DEBUG] Pollinations URL:', imageUrl);

        // Return as-is for Pollinations (it's a URL, not base64)
        throw new Error('POLLINATIONS:' + imageUrl);
    }

    // Otherwise, use the selected Imagen model
    let finalImageModel = imageModel;

    // [FIX] Map 'nanobanana' to actual Imagen 3 model ID
    if (imageModel === 'nanobanana') {
        finalImageModel = 'models/imagen-3.0-generate-001';
        // [UX Improvement] Enhance prompt for NanoBanana (Imagen 3)
        prompt = `${prompt}, photorealistic, 8k, high detailed, best quality, cinematic lighting, aesthetic`;
    } else {
        finalImageModel = imageModel.startsWith('models/') ? imageModel : `models/${imageModel}`;
    }


    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${finalImageModel}:predict?key=${state.geminiApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            instances: [{ prompt: prompt }],
            parameters: { sampleCount: 1 }
        })
    });

    const data = await response.json();

    if (data.error) {
        throw new Error(data.error.message || 'Imagen API Error');
    }

    if (data.predictions && data.predictions[0] && data.predictions[0].bytesBase64Encoded) {
        return data.predictions[0].bytesBase64Encoded;
    }

    throw new Error('Unexpected response format from Imagen');
}

// ========== Setup Events ==========
export function setupEvents() {
    // Auth Setup
    setupAuthEvents();

    // [FIX] 초기 로드시 카테고리 드롭다운 업데이트
    updateCategoryDropdown();

    const viewBtns = document.querySelectorAll('.switch-btn');
    viewBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            state.view = btn.dataset.view;
            state.subView = 'categories';
            state.currentCategory = null;
            renderView();
        });
    });

    // Settings button
    const settingsBtn = document.getElementById('settings-btn');
    if (settingsBtn) {
        settingsBtn.addEventListener('click', () => {
            const settingsModal = document.getElementById('settings-modal-overlay');
            if (settingsModal) {
                // [FIX] 설정 모달 열 때 UI 상태 업데이트
                if (typeof window.showApiKeyInput === 'function') {
                    // 초기화: 현재 상태에 따라 UI 갱신
                    updateServiceButtons();
                }
                settingsModal.classList.add('show');
            }
        });
    }

    // Close Settings Modal
    const closeSettingsModalBtn = document.getElementById('close-settings-modal');
    if (closeSettingsModalBtn) {
        closeSettingsModalBtn.addEventListener('click', () => {
            const settingsModal = document.getElementById('settings-modal-overlay');
            if (settingsModal) {
                settingsModal.classList.remove('show');
            }
        });
    }

    const toggleModal = (show) => {
        if (show) { modal.classList.add('show'); updateCategoryDropdown(); }
        else modal.classList.remove('show');
    };

    const addBtns = [document.getElementById('header-add-btn'), document.getElementById('dock-add-btn')];
    addBtns.filter(btn => btn).forEach(btn => btn.addEventListener('click', () => toggleModal(true)));

    const closeBtn = document.getElementById('close-modal');
    if (closeBtn) closeBtn.addEventListener('click', () => toggleModal(false));

    // 폼 제출 이벤트 연결
    const form = document.getElementById('add-tip-form');
    if (form) {
        form.addEventListener('submit', handleAddTip);
    }

    const closeCategoryModalBtn = document.getElementById('close-category-modal');
    if (closeCategoryModalBtn) {
        closeCategoryModalBtn.addEventListener('click', () => {
            categoryModal.classList.remove('show');
            window.currentSlotIndex = null;
        });
    }

    // Category Manage Event Listeners
    const closeCategoryManageModalBtn = document.getElementById('close-category-manage-modal');
    if (closeCategoryManageModalBtn) {
        closeCategoryManageModalBtn.addEventListener('click', window.closeManageModals);
    }
    const closeDeleteConfirmModalBtn = document.getElementById('close-delete-confirm-modal');
    if (closeDeleteConfirmModalBtn) {
        closeDeleteConfirmModalBtn.addEventListener('click', window.closeManageModals);
    }

    const deleteBtn = document.getElementById('delete-category-btn');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', () => {
            categoryManageModal.classList.remove('show');
            deleteConfirmModal.classList.add('show');
        });
    }
    // Confirm Delete Button
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', window.deleteCategory);
    }

    // Cancel Delete Button
    const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
    if (cancelDeleteBtn) {
        cancelDeleteBtn.addEventListener('click', window.closeManageModals);
    }

    const backBtn = document.getElementById('back-to-categories');
    if (backBtn) {
        backBtn.addEventListener('click', goBackToCategories);
    }

    if (ytSearchBtn) {
        ytSearchBtn.addEventListener('click', () => {
            const query = ytSearchQuery.value.trim() || titleInput.value.trim();
            if (query) {
                window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, '_blank');
            } else {
                alert('검색어를 입력하거나 제목을 입력해주세요.');
            }
        });
    }

    if (aiBtn) {
        aiBtn.addEventListener('click', async () => {
            let url = urlInput.value.trim();
            if (!url) return alert('URL 또는 텍스트를 입력해주세요.');

            // URL 정규화
            if (!url.startsWith('http') && !url.includes(' ')) {
                url = 'https://' + url;
            }

            // YouTube Shorts 및 단축 URL 변환
            if (url.includes('youtube.com/shorts/')) {
                url = url.replace('youtube.com/shorts/', 'youtube.com/watch?v=');
            } else if (url.includes('youtu.be/')) {
                const id = url.split('youtu.be/')[1].split('?')[0];
                url = `https://www.youtube.com/watch?v=${id}`;
            }

            aiBtn.innerText = '분석 중...';
            aiBtn.disabled = true;
            try {
                let extraContext = '';
                // YouTube URL인 경우 OEmbed로 제목 가져오기 시도
                if (url.includes('youtube.com') || url.includes('youtu.be')) {
                    try {
                        const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
                        const res = await fetch(oembedUrl);
                        if (res.ok) {
                            const data = await res.json();
                            if (data.title) {
                                extraContext = `Video Title: "${data.title}"`;
                                console.log('Fetched Title:', data.title);
                            }
                        }
                    } catch (err) {
                        console.warn('OEmbed fetch failed:', err);
                    }
                }

                const prompt = `Analyze this content: "${url}". 
                ${extraContext ? `Context from URL: ${extraContext}` : ''}
                
                Task:
                1. If it's a YouTube URL, use the provided "Video Title" (if available) or try to infer the topic from the URL.
                2. If it's a general URL, summarize the page title or main topic.
                3. If it's plain text, summarize it.
                4. Extract 5-10 detailed and hierarchical hashtags. Include broad category tags, specific subject tags, and descriptive attribute tags.
                   - Example for "Steamed Egg": ["#cooking", "#homecooking", "#koreanfood", "#eggrecipe", "#steamedegg", "#easyrecipe", "#sidedish"]
                   - Make them diverse and specific.
                
                Constraint:
                - Return ONLY a JSON object. Do not include markdown formatting like \`\`\`json.
                
                Output Format:
                {"title": "Korean Title (max 20 chars)", "category": "One of: 요리, 청소, 건강, 생활, 기타", "tags": ["#tag1", "#tag2", "#tag3"]}
                
                Example: {"title": "초간단 전자레인지 계란찜", "category": "요리", "tags": ["#요리", "#집밥", "#계란요리", "#전자레인지레시피", "#초간단", "#자취요리"]}`;

                // Gemini 우선 사용
                if (state.geminiApiKey) {
                    let modelName = state.selectedTextModel || 'gemini-1.5-flash';

                    if (modelName.startsWith('models/')) {
                        modelName = modelName.replace('models/', '');
                    }

                    if (modelName.includes('gemini-1.5-flash')) {
                        modelName = 'gemini-1.5-flash';
                    }

                    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${state.geminiApiKey}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
                    });
                    const data = await response.json();
                    if (data.error) throw new Error(data.error.message);

                    const text = data.candidates[0].content.parts[0].text;
                    const jsonMatch = text.match(/\{[\s\S]*\}/);
                    if (!jsonMatch) throw new Error('AI 응답에서 JSON을 찾을 수 없습니다.');

                    const json = JSON.parse(jsonMatch[0]);
                    titleInput.value = json.title || '';

                    // [NEW] Set Tags to Input
                    if (json.tags && Array.isArray(json.tags)) {
                        const tagsInput = document.getElementById('tip-tags');
                        if (tagsInput) {
                            tagsInput.value = json.tags.join(' ');
                        }
                    }

                    // [FIX] 카테고리 자동 선택 로직 추가
                    if (json.category) {
                        const categorySelect = document.getElementById('tip-category');
                        if (categorySelect) {
                            let found = false;
                            // 1. 텍스트 매칭 시도 (옵션 텍스트에 AI 제안 카테고리가 포함되거나 그 반대인 경우)
                            for (let i = 0; i < categorySelect.options.length; i++) {
                                const optionText = categorySelect.options[i].text; // 예: "🍳 요리"
                                // 이모지 제외하고 매칭하기 위해 정규식 사용 가능하지만, includes로 간단히 처리 시도
                                if (optionText.includes(json.category)) {
                                    categorySelect.value = categorySelect.options[i].value;
                                    found = true;
                                    break;
                                }
                            }

                            // 2. 매칭 실패 시 로그
                            if (!found) {
                                console.warn('[AI] Recommended category not found in list:', json.category);
                            }
                        }
                    }

                    aiBtn.innerText = '완료!';
                    setTimeout(() => aiBtn.innerText = 'AI 요약', 2000);
                } else {
                    throw new Error('Gemini API Key가 없습니다. 설정에서 키를 등록해주세요.');
                }
            } catch (e) {
                console.error(e);
                let msg = e.message;
                if (msg.includes('429') || msg.includes('quota')) {
                    msg = 'AI 사용량이 초과되었습니다. 잠시 후 다시 시도하거나, 설정에서 다른 API 키를 사용해주세요.';
                }
                alert('AI 분석 실패: ' + msg);
                aiBtn.innerText = 'AI 요약';
            } finally {
                aiBtn.disabled = false;
            }
        });
    }

    // 로고 클릭시 홈으로
    const logoBtn = document.getElementById('logo-home-btn');
    if (logoBtn) {
        logoBtn.addEventListener('click', () => {
            state.view = 'my';
            state.subView = 'categories';
            state.currentCategory = null;
            renderView();
        });
    }

    // Settings Modal Events
    const closeSettingsBtn = document.getElementById('close-settings-modal');
    const saveApiKeyBtn = document.getElementById('save-api-key-btn');
    const openaiInput = document.getElementById('openai-api-key-input');
    const geminiInput = document.getElementById('gemini-api-key-input');
    const settingsModal = document.getElementById('settings-modal-overlay');

    if (closeSettingsBtn) {
        closeSettingsBtn.addEventListener('click', () => {
            settingsModal.classList.remove('show');
        });
    }

    if (saveApiKeyBtn) {
        saveApiKeyBtn.addEventListener('click', () => {
            const openaiKey = openaiInput.value.trim();
            const geminiKey = geminiInput.value.trim();

            localStorage.setItem('honeytip_openai_key', openaiKey);
            localStorage.setItem('honeytip_gemini_key', geminiKey);

            state.openaiApiKey = openaiKey;
            state.geminiApiKey = geminiKey;

            // 모델 설정 저장
            saveModelPreferences();

            const openaiVisible = !openaiInput.closest('.input-group').classList.contains('hidden');
            const geminiVisible = !geminiInput.closest('.input-group').classList.contains('hidden');

            if (openaiVisible && openaiKey) {
                setActiveService('openai');
            } else if (geminiVisible && geminiKey) {
                setActiveService('gemini');
            }

            alert('설정이 저장되었습니다.');
            settingsModal.classList.remove('show');
            updateServiceButtons();
        });
    }

    // Gemini 모델 관련 이벤트
    if (geminiInput) {
        geminiInput.addEventListener('input', onGeminiApiKeyInput);
    }

    const textModelSelect = document.getElementById('gemini-text-model');
    const imageModelSelect = document.getElementById('gemini-image-model');
    const refreshModelsBtn = document.getElementById('refresh-models-btn');

    if (textModelSelect) {
        textModelSelect.addEventListener('change', saveModelPreferences);
    }
    if (imageModelSelect) {
        imageModelSelect.addEventListener('change', saveModelPreferences);
    }
    if (refreshModelsBtn) {
        refreshModelsBtn.addEventListener('click', refreshModelList);
    }

    // Tip Edit Modal Events
    const closeTipEditModalBtn = document.getElementById('close-tip-edit-modal');
    const cancelTipEditBtn = document.getElementById('cancel-tip-edit-btn');
    const saveTipEditBtn = document.getElementById('save-tip-edit-btn');
    const deleteTipBtn = document.getElementById('delete-tip-btn');

    if (closeTipEditModalBtn) {
        closeTipEditModalBtn.addEventListener('click', closeTipEditModal);
    }
    if (cancelTipEditBtn) {
        cancelTipEditBtn.addEventListener('click', closeTipEditModal);
    }
    if (saveTipEditBtn) {
        saveTipEditBtn.addEventListener('click', saveTipChanges);
    }
    if (deleteTipBtn) {
        deleteTipBtn.addEventListener('click', deleteTip);
    }
}
// ========== Custom Category Creation ==========
export function showCustomCategoryInputInModal() {
    const categoryOptions = document.getElementById('category-options');
    if (!categoryOptions) return;

    categoryOptions.innerHTML = `
        <div class="custom-category-form">
            <div class="custom-form-header">
                <h3>카테고리 만들기</h3>
                <p>나만의 카테고리를 추가해보세요</p>
            </div>
            <input type="text" id="custom-category-name" placeholder="카테고리 이름 입력" maxlength="10">
            <div class="custom-category-actions">
                <button class="cancel-btn" id="cancel-custom-creation-btn">취소</button>
                <button class="confirm-btn" id="confirm-custom-creation-btn">추가</button>
            </div>
        </div>
    `;

    // 취소 버튼 이벤트 연결
    const cancelBtn = document.getElementById('cancel-custom-creation-btn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            if (window.openCategoryModal && window.currentSlotIndex !== null) {
                window.openCategoryModal(window.currentSlotIndex);
            }
        });
    }

    // 추가 버튼 이벤트 연결
    const confirmBtn = document.getElementById('confirm-custom-creation-btn');
    if (confirmBtn) {
        // 기존 리스너 제거 (중복 방지)
        const newBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);

        newBtn.addEventListener('click', () => {
            if (window.createCustomCategory) {
                window.createCustomCategory();
            } else {
                alert('오류: 카테고리 생성 함수를 찾을 수 없습니다.');
            }
        });
    }

    // 엔터키 입력 지원
    const input = document.getElementById('custom-category-name');
    if (input) {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                if (window.createCustomCategory) window.createCustomCategory();
            }
        });
        input.focus();
    }
}


export async function createCustomCategory() {
    console.log('[DEBUG] createCustomCategory called');
    try {
        const input = document.getElementById('custom-category-name');
        if (!input) {
            console.error('[DEBUG] Input element not found');
            return;
        }
        const name = input.value.trim();

        if (!name) {
            alert('카테고리 이름을 입력해주세요.');
            return;
        }

        // 로딩 UI 표시
        const formContainer = document.querySelector('.custom-category-form');
        if (formContainer) {
            formContainer.style.position = 'relative';
            formContainer.innerHTML += `
            <div class="loading-overlay">
                <div class="spinner"></div>
                <div class="loading-text">AI가 카테고리를 꾸미는 중...</div>
            </div>
        `;
        }

        // [FIX] Define keyword map globally for consistent English prompts
        const keywordToData = {
            '청소': { emoji: '🧹', en: 'cleaning' },
            '정리': { emoji: '📦', en: 'organizing' },
            '요리': { emoji: '🍳', en: 'cooking' },
            '음식': { emoji: '🍽️', en: 'food' },
            '인테리어': { emoji: '🪴', en: 'interior design' },
            '가구': { emoji: '🛋️', en: 'furniture' },
            '재테크': { emoji: '💸', en: 'finance' },
            '돈': { emoji: '💰', en: 'money' },
            '쇼핑': { emoji: '🛒', en: 'shopping' },
            '건강': { emoji: '💪', en: 'health' },
            '운동': { emoji: '🏃', en: 'exercise' },
            '뷰티': { emoji: '💄', en: 'beauty' },
            '패션': { emoji: '👗', en: 'fashion' },
            '여행': { emoji: '✈️', en: 'travel' },
            '자동차': { emoji: '🚗', en: 'car' },
            '앱': { emoji: '📱', en: 'app' },
            'IT': { emoji: '💻', en: 'technology' },
            '생산성': { emoji: '⚡', en: 'productivity' },
            '문화': { emoji: '🎭', en: 'culture' },
            '취미': { emoji: '🎨', en: 'hobby' },
            '독서': { emoji: '📚', en: 'reading' },
            '음악': { emoji: '🎵', en: 'music' },
            '영화': { emoji: '🎬', en: 'movie' },
            '게임': { emoji: '🎮', en: 'gaming' },
            '반려동물': { emoji: '🐾', en: 'pet' },
            '육아': { emoji: '👶', en: 'parenting' },
            '교육': { emoji: '📖', en: 'education' },
            '사진': { emoji: '📷', en: 'photography' },
            '코딩': { emoji: '💻', en: 'coding' },
            '디자인': { emoji: '🎨', en: 'design' },
            '글쓰기': { emoji: '✍️', en: 'writing' }
        };
        const defaultEmojis = ['✨', '💡', '⭐', '🎯', '📌', '🔖', '💎', '🌟'];

        let matchedEmoji = null;
        let matchedEnglish = 'abstract'; // Default English keyword

        for (const [keyword, data] of Object.entries(keywordToData)) {
            if (name.includes(keyword)) {
                matchedEmoji = data.emoji;
                matchedEnglish = data.en;
                break;
            }
        }

        let emoji = matchedEmoji || defaultEmojis[Math.floor(Math.random() * defaultEmojis.length)];
        let image = 'https://placehold.co/600x400/e0e0e0/333333?text=No+Image'; // 기본 이미지 (Placeholder)

        // 1. AI 생성 시도 (Gemini 우선)
        let aiSuccess = false;

        if (state.geminiApiKey) {
            try {
                const assets = await generateCategoryAssetsWithGemini(name);
                if (assets) {
                    emoji = assets.emoji || emoji;
                    if (assets.imagePrompt) {
                        try {
                            const base64Image = await generateImageWithGeminiAPI(assets.imagePrompt);
                            image = `data:image/jpeg;base64,${base64Image}`;
                        } catch (imgError) {
                            if (imgError.message && imgError.message.startsWith('POLLINATIONS:')) {
                                image = imgError.message.replace('POLLINATIONS:', '');
                            } else {
                                console.error('Imagen Generation Failed:', imgError);
                                // [FIX] Use Lorem Picsum for reliable fallback (seed based)
                                const seed = Math.floor(Math.random() * 1000);
                                image = `https://picsum.photos/seed/${seed}/600/400`;
                            }
                        }
                    }
                    aiSuccess = true;
                }
            } catch (e) {
                console.error('Gemini Generation Failed:', e);
            }
        }

        // 2. AI 실패 시 또는 키 없을 시 로컬 폴백 (Unsplash Keywords 사용 - 관련성 높임)
        if (!aiSuccess) {
            // [FIX] Fallback to Unsplash with category name as keyword for better relevance
            // Use 'matchedEnglish' which is mapped from English keywords, or the korean name itself if no match
            const query = matchedEnglish !== 'abstract' ? matchedEnglish : name;
            const seed = Math.floor(Math.random() * 1000);

            // Try to use a relevant Unsplash Source URL
            image = `https://source.unsplash.com/featured/?${encodeURIComponent(query)}`;

            // Unsplash Source API is deprecated/unreliable, let's use Pollinations as a reliable fallback for keyword generation
            // even without API key, Pollinations works for everyone.
            const encodedPrompt = encodeURIComponent(`high quality, aesthetic, ${matchedEnglish}, ${name}, wallpaper`);
            image = `https://pollinations.ai/p/${encodedPrompt}?width=600&height=400&nologo=true&seed=${seed}&model=flux`;

            console.log('[Fallback] Using Pollinations fallback for relevancy because AI failed or no key:', image);
        }

        // 커스텀 카테고리 생성
        const customId = 'custom_' + Date.now();
        const customCategory = {
            id: customId,
            name: name, // [FIX] Store name only
            icon: emoji, // [FIX] Store emoji separately
            desc: '나만의 카테고리',
            image: image,
            isCustom: true
        };

        // 커스텀 카테고리 저장
        const customCategories = JSON.parse(localStorage.getItem('customCategories') || '[]');
        customCategories.push(customCategory);
        localStorage.setItem('customCategories', JSON.stringify(customCategories));

        // 슬롯에 할당 (빈 슬롯이 있으면)
        const emptySlotIndex = state.bentoSlots.findIndex(slot => slot === null);
        if (emptySlotIndex !== -1) {
            state.bentoSlots[emptySlotIndex] = customId;
            saveBentoSlots();
        }

        // 카테고리 모달 닫기
        const categoryModal = document.getElementById('category-modal-overlay');
        if (categoryModal) {
            categoryModal.classList.remove('show');
        }

        // 벤토 그리드 새로고침
        renderBentoGrid();

        // [NEW] 드롭다운 업데이트 및 새 카테고리 자동 선택
        console.log('[DEBUG] Updating dropdowns for new category:', customId);
        updateCategoryDropdown();

        // 약간의 지연을 주어 DOM 업데이트 후 선택되도록 함
        setTimeout(() => {
            // 팁 추가 모달의 드롭다운 선택
            const tipCategorySelect = document.getElementById('tip-category');
            if (tipCategorySelect) {
                console.log('[DEBUG] Setting tip-category value to:', customId);
                tipCategorySelect.value = customId;

                // 만약 선택이 안되었다면 (옵션이 아직 없을 경우)
                if (tipCategorySelect.value !== customId) {
                    console.warn('[DEBUG] Failed to set value immediately. Retrying...');
                    // 옵션이 있는지 확인
                    const option = tipCategorySelect.querySelector(`option[value="${customId}"]`);
                    if (!option) {
                        console.error('[DEBUG] Option not found in dropdown!');
                    }
                }
            }

            // 팁 수정 모달의 드롭다운 선택
            const editTipCategorySelect = document.getElementById('edit-tip-category');
            if (editTipCategorySelect) {
                editTipCategorySelect.value = customId;
            }
        }, 50);

        // 성공 메시지 (제거됨)
        // alert(`"${customCategory.name}" 카테고리가 생성되고 선택되었습니다!`);
    } catch (e) {
        console.error('[DEBUG] Error in createCustomCategory:', e);
        alert('카테고리 생성 중 오류가 발생했습니다: ' + e.message);
    } finally {
        // [FIX] 로딩 UI 제거
        const formContainer = document.querySelector('.custom-category-form');
        if (formContainer) {
            const loadingOverlay = formContainer.querySelector('.loading-overlay');
            if (loadingOverlay) {
                loadingOverlay.remove();
            }
            formContainer.style.position = ''; // Reset position
        }
    }
}


// [NEW] Pinterest-Style Detail Modal
export function openTipDetailModal(tipId) {
    // Ensure ID is number if needed (mock data uses numbers)
    const tip = state.tips.find(t => t.id == tipId);
    if (!tip) return;

    // Create or Get Modal Overlay
    let modal = document.getElementById('tip-detail-modal-overlay');

    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'tip-detail-modal-overlay';
        modal.className = 'modal-overlay';
        // Add basic structure
        modal.innerHTML = `
            <style>
                .detail-container-box { padding: 40px; }
                .detail-title { font-size: 2.2rem; }
                .detail-link-btn { height: 56px; font-size: 1.1rem; }
                
                /* Clean Image Box (No Overlay Actions) */
                .detail-image-box { 
                    border-radius: 24px; 
                    box-shadow: 0 8px 30px rgba(0,0,0,0.1); 
                    position: relative; 
                    overflow: hidden; 
                }

                .detail-gap { gap: 40px; }
                
                /* Distinct Tag Style (Hashtag style) */
                .detail-tag {
                    color: #555;
                    font-size: 0.95rem;
                    font-weight: 500;
                    text-decoration: none;
                    margin-right: 8px;
                    transition: color 0.2s;
                    cursor: pointer;
                }
                .detail-tag:hover { color: #333; text-decoration: underline; }

                /* Action Buttons (Outside Image) */
                .detail-actions-row {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 2rem;
                    margin-top: 1rem;
                }
                .action-btn-pill {
                    flex: 1;
                    height: 52px;
                    border-radius: 12px;
                    border: 1px solid #eee;
                    background: white;
                    font-weight: 700;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 8px;
                    cursor: pointer;
                    transition: all 0.2s;
                    color: #333;
                    font-size: 1rem;
                }
                .action-btn-pill:hover { background: #f9f9f9; transform: translateY(-2px); }
                .action-btn-pill.like-active { border-color: #ff4b4b; color: #ff4b4b; background: #fff0f0; }
                .action-btn-pill.save-active { border-color: #FFB300; color: #FFB300; background: #fff8e1; }
                
                /* Sticky Close Button */
                .sticky-close-wrapper {
                    position: sticky;
                    top: 0;
                    right: 0;
                    z-index: 1000;
                    display: flex;
                    justify-content: flex-end;
                    padding: 16px;
                    pointer-events: none; 
                }
                .close-detail-btn {
                    pointer-events: auto;
                    background: rgba(255,255,255,0.9);
                    border: none;
                    border-radius: 50%;
                    width: 44px;
                    height: 44px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                    backdrop-filter: blur(4px);
                }
                
                @media (max-width: 768px) {
                    .detail-container-box { padding: 24px; }
                    .detail-title { font-size: 1.6rem !important; margin-bottom: 0.8rem !important; }
                    .detail-link-btn { height: 50px !important; font-size: 1rem !important; }
                    .detail-image-box { border-radius: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
                    .detail-gap { gap: 24px; }
                    .detail-tags { margin-bottom: 1rem !important; }
                    .detail-header-row { margin-bottom: 0.5rem !important; }
                    .category-badge { font-size: 0.85rem !important; padding: 6px 12px !important; }
                    .action-btn-pill { height: 48px; font-size: 0.95rem; }
                }
            </style>
            <div class="modal-content" style="max-width: 900px; width: 90%; max-height: 90vh; overflow-y: auto; padding: 0; background: white; border-radius: 24px; position: relative;">
                
                <!-- Sticky Close Button Area -->
                <div class="sticky-close-wrapper">
                    <button class="close-detail-btn">
                        <i class="ph-bold ph-x" style="font-size: 1.4rem; color: #333;"></i>
                    </button>
                </div>

                <div class="detail-container">
                    <div class="detail-layout" style="display: flex; flex-direction: column;">
                        
                        <!-- Main Content -->
                        <div class="detail-main detail-container-box" style="display: flex; flex-direction: column; width: 100%; box-sizing: border-box; padding-top: 0;">
                            
                            <div class="detail-gap" style="display: flex; flex-wrap: wrap;">
                                <!-- Image Side (Left) -->
                                <div class="detail-image-wrapper" style="flex: 1; min-width: 280px;">
                                    <div class="detail-image-box">
                                        <img id="detail-img" src="" style="width: 100%; display: block; object-fit: cover;">
                                        <!-- No Overlay Actions -->
                                    </div>
                                </div>

                                <!-- Content Side (Right) -->
                                <div class="detail-info-wrapper" style="flex: 1; min-width: 280px; display: flex; flex-direction: column;">
                                    
                                    <div class="detail-header" style="margin-bottom: auto;">
                                        <div class="detail-header-row" style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
                                            <span id="detail-category" class="category-badge" style="font-size: 1rem; padding: 8px 16px; border-radius: 100px; background: #f0f0f0; color: #555; font-weight: 600;">Category</span>
                                            
                                            <!-- Edit Button -->
                                            <button id="detail-edit-btn" style="display: none; background: none; border: none; cursor: pointer; color: #888; text-decoration: underline; font-size: 0.9rem;">
                                                수정
                                            </button>
                                        </div>

                                        <h2 id="detail-title" class="detail-title" style="font-weight: 800; line-height: 1.3; margin-bottom: 1rem; color: #111;">Title</h2>
                                        
                                        <!-- Tags Area (Hashtags) -->
                                        <div id="detail-tags" class="detail-tags" style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 1.5rem;">
                                            <!-- Tags injected here -->
                                        </div>
                                    </div>

                                    <!-- Action Buttons Row (Re-introduced) -->
                                    <div class="detail-actions-row">
                                        <button id="detail-like-btn" class="action-btn-pill" title="좋아요">
                                            <i class="ph-bold ph-heart" style="font-size: 1.3rem;"></i>
                                            <span id="detail-like-count">0</span>
                                        </button>
                                        <button id="detail-save-btn" class="action-btn-pill" title="저장">
                                            <i class="ph-bold ph-bookmark-simple" style="font-size: 1.3rem;"></i>
                                            <span>저장</span>
                                        </button>
                                    </div>

                                    <!-- Main Action: View Tip Link -->
                                    <a id="detail-link-btn" href="#" target="_blank" class="detail-link-btn" style="display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; background: #333; border-radius: 100px; text-decoration: none; color: white; font-weight: 700; transition: transform 0.2s, background 0.2s; box-shadow: 0 8px 20px rgba(0,0,0,0.15);">
                                        <span>꿀팁 보러가기</span>
                                        <i class="ph-bold ph-arrow-up-right" style="font-size: 1.2rem;"></i>
                                    </a>
                                </div>
                            </div>

                        </div>

                        <!-- Bottom Section: Related Tips -->
                        <div class="related-section detail-container-box" style="padding-top: 0; background: white;">
                            <h3 style="font-size: 1.1rem; font-weight: 700; margin-bottom: 1rem; text-align: center; color: #666;">이런 꿀팁은 어때요?</h3>
                            <div id="related-grid" style="column-count: 4; column-gap: 12px; width: 100%;">
                                <!-- Related items -->
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // Close Logic
        const closeBtn = modal.querySelector('.close-detail-btn');
        closeBtn.onclick = () => {
            modal.classList.remove('show');
            renderView(); // Refresh main list to show updated likes/saved
        };
        modal.onclick = (e) => {
            if (e.target === modal) {
                modal.classList.remove('show');
                renderView(); // Refresh main list to show updated likes/saved
            }
        };
    }

    // --- Populate Modal Data ---

    // Image
    const imgEl = modal.querySelector('#detail-img');
    imgEl.src = tip.thumb;
    imgEl.onerror = () => { imgEl.src = 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=600&h=400'; };

    // Text Content
    modal.querySelector('#detail-title').textContent = tip.title;
    modal.querySelector('#detail-category').textContent = getCategoryName(tip.category);

    // Edit Button Visibility
    const editBtn = modal.querySelector('#detail-edit-btn');
    if (tip.type === 'my') {
        editBtn.style.display = 'block';
        editBtn.onclick = () => {
            modal.classList.remove('show');
            // Slightly delay to allow modal transition
            setTimeout(() => { if (window.openTipEditModal) window.openTipEditModal(tip.id); }, 200);
        };
    } else {
        editBtn.style.display = 'none';
    }

    // Tags (Updated styling to text hashtags)
    const tagsContainer = modal.querySelector('#detail-tags');
    tagsContainer.innerHTML = '';

    // If we have AI generated tags, show them. If not, maybe use category name as a tag.
    let tagsToShow = tip.tags || [];
    if (tagsToShow.length === 0) {
        // Fallback tags (Pinterest experience needs tags!)
        tagsToShow = ['#' + getCategoryName(tip.category)];
    }

    tagsToShow.forEach(tag => {
        const span = document.createElement('span');
        span.textContent = tag.startsWith('#') ? tag : '#' + tag;
        span.className = 'detail-tag'; // Use CSS class
        // Removed inline styles for background/padding
        tagsContainer.appendChild(span);
    });

    // --- Action Buttons State (Pill Style) ---

    // Like
    const likeBtn = modal.querySelector('#detail-like-btn'); // Re-select fresh from DOM

    const updateLikeState = () => {
        const currentTip = state.tips.find(t => t.id == tip.id); // Re-find tip to get latest state
        if (!currentTip) return;

        const icon = likeBtn.querySelector('i');
        const count = likeBtn.querySelector('#detail-like-count');

        count.textContent = currentTip.likes || 0;

        // Use explicit 'liked' property for state
        if (currentTip.liked) {
            likeBtn.classList.add('like-active');
            icon.className = 'ph-fill ph-heart';
        } else {
            likeBtn.classList.remove('like-active');
            icon.className = 'ph-bold ph-heart';
        }
    };
    updateLikeState();

    // Use onclick to overwrite previous handler (simpler than cloneNode)
    likeBtn.onclick = (e) => {
        e.stopPropagation();
        if (window.toggleLike) {
            window.toggleLike(tip.id, true); // Pass true to skip main view render
            updateLikeState();
        } else {
            console.error('toggleLike function not found');
        }
    };

    // Save
    const saveBtn = modal.querySelector('#detail-save-btn');

    const updateSaveState = () => {
        const currentTip = state.tips.find(t => t.id == tip.id);
        if (!currentTip) return;

        const icon = saveBtn.querySelector('i');
        const text = saveBtn.querySelector('span');

        if (currentTip.saved) {
            saveBtn.classList.add('save-active');
            icon.className = 'ph-fill ph-bookmark-simple';
            text.textContent = '저장됨';
        } else {
            saveBtn.classList.remove('save-active');
            icon.className = 'ph-bold ph-bookmark-simple';
            text.textContent = '저장';
        }
    };
    updateSaveState();

    saveBtn.onclick = (e) => {
        e.stopPropagation();
        if (window.toggleSave) {
            window.toggleSave(tip.id, true); // Pass true to skip main view render
            updateSaveState();
        } else {
            console.error('toggleSave function not found');
        }
    };

    // Link Button Logic
    const linkBtn = modal.querySelector('#detail-link-btn');
    // Set href always (Default to # if missing)
    linkBtn.href = tip.url ? tip.url : '#';

    // Always show use style display explicitly
    linkBtn.style.display = 'flex';

    // Open
    modal.querySelector('.modal-content').scrollTop = 0; // Reset scroll position
    modal.classList.add('show');

    // Load Related Content
    renderRelatedTips(tip, modal.querySelector('#related-grid'));
}

// ========== Auth Logic (Mock) ==========
export function checkLoginState() {
    const user = localStorage.getItem('currentUser');
    const loginBtn = document.getElementById('header-login-btn');
    const userNameSpan = document.getElementById('header-user-name');

    if (user && userNameSpan && loginBtn) {
        userNameSpan.textContent = user;
        loginBtn.style.background = 'rgba(255, 179, 0, 0.2)'; // Gold tint
        loginBtn.style.borderColor = '#FFB300';
        loginBtn.style.fontWeight = '700';
    } else if (userNameSpan && loginBtn) {
        userNameSpan.textContent = '로그인';
        loginBtn.style.background = 'rgba(255,255,255,0.2)';
        loginBtn.style.borderColor = 'rgba(255,255,255,0.3)';
        loginBtn.style.fontWeight = '400';
    }
}

function setupAuthEvents() {
    console.log('[Auth] Setting up auth events...');
    const loginBtn = document.getElementById('header-login-btn');
    const loginModal = document.getElementById('login-modal-overlay');
    const closeLoginBtn = document.getElementById('close-login-modal');
    const loginForm = document.getElementById('login-form');

    // Initial check
    checkLoginState();

    // Expose globally for HTML onclick
    window.openLoginModal = () => {
        console.log('[Auth] openLoginModal triggered.');
        const user = localStorage.getItem('currentUser');
        if (user) {
            if (confirm('로그아웃 하시겠습니까?')) {
                localStorage.removeItem('currentUser');
                checkLoginState();
            }
        } else {
            const loginModal = document.getElementById('login-modal-overlay');
            if (loginModal) {
                loginModal.classList.add('show');
                setTimeout(() => {
                    const input = document.getElementById('login-username');
                    if (input) input.focus();
                }, 100);
            } else {
                console.error('[Auth] Login Modal not found');
                alert('로그인 창을 찾을 수 없습니다. 페이지를 새로고침 해주세요.');
            }
        }
    };

    if (loginBtn) {
        console.log('[Auth] Login button found. Attaching listener.');
        loginBtn.onclick = (e) => {
            e.preventDefault();
            window.openLoginModal();
        };
    } else {
        console.error('[Auth] Login button NOT found!');
    }

    if (closeLoginBtn && loginModal) {
        closeLoginBtn.onclick = () => loginModal.classList.remove('show');
        loginModal.onclick = (e) => {
            if (e.target === loginModal) loginModal.classList.remove('show');
        };
    }

    if (loginForm) {
        loginForm.onsubmit = (e) => {
            e.preventDefault();
            const usernameInput = document.getElementById('login-username');
            const username = usernameInput.value.trim();

            if (username) {
                localStorage.setItem('currentUser', username);
                if (loginModal) loginModal.classList.remove('show');
                checkLoginState();

                // Reset input
                usernameInput.value = '';
                alert('환영합니다, ' + username + '님!');
            }
        };
    }
}

function renderRelatedTips(currentTip, container) {
    container.innerHTML = '';

    // Find related tips: Match Tags OR Match Category OR Title Keywords
    const related = state.tips.filter(t => {
        if (t.id == currentTip.id) return false;

        let score = 0;

        // 1. Tag Match (Medium value)
        if (currentTip.tags && t.tags) {
            const matches = t.tags.filter(tag => currentTip.tags.includes(tag));
            score += matches.length * 2;
        }

        // 2. Category Match (Base value)
        if (t.category === currentTip.category) {
            score += 1;
        }

        // 3. Title Keyword Match (High value - Finds text similarity)
        // Simple tokenization: split by space, remove special chars, filter short words
        const clean = (str) => str.replace(/[^\w\s가-힣]/g, '').toLowerCase().split(/\s+/).filter(w => w.length > 1);
        const currentKeywords = clean(currentTip.title || '');
        const targetKeywords = clean(t.title || '');

        const keywordMatches = targetKeywords.filter(k => currentKeywords.includes(k));
        score += keywordMatches.length * 3; // Give high weight to direct title matches

        t._score = score;
        return score > 0;
    }).sort((a, b) => b._score - a._score).slice(0, 16);

    if (related.length === 0) {
        // [FIX] Reset grid layout for empty state to prevent text squashing
        container.style.columnCount = 'auto';
        container.style.display = 'flex';
        container.style.justifyContent = 'center';
        container.style.alignItems = 'center';
        container.style.minHeight = '100px';
        container.innerHTML = '<p style="color: #999; font-size: 0.95rem;">관련된 꿀팁이 없습니다.</p>';
        return;
    }

    // Restore grid layout if it was reset
    container.style.display = 'block';
    container.style.columnCount = window.innerWidth <= 768 ? '2' : '4';

    related.forEach(item => {
        const el = document.createElement('div');
        // Reduced bottom margin (10px) and border-radius (12px)
        el.style.cssText = 'break-inside: avoid; margin-bottom: 10px; border-radius: 12px; overflow: hidden; cursor: pointer; transition: transform 0.2s; position: relative;';
        el.onmouseenter = () => el.style.transform = 'translateY(-2px)';
        el.onmouseleave = () => el.style.transform = 'translateY(0)';
        el.onclick = () => {
            openTipDetailModal(item.id);
        };

        el.innerHTML = `
            <div style="position: relative;">
                <img src="${item.thumb}" style="width: 100%; display: block; border-radius: 12px;" onerror="this.src='https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=600&h=400'">
                <h4 style="font-size: 0.8rem; font-weight: 600; margin: 6px 2px; color: #333; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${item.title}</h4>
            </div>
        `;
        container.appendChild(el);
    });
}
window.openTipDetailModal = openTipDetailModal;
