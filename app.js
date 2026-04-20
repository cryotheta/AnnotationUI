import { F_CODES } from './diagnoses.js';

// Application State
let state = {
    records: [],
    currentIndex: 0,
    uidColumn: null,
    textColumn: null
};

// DOM Elements
const views = {
    upload: document.getElementById('upload-view'),
    config: document.getElementById('config-view'),
    annotation: document.getElementById('annotation-view')
};

const dom = {
    dropZone: document.getElementById('drop-zone'),
    fileInput: document.getElementById('file-input'),
    
    uidSelect: document.getElementById('uid-select'),
    textSelect: document.getElementById('text-select'),
    startBtn: document.getElementById('start-btn'),
    
    backBtn: document.getElementById('back-btn'),
    exportBtn: document.getElementById('export-btn'),
    prevBtn: document.getElementById('prev-btn'),
    nextBtn: document.getElementById('next-btn'),
    
    progressText: document.getElementById('progress-text'),
    progressFill: document.getElementById('progress-fill'),
    
    recordUid: document.getElementById('record-uid'),
    clinicalText: document.getElementById('clinical-text'),
    
    primaryBox: document.getElementById('primary-diagnosis'),
    secondaryList: document.getElementById('secondary-list'),
    secondarySearch: document.getElementById('secondary-search'),
    
    paginationBubbles: document.getElementById('pagination-bubbles')
};

// Initialize
function init() {
    // Initialize Icons
    lucide.createIcons();
    
    // Bind Events
    setupUploadHandlers();
    setupConfigHandlers();
    setupAnnotationHandlers();
    
    // Populate codes
    populatePrimaryDropdown();
    populateSecondaryList();
}

// ---------------- View Management ---------------- //
function switchView(viewName) {
    Object.values(views).forEach(el => el.classList.remove('active'));
    views[viewName].classList.add('active');
}

// ---------------- 1. Upload Logic ---------------- //
function setupUploadHandlers() {
    dom.dropZone.addEventListener('click', () => dom.fileInput.click());
    
    dom.dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dom.dropZone.classList.add('dragover');
    });
    
    dom.dropZone.addEventListener('dragleave', () => {
        dom.dropZone.classList.remove('dragover');
    });
    
    dom.dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dom.dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    dom.fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
            handleFile(e.target.files[0]);
        }
    });
}

function handleFile(file) {
    if (!file.name.endsWith('.csv')) {
        alert("Please upload a CSV file.");
        return;
    }

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: function(results) {
            if (results.errors.length) {
                console.warn("CSV parse errors", results.errors);
            }
            
            state.records = results.data;
            const headers = results.meta.fields;
            
            if (!headers || headers.length === 0) {
                alert("Could not detect headers in CSV.");
                return;
            }

            // Populate Config Dropdowns
            dom.uidSelect.innerHTML = '<option value="">Select a column...</option>';
            dom.textSelect.innerHTML = '<option value="">Select a column...</option>';
            
            headers.forEach(h => {
                const opt1 = document.createElement('option');
                opt1.value = h;
                opt1.textContent = h;
                dom.uidSelect.appendChild(opt1);

                const opt2 = document.createElement('option');
                opt2.value = h;
                opt2.textContent = h;
                dom.textSelect.appendChild(opt2);
            });

            switchView('config');
        }
    });
}

// ---------------- 2. Config Logic ---------------- //
function setupConfigHandlers() {
    const validateConfig = () => {
        const uid = dom.uidSelect.value;
        const text = dom.textSelect.value;
        dom.startBtn.disabled = !(uid && text && uid !== text);
    };
    
    dom.uidSelect.addEventListener('change', validateConfig);
    dom.textSelect.addEventListener('change', validateConfig);
    
    dom.startBtn.addEventListener('click', () => {
        state.uidColumn = dom.uidSelect.value;
        state.textColumn = dom.textSelect.value;
        state.currentIndex = 0;
        
        switchView('annotation');
        renderPagination();
        loadRecord(0);
    });
}

// ---------------- 3. Annotation Logic ---------------- //
function setupAnnotationHandlers() {
    dom.backBtn.addEventListener('click', () => {
        if(confirm("Are you sure? Unexported changes will be lost.")) {
            switchView('upload');
            state.records = [];
            dom.fileInput.value = '';
        }
    });

    dom.exportBtn.addEventListener('click', () => {
        exportCSV();
    });

    dom.prevBtn.addEventListener('click', () => {
        saveCurrentState();
        if (state.currentIndex > 0) {
            loadRecord(state.currentIndex - 1);
        }
    });

    dom.nextBtn.addEventListener('click', () => {
        saveCurrentState();
        if (state.currentIndex < state.records.length - 1) {
            loadRecord(state.currentIndex + 1);
        }
    });

    dom.secondarySearch.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const items = dom.secondaryList.querySelectorAll('.checkbox-item');
        items.forEach(item => {
            const txt = item.textContent.toLowerCase();
            item.style.display = txt.includes(term) ? 'flex' : 'none';
        });
    });

    dom.primaryBox.addEventListener('change', () => {
        saveCurrentState();
    });

    dom.secondaryList.addEventListener('change', () => {
        saveCurrentState();
    });
}

function renderPagination() {
    dom.paginationBubbles.innerHTML = '';
    state.records.forEach((record, index) => {
        const btn = document.createElement('button');
        btn.className = 'bubble-btn';
        btn.textContent = index + 1;
        btn.onclick = () => {
            saveCurrentState();
            loadRecord(index);
        };
        dom.paginationBubbles.appendChild(btn);
    });
    updatePaginationState();
}

function updatePaginationState() {
    if (!dom.paginationBubbles.children.length) return;
    const bubbles = dom.paginationBubbles.children;
    for (let i = 0; i < state.records.length; i++) {
        const record = state.records[i];
        const btn = bubbles[i];
        
        btn.className = 'bubble-btn';
        if (record._primary_dx || record._secondary_dx) {
            btn.classList.add('annotated');
        }
        if (i === state.currentIndex) {
            btn.classList.add('active');
            btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
    }
}

function populatePrimaryDropdown() {
    F_CODES.forEach(group => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = group.category;
        
        group.codes.forEach(codeObj => {
            const opt = document.createElement('option');
            opt.value = codeObj.code;
            opt.textContent = `[${codeObj.code}] ${codeObj.name}`;
            optgroup.appendChild(opt);
        });
        
        dom.primaryBox.appendChild(optgroup);
    });
}

function populateSecondaryList() {
    F_CODES.forEach(group => {
        group.codes.forEach(codeObj => {
            const label = document.createElement('label');
            label.className = 'checkbox-item';
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = codeObj.code;
            
            const span = document.createElement('span');
            span.className = 'checkbox-label';
            span.innerHTML = `<span class="code-badge">${codeObj.code}</span> ${codeObj.name}`;
            
            label.appendChild(checkbox);
            label.appendChild(span);
            dom.secondaryList.appendChild(label);
        });
    });
}

function loadRecord(index) {
    state.currentIndex = index;
    const record = state.records[index];
    
    // Update UI
    dom.recordUid.textContent = `UID: ${record[state.uidColumn]}`;
    dom.clinicalText.textContent = record[state.textColumn] || 'No text available.';
    
    // Update progress
    dom.progressText.textContent = `Record ${index + 1} of ${state.records.length}`;
    const pct = ((index + 1) / state.records.length) * 100;
    dom.progressFill.style.width = `${pct}%`;

    // Button states
    dom.prevBtn.disabled = index === 0;
    
    if (index === state.records.length - 1) {
        dom.nextBtn.innerHTML = `Finish <i data-lucide="flag"></i>`;
    } else {
        dom.nextBtn.innerHTML = `Save & Next <i data-lucide="check"></i>`;
    }
    lucide.createIcons();

    // Restore saved selections
    dom.primaryBox.value = record._primary_dx || "";
    
    const secondaryArr = record._secondary_dx ? record._secondary_dx.split(';') : [];
    dom.secondaryList.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.checked = secondaryArr.includes(cb.value);
    });

    updatePaginationState();
}

function saveCurrentState() {
    const record = state.records[state.currentIndex];
    
    record._primary_dx = dom.primaryBox.value;
    
    const selectedSecondaries = Array.from(dom.secondaryList.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
    record._secondary_dx = selectedSecondaries.join(';');
    
    updatePaginationState();
}

function exportCSV() {
    // Optionally save the current screen before export
    saveCurrentState();
    
    const csvStr = Papa.unparse(state.records);
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "annotated_data.csv");
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

// Boot
init();
