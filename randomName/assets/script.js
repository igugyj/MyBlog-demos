// ══════════════════════════════════════════════
//  星空背景
// ══════════════════════════════════════════════
(function () {
  const canvas = document.getElementById('starfield');
  const ctx = canvas.getContext('2d');
  let W, H, stars = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function initStars() {
    stars = [];
    for (let i = 0; i < 220; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.2 + 0.2,
        a: Math.random(),
        speed: Math.random() * 0.3 + 0.05
      });
    }
  }

  function drawStars() {
    ctx.clearRect(0, 0, W, H);
    stars.forEach(s => {
      s.a += s.speed * 0.01;
      const alpha = 0.2 + 0.6 * Math.abs(Math.sin(s.a));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,245,200,${alpha})`;
      ctx.fill();
    });
    requestAnimationFrame(drawStars);
  }

  resize();
  initStars();
  drawStars();
  window.addEventListener('resize', () => { resize(); initStars(); });
})();

// ══════════════════════════════════════════════
//  主逻辑
// ══════════════════════════════════════════════
const carousel     = document.getElementById('carousel');
const overlay      = document.getElementById('overlay');
const pickedWrap   = document.getElementById('picked-card-wrap');
const pickedCard   = document.getElementById('picked-card');
const pickedName   = document.getElementById('picked-name');
const goldRing     = document.getElementById('gold-ring');
const noData       = document.getElementById('no-data');
const hint         = document.getElementById('hint');
const countBadge   = document.getElementById('count-badge');

// ── 配置菜单元素 ──
const configBtn = document.getElementById('config-btn');
const configMenu = document.getElementById('config-menu');
const closeConfig = document.getElementById('close-config');
const configSections = document.querySelectorAll('.config-section');

// ── 配置控件元素 ──
const maxCardsInput = document.getElementById('max-cards');
const rotYInput = document.getElementById('rot-y');
const rotYValue = document.getElementById('rot-y-value');
const autoRotateInput = document.getElementById('auto-rotate');
const autoSpeedInput = document.getElementById('auto-speed');
const autoSpeedValue = document.getElementById('auto-speed-value');

// ── 文件上传元素 ──
const fileInput = document.getElementById('file-input');
const uploadBtn = document.getElementById('upload-btn');
const uploadArea = document.getElementById('upload-area');
const nameInput = document.getElementById('name-input');
const confirmNamesBtn = document.getElementById('confirm-names');
const manualInput = document.getElementById('manual-input');
const manualToggle = document.getElementById('manual-toggle');
const backToUpload = document.getElementById('back-to-upload');

// ── 配置菜单文件上传元素 ──
const configFileInput = document.getElementById('config-file-input');
const configNameInput = document.getElementById('config-name-input');
const configConfirmNamesBtn = document.getElementById('config-confirm-names');

// ── 卡组展示上限 ──
let MAX_CARDS = 16;

let names        = [];        // 完整名单（抽取池）
let displayNames = [];        // 实际显示在卡组上的子集
let cards        = [];
let rotY         = 0;         // 当前旋转角度（度）
let autoSpeed    = 0.25;      // 自动旋转速度（度/帧）
let autoRotate   = true;
let animFrame    = null;

let pickedIndex  = -1;        // 抽中的 displayNames 索引（-1 表示不在卡组里）
let isCardPicked = false;     // 是否有卡片悬停在中央
let pickedName_  = '';        // 抽中的姓名
let isAnimating  = false;

// ──────────────────────────────────────────────
//  读取 main.txt
// ──────────────────────────────────────────────
async function loadNames() {
  try {
    const resp = await fetch('assets/main.txt?t=' + Date.now());
    if (!resp.ok) throw new Error('文件不存在');
    const text = await resp.text();
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) throw new Error('无有效数据');
    return lines;
  } catch (e) {
    return [];
  }
}

// ──────────────────────────────────────────────
//  生成卡组（仅展示 displayNames，抽取池为完整 names）
// ──────────────────────────────────────────────
function buildCarousel(dispList) {
  carousel.innerHTML = '';
  cards = [];
  const n = dispList.length;
  const angleStep = 360 / n;

  // 根据数量动态调整半径
  const r = Math.max(180, Math.min(460, n * 45));
  document.documentElement.style.setProperty('--radius-3d', r + 'px');

  dispList.forEach((entry, i) => {
    // entry: { name, origIdx }
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <span class="card-deco">✦ CARD ✦</span>
      <span class="card-name">${entry.name}</span>
      <div class="card-line"></div>
      <span class="card-num">No.${String(entry.origIdx + 1).padStart(2, '0')}</span>
    `;
    const angle = angleStep * i;
    card.dataset.angle = angle;
    card.dataset.name  = entry.name;
    card.style.transform = `rotateY(${angle}deg) translateZ(${r}px)`;
    carousel.appendChild(card);
    cards.push(card);
  });
}

// ──────────────────────────────────────────────
//  渲染旋转
// ──────────────────────────────────────────────
function applyRotation() {
  carousel.style.transform = `rotateY(${rotY}deg)`;
}

function tick() {
  if (autoRotate && pickedIndex === -1) {
    rotY += autoSpeed;
    applyRotation();
  }
  animFrame = requestAnimationFrame(tick);
}

// ──────────────────────────────────────────────
//  鼠标拖拽
// ──────────────────────────────────────────────
let isDragging = false;
let lastX = 0;
let dragDelta = 0;

carousel.addEventListener('mousedown', e => {
  if (pickedIndex !== -1) return;
  isDragging = true;
  lastX = e.clientX;
  dragDelta = 0;
  autoRotate = false;
  carousel.style.transition = 'none';
  e.preventDefault();
});

window.addEventListener('mousemove', e => {
  if (!isDragging) return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  dragDelta = dx;
  rotY += dx * 0.4;
  applyRotation();
});

window.addEventListener('mouseup', () => {
  if (!isDragging) return;
  isDragging = false;
  // 惯性滑动
  let inertia = dragDelta * 0.4;
  const glide = () => {
    if (Math.abs(inertia) < 0.05) {
      autoRotate = true;
      return;
    }
    rotY += inertia;
    inertia *= 0.92;
    applyRotation();
    requestAnimationFrame(glide);
  };
  glide();
});

// 触屏支持
carousel.addEventListener('touchstart', e => {
  if (pickedIndex !== -1) return;
  isDragging = true;
  lastX = e.touches[0].clientX;
  dragDelta = 0;
  autoRotate = false;
}, { passive: true });

window.addEventListener('touchmove', e => {
  if (!isDragging) return;
  const dx = e.touches[0].clientX - lastX;
  lastX = e.touches[0].clientX;
  dragDelta = dx;
  rotY += dx * 0.4;
  applyRotation();
}, { passive: true });

window.addEventListener('touchend', () => {
  if (!isDragging) return;
  isDragging = false;
  let inertia = dragDelta * 0.4;
  const glide = () => {
    if (Math.abs(inertia) < 0.05) { autoRotate = true; return; }
    rotY += inertia;
    inertia *= 0.92;
    applyRotation();
    requestAnimationFrame(glide);
  };
  glide();
});

// ──────────────────────────────────────────────
//  抽卡（从完整名单中随机抽取，与展示卡组解耦）
// ──────────────────────────────────────────────
function drawCard() {
  if (isAnimating || names.length === 0) return;
  isAnimating = true;
  autoRotate = false;

  // 从完整名单随机抽一个
  const fullIdx  = Math.floor(Math.random() * names.length);
  pickedName_    = names[fullIdx];

  // 在展示卡组中查找同名卡片
  pickedIndex = displayNames.findIndex(e => e.name === pickedName_);

  // 若在卡组中找到 → 隐藏该卡
  cards.forEach((c, i) => {
    if (i === pickedIndex) {
      c.style.opacity    = '0';
      c.style.visibility = 'hidden';
    }
  });


  const audio = new Audio('assets/chorus_of_angels1.mp3');
  audio.loop = false;


  carousel.classList.add('blurred');
  overlay.classList.add('active');

  // 显示选中卡片
  pickedName.textContent = pickedName_;
  pickedWrap.style.opacity = '1';
  pickedWrap.style.pointerEvents = 'none';
  // 播放音乐
  audio.play()

  // 清除旧动画
  pickedCard.classList.remove('fly-in', 'fly-out');
  void pickedCard.offsetWidth;
  pickedCard.classList.add('fly-in');

  isCardPicked = true;

  // 金光延迟出现
  goldRing.classList.remove('visible');
  setTimeout(() => {
    goldRing.classList.add('visible');
    isAnimating = false;
  }, 700);

  hint.classList.add('hidden');
  setTimeout(() => {
    hint.style.opacity = '0.18';
    hint.classList.remove('hidden');
  }, 900);
}

// ──────────────────────────────────────────────
//  放回卡片
// ──────────────────────────────────────────────
function returnCard() {
  if (isAnimating || !isCardPicked) return;
  isAnimating = true;
  isCardPicked = false;

  goldRing.classList.remove('visible');

  pickedCard.classList.remove('fly-in');
  void pickedCard.offsetWidth;
  pickedCard.classList.add('fly-out');

  setTimeout(() => {
    pickedWrap.style.opacity = '0';
    pickedCard.classList.remove('fly-out');

    // 恢复原卡片（仅当 pickedIndex 有效时才需要恢复）
    if (pickedIndex !== -1) {
      cards.forEach(c => {
        c.style.opacity = '';
        c.style.visibility = '';
      });
    }
    carousel.classList.remove('blurred');
    overlay.classList.remove('active');

    pickedIndex = -1;
    autoRotate = true;
    isAnimating = false;
  }, 500);
}

// ──────────────────────────────────────────────
//  空格键
// ──────────────────────────────────────────────
window.addEventListener('keydown', e => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (!isCardPicked) drawCard();
    else returnCard();
  }
});

// 点击遮罩也可放回
overlay.addEventListener('click', () => {
  if (isCardPicked) returnCard();
});

// ──────────────────────────────────────────────
//  配置菜单功能
// ──────────────────────────────────────────────

// 配置菜单显示/隐藏
configBtn.addEventListener('click', () => {
  configMenu.style.display = 'block';
  overlay.classList.add('active');
});

closeConfig.addEventListener('click', () => {
  configMenu.style.display = 'none';
  overlay.classList.remove('active');
});

// 可折叠菜单
configSections.forEach(section => {
  const title = section.querySelector('.config-title');
  title.addEventListener('click', () => {
    section.classList.toggle('collapsed');
  });
});

// 配置控件事件监听
maxCardsInput.addEventListener('change', updateConfig);
rotYInput.addEventListener('input', () => {
  rotYValue.textContent = rotYInput.value + '°';
  updateConfig();
});
autoRotateInput.addEventListener('change', updateConfig);
autoSpeedInput.addEventListener('input', () => {
  autoSpeedValue.textContent = autoSpeedInput.value;
  updateConfig();
});

// 更新配置
function updateConfig() {
  MAX_CARDS = parseInt(maxCardsInput.value);
  rotY = parseInt(rotYInput.value);
  autoRotate = autoRotateInput.checked;
  autoSpeed = parseFloat(autoSpeedInput.value);

  applyRotation();

  // 如果已有数据，重新构建卡组
  if (names.length > 0) {
    rebuildCarousel();
  }
}

// 重新构建卡组
function rebuildCarousel() {
  if (names.length > MAX_CARDS) {
    const shuffled = names
      .map((name, i) => ({ name, origIdx: i }))
      .sort(() => Math.random() - 0.5)
      .slice(0, MAX_CARDS);
    displayNames = shuffled;
    countBadge.textContent = `共 ${names.length} 人 · 展示 ${MAX_CARDS} 张`;
    countBadge.classList.add('visible');
  } else {
    displayNames = names.map((name, i) => ({ name, origIdx: i }));
    countBadge.classList.remove('visible');
  }

  buildCarousel(displayNames);
}

// ──────────────────────────────────────────────
//  文件上传功能
// ──────────────────────────────────────────────

// 配置菜单文件上传
configFileInput.addEventListener('change', handleFileUpload);
configConfirmNamesBtn.addEventListener('click', handleManualInput);

// 主界面文件上传
uploadBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', handleFileUpload);
confirmNamesBtn.addEventListener('click', handleManualInput);

// 切换功能
manualToggle.addEventListener('click', () => {
  uploadArea.style.display = 'none';
  manualInput.style.display = 'block';
});

backToUpload.addEventListener('click', () => {
  manualInput.style.display = 'none';
  uploadArea.style.display = 'block';
});

// 处理文件上传
function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    const content = e.target.result;
    const lines = content.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

    if (lines.length > 0) {
      names = lines;
      initializeWithData();
      configMenu.style.display = 'none';
      overlay.classList.remove('active');
    }
  };
  reader.readAsText(file);

  // 清空输入框
  event.target.value = '';
}

// 处理手动输入
function handleManualInput() {
  let inputText = '';
  if (configNameInput) {
    inputText = configNameInput.value;
  } else if (nameInput) {
    inputText = nameInput.value;
  }

  const lines = inputText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

  if (lines.length > 0) {
    names = lines;
    initializeWithData();
    configMenu.style.display = 'none';
    overlay.classList.remove('active');
    manualInput.style.display = 'none';
    uploadArea.style.display = 'none';
  }
}

// 使用数据初始化
function initializeWithData() {
  noData.classList.remove('visible');
  hint.style.display = 'block';

  rebuildCarousel();
  applyRotation();

  // 更新配置控件
  maxCardsInput.value = MAX_CARDS;
  rotYInput.value = rotY;
  rotYValue.textContent = rotY + '°';
  autoRotateInput.checked = autoRotate;
  autoSpeedInput.value = autoSpeed;
  autoSpeedValue.textContent = autoSpeed;
}

// ──────────────────────────────────────────────
//  初始化
// ──────────────────────────────────────────────
async function init() {
  names = await loadNames();

  if (names.length === 0) {
    noData.classList.add('visible');
    hint.style.display = 'none';
    // 显示上传区域
    uploadArea.style.display = 'block';
    return;
  }

  // 超过上限时随机抽取展示子集，抽取池仍使用完整名单
  if (names.length > MAX_CARDS) {
    // Fisher-Yates 洗牌后取前 MAX_CARDS 个
    const shuffled = names
      .map((name, i) => ({ name, origIdx: i }))
      .sort(() => Math.random() - 0.5)
      .slice(0, MAX_CARDS);
    displayNames = shuffled;

    countBadge.textContent = `共 ${names.length} 人 · 展示 ${MAX_CARDS} 张`;
    countBadge.classList.add('visible');
  } else {
    displayNames = names.map((name, i) => ({ name, origIdx: i }));
  }

  buildCarousel(displayNames);
  applyRotation();
  tick();
}

init();
