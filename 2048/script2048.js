// script.js — 2048 核心引擎，优雅且精确
document.addEventListener("DOMContentLoaded", () => {
  // ---------- 配置 ----------
  const SIZE = 4;
  let board = [];
  let score = 0;
  let gameOver = false;

  // DOM 元素
  const boardEl = document.getElementById("game-board");
  const scoreSpan = document.getElementById("score-value");
  const gameOverMsg = document.getElementById("game-over-message");
  const restartBtn = document.getElementById("restart-btn");

  // 缓存格子元素 (一维数组，索引 i = row * SIZE + col)
  let cells = [];

  // ---------- 颜色映射 (美观) ----------
  const colorMap = {
    2: "#eee4da",
    4: "#ede0c8",
    8: "#f2b179",
    16: "#f59563",
    32: "#f67c5f",
    64: "#f65e3b",
    128: "#edcf72",
    256: "#edcc61",
    512: "#edc850",
    1024: "#edc53f",
    2048: "#edc22e",
  };
  const defaultColor = "#3c3a32"; // 高于2048的数字

  // ---------- 初始化网格 (创建16个cell) ----------
  function createBoardCells() {
    boardEl.innerHTML = ""; // 清空
    cells = [];
    for (let i = 0; i < SIZE * SIZE; i++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.setAttribute("data-value", "0");
      boardEl.appendChild(cell);
      cells.push(cell);
    }
  }

  // ---------- 根据board渲染界面 ----------
  function renderBoard() {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const idx = r * SIZE + c;
        const value = board[r][c];
        const cell = cells[idx];
        cell.textContent = value === 0 ? "" : value;
        cell.setAttribute("data-value", value);

        // 设置背景色 (美观)
        if (value === 0) {
          cell.style.backgroundColor = "#cdc1b4"; // 空格子色
          cell.style.color = "transparent";
        } else {
          const bgColor = colorMap[value] || defaultColor;
          cell.style.backgroundColor = bgColor;
          // 数字颜色：2和4用深色，其余白色
          if (value === 2 || value === 4) {
            cell.style.color = "#776e65";
          } else {
            cell.style.color = "#f9f6f2";
          }
        }
      }
    }
    // 更新分数显示
    scoreSpan.textContent = score;
  }

  // ---------- 工具函数：获取所有空白格坐标 ----------
  function getEmptyCells() {
    const empty = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === 0) empty.push({ r, c });
      }
    }
    return empty;
  }

  // ---------- 随机生成新数字 (2 或 4) ----------
  function addRandomTile() {
    const empty = getEmptyCells();
    if (empty.length === 0) return false;
    const { r, c } = empty[Math.floor(Math.random() * empty.length)];
    board[r][c] = Math.random() < 0.9 ? 2 : 4; // 90% 概率 2
    return true;
  }

  // ---------- 核心：处理一行/列数组 (合并&移动) 返回 {newArr, inc} ----------
  function processLine(line) {
    // 过滤掉0
    let filtered = line.filter((v) => v !== 0);
    let newLine = [];
    let inc = 0;
    let i = 0;
    while (i < filtered.length) {
      if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
        // 合并
        const merged = filtered[i] * 2;
        newLine.push(merged);
        inc += merged;
        i += 2; // 跳过下一个
      } else {
        newLine.push(filtered[i]);
        i += 1;
      }
    }
    // 补0至长度4
    while (newLine.length < SIZE) newLine.push(0);
    return { newArr: newLine, inc };
  }

  // ---------- 左移 ----------
  function moveLeft() {
    let moved = false;
    let totalInc = 0;
    for (let r = 0; r < SIZE; r++) {
      const oldRow = [...board[r]];
      const { newArr, inc } = processLine(oldRow);
      if (newArr.join() !== oldRow.join()) moved = true;
      board[r] = newArr;
      totalInc += inc;
    }
    return { moved, inc: totalInc };
  }

  // ---------- 右移 (反转 -> 左移 -> 反转) ----------
  function moveRight() {
    let moved = false;
    let totalInc = 0;
    for (let r = 0; r < SIZE; r++) {
      const oldRow = [...board[r]];
      const reversed = [...oldRow].reverse();
      const { newArr, inc } = processLine(reversed);
      const finalRow = newArr.reverse();
      if (finalRow.join() !== oldRow.join()) moved = true;
      board[r] = finalRow;
      totalInc += inc;
    }
    return { moved, inc: totalInc };
  }

  // ---------- 上移 (按列处理) ----------
  function moveUp() {
    let moved = false;
    let totalInc = 0;
    for (let c = 0; c < SIZE; c++) {
      const col = [board[0][c], board[1][c], board[2][c], board[3][c]];
      const oldCol = [...col];
      const { newArr, inc } = processLine(col);
      if (newArr.join() !== oldCol.join()) moved = true;
      // 写回列
      for (let r = 0; r < SIZE; r++) {
        board[r][c] = newArr[r];
      }
      totalInc += inc;
    }
    return { moved, inc: totalInc };
  }

  // ---------- 下移 (列反转 -> 左移 -> 反转) ----------
  function moveDown() {
    let moved = false;
    let totalInc = 0;
    for (let c = 0; c < SIZE; c++) {
      const col = [board[0][c], board[1][c], board[2][c], board[3][c]];
      const reversed = [...col].reverse();
      const { newArr, inc } = processLine(reversed);
      const finalCol = newArr.reverse();
      if (finalCol.join() !== col.join()) moved = true;
      for (let r = 0; r < SIZE; r++) {
        board[r][c] = finalCol[r];
      }
      totalInc += inc;
    }
    return { moved, inc: totalInc };
  }

  // ---------- 检查游戏是否结束 ----------
  function isGameOver() {
    // 如果有空格，没结束
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === 0) return false;
      }
    }
    // 检查相邻相同 (水平或垂直)
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE - 1; c++) {
        if (board[r][c] === board[r][c + 1]) return false;
      }
    }
    for (let c = 0; c < SIZE; c++) {
      for (let r = 0; r < SIZE - 1; r++) {
        if (board[r][c] === board[r + 1][c]) return false;
      }
    }
    return true;
  }

  // ---------- 重置游戏 ----------
  function resetGame() {
    // 初始化棋盘全0
    board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
    score = 0;
    gameOver = false;
    gameOverMsg.classList.remove("show");
    // 生成两个初始数字
    addRandomTile();
    addRandomTile();
    // 极端情况：万一两次添加相同格子？但addRandom会找空格，安全。
    renderBoard();
  }

  // ---------- 处理移动后通用流程 ----------
  function handleMove(moveFn) {
    if (gameOver) return;

    const { moved, inc } = moveFn();
    if (!moved) return; // 无变化，忽略

    // 更新分数
    score += inc;
    scoreSpan.textContent = score;

    // 添加新数字
    addRandomTile();

    // 重新渲染
    renderBoard();

    // 检查游戏结束
    if (isGameOver()) {
      gameOver = true;
      gameOverMsg.classList.add("show");
    }
  }

  // ---------- 键盘事件 ----------
  function onKeyDown(e) {
    const key = e.key;
    // 阻止箭头滚动
    if (key.startsWith("Arrow")) {
      e.preventDefault();
    }

    switch (key) {
      case "ArrowLeft":
        handleMove(() => moveLeft());
        break;
      case "ArrowRight":
        handleMove(() => moveRight());
        break;
      case "ArrowUp":
        handleMove(() => moveUp());
        break;
      case "ArrowDown":
        handleMove(() => moveDown());
        break;
      default:
        return;
    }
  }

  // ---------- 启动 & 绑定事件 ----------
  function init() {
    createBoardCells();
    resetGame();
    window.addEventListener("keydown", onKeyDown);
    restartBtn.addEventListener("click", () => {
      resetGame();
    });
    // 防止页面因空格/方向键滚动 (再次确认)
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.key.startsWith("Arrow")) e.preventDefault();
      },
      { passive: false },
    );
  }

  init();
});
