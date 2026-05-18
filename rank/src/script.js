let imageIdCounter = 0;

document.addEventListener('DOMContentLoaded', () => {
    const unrankedContainer = document.getElementById('unranked');
    const fileInput = document.getElementById('fileInput');

    unrankedContainer.addEventListener('click', (e) => {
        if (e.target === unrankedContainer || e.target.classList.contains('empty-hint')) {
            fileInput.click();
        }
    });

    fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files);
    });

    unrankedContainer.addEventListener('dragover', (e) => {
        e.preventDefault();
    });

    unrankedContainer.addEventListener('drop', (e) => {
        e.preventDefault();
        if (e.dataTransfer.files.length > 0) {
            handleFiles(e.dataTransfer.files);
        }
    });
});

function toggleSettings() {
    const modal = document.getElementById('settingsModal');
    if (modal.classList.contains('show')) {
        modal.classList.remove('show');
    } else {
        modal.classList.add('show');
    }
}

function saveLabels() {
    const label1 = document.getElementById('label1').value;
    const label2 = document.getElementById('label2').value;
    const label3 = document.getElementById('label3').value;
    const label4 = document.getElementById('label4').value;
    const label5 = document.getElementById('label5').value;

    document.getElementById('label1-display').textContent = label1;
    document.getElementById('label2-display').textContent = label2;
    document.getElementById('label3-display').textContent = label3;
    document.getElementById('label4-display').textContent = label4;
    document.getElementById('label5-display').textContent = label5;

    toggleSettings();
}

function handleFiles(files) {
    const unrankedContainer = document.getElementById('unranked');
    const emptyHint = unrankedContainer.querySelector('.empty-hint');
    if (emptyHint) {
        emptyHint.remove();
    }

    Array.from(files).forEach(file => {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageItem = createImageItem(e.target.result, file.name);
                unrankedContainer.appendChild(imageItem);
                adjustImageSizes();
            };
            reader.readAsDataURL(file);
        }
    });
}

function createImageItem(src, name) {
    const id = `image-${imageIdCounter++}`;
    const div = document.createElement('div');
    div.className = 'image-item';
    div.draggable = true;
    div.id = id;
    div.dataset.name = name;

    const img = document.createElement('img');
    img.src = src;
    img.alt = name;

    div.appendChild(img);

    div.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', id);
    });

    return div;
}

function allowDrop(e) {
    e.preventDefault();
}

function drop(e, targetId) {
    e.preventDefault();
    const imageId = e.dataTransfer.getData('text/plain');
    if (!imageId) return;

    const imageItem = document.getElementById(imageId);
    if (!imageItem) return;

    const targetContainer = document.getElementById(targetId);
    targetContainer.appendChild(imageItem);

    const unrankedContainer = document.getElementById('unranked');
    const remainingImages = unrankedContainer.querySelectorAll('.image-item');
    if (remainingImages.length === 0) {
        const existingHint = unrankedContainer.querySelector('.empty-hint');
        if (!existingHint) {
            const hint = document.createElement('div');
            hint.className = 'empty-hint';
            hint.textContent = '请将图片文件拖拽到此处或点击选择图片';
            unrankedContainer.appendChild(hint);
        }
    }

    adjustImageSizes();
}

function adjustImageSizes() {
    const containers = document.querySelectorAll('.image-container');
    let totalImages = 0;
    
    containers.forEach(container => {
        totalImages += container.querySelectorAll('.image-item').length;
    });

    let baseSize = 44;
    if (totalImages > 12) {
        baseSize = 38;
    }
    if (totalImages > 24) {
        baseSize = 34;
    }
    if (totalImages > 36) {
        baseSize = 30;
    }

    const imageItems = document.querySelectorAll('.image-item');
    imageItems.forEach(item => {
        item.style.width = `${baseSize}px`;
        item.style.height = `${baseSize}px`;
    });
}
