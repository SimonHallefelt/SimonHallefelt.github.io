// Sudoku: puzzle generation, input, conflict marking, timer and score.
(() => {
    const boardEl = document.getElementById('sudoku-board');
    const numpadEl = document.getElementById('sudoku-numpad');
    const timeEl = document.getElementById('sudoku-time');
    const solvedEl = document.getElementById('sudoku-solved');
    const messageEl = document.getElementById('sudoku-message');
    const difficultyButtons = [...document.querySelectorAll('[data-difficulty]')];

    // How many cells are emptied for each difficulty
    const HOLES = { easy: 36, medium: 46, hard: 54 };

    let values = new Array(81).fill(0);   // current board, 0 = empty
    let givens = new Array(81).fill(false);
    let start = [];                       // the puzzle as first generated
    let selected = 40;                    // start in the centre
    let solved = false;
    let difficulty = 'medium';
    let seconds = 0;
    let timer = null;
    let solvedCount = 0;

    try { solvedCount = parseInt(localStorage.getItem('sudoku-solved') || '0', 10) || 0; } catch (_) { /* ignore */ }

    const row = i => Math.floor(i / 9);
    const col = i => i % 9;
    const box = i => Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3);
    const isPeer = (a, b) => a !== b && (row(a) === row(b) || col(a) === col(b) || box(a) === box(b));

    // Precompute each cell's 20 peers
    const peers = Array.from({ length: 81 }, (_, i) =>
        Array.from({ length: 81 }, (_, j) => j).filter(j => isPeer(i, j)));

    const shuffle = arr => {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    };

    // Fill a grid completely with randomised backtracking.
    function fill(grid, pos = 0) {
        if (pos === 81) return true;
        if (grid[pos] !== 0) return fill(grid, pos + 1);
        for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
            if (peers[pos].some(p => grid[p] === v)) continue;
            grid[pos] = v;
            if (fill(grid, pos + 1)) return true;
        }
        grid[pos] = 0;
        return false;
    }

    function generate(holes) {
        const grid = new Array(81).fill(0);
        fill(grid);
        shuffle(Array.from({ length: 81 }, (_, i) => i))
            .slice(0, holes)
            .forEach(i => { grid[i] = 0; });
        return grid;
    }

    // ---------- Rendering ----------
    const cells = [];
    for (let i = 0; i < 81; i++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.style.setProperty('--i', i);
        cell.tabIndex = -1;
        cell.addEventListener('click', () => select(i));
        boardEl.appendChild(cell);
        cells.push(cell);
    }

    function conflicts() {
        const bad = new Set();
        for (let i = 0; i < 81; i++) {
            if (!values[i]) continue;
            for (const p of peers[i]) {
                if (values[p] === values[i]) { bad.add(i); bad.add(p); }
            }
        }
        return bad;
    }

    function render() {
        const bad = conflicts();
        const selectedValue = values[selected];
        cells.forEach((cell, i) => {
            const v = values[i];
            cell.textContent = v ? String(v) : '';
            cell.classList.toggle('given', givens[i]);
            cell.classList.toggle('selected', i === selected);
            cell.classList.toggle('peer', i !== selected && isPeer(i, selected));
            cell.classList.toggle('same', i !== selected && selectedValue !== 0 && v === selectedValue);
            cell.classList.toggle('conflict', bad.has(i));
            cell.tabIndex = i === selected ? 0 : -1;
            cell.setAttribute('aria-label',
                `Row ${row(i) + 1}, column ${col(i) + 1}, ${v ? v : 'empty'}${givens[i] ? ', given' : ''}`);
        });

        // Disable digits that are already placed nine times
        const counts = new Array(10).fill(0);
        values.forEach(v => counts[v]++);
        numpadEl.querySelectorAll('[data-value]').forEach(btn => {
            const v = Number(btn.dataset.value);
            btn.disabled = solved || (v > 0 && counts[v] >= 9);
        });
    }

    function select(i, focus = true) {
        selected = i;
        render();
        if (focus) cells[i].focus();
    }

    function setValue(v) {
        if (solved || givens[selected]) return;
        values[selected] = v;
        render();
        checkSolved();
    }

    function checkSolved() {
        if (values.some(v => v === 0) || conflicts().size > 0) return;
        solved = true;
        stopTimer();
        solvedCount++;
        try { localStorage.setItem('sudoku-solved', String(solvedCount)); } catch (_) { /* ignore */ }
        solvedEl.textContent = solvedCount;
        messageEl.textContent = `Solved in ${formatTime(seconds)}. Nice work!`;
        boardEl.classList.remove('solved');
        void boardEl.offsetWidth; // restart the animation
        boardEl.classList.add('solved');
        render();
    }

    // ---------- Timer ----------
    const formatTime = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

    function startTimer() {
        stopTimer();
        seconds = 0;
        timeEl.textContent = formatTime(seconds);
        timer = setInterval(() => {
            if (document.hidden) return; // pause while the tab is in the background
            seconds++;
            timeEl.textContent = formatTime(seconds);
        }, 1000);
    }

    function stopTimer() {
        if (timer) clearInterval(timer);
        timer = null;
    }

    // ---------- Game flow ----------
    function newGame() {
        start = generate(HOLES[difficulty]);
        values = start.slice();
        givens = start.map(v => v !== 0);
        solved = false;
        messageEl.textContent = '';
        boardEl.classList.remove('solved');
        selected = givens[40] ? values.findIndex(v => v === 0) : 40;
        startTimer();
        render();
    }

    function reset() {
        values = start.slice();
        if (solved) {
            solved = false;
            messageEl.textContent = '';
            boardEl.classList.remove('solved');
            startTimer();
        }
        render();
    }

    // ---------- Input ----------
    boardEl.addEventListener('keydown', e => {
        const moves = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
        if (e.key in moves) {
            e.preventDefault();
            let r = row(selected), c = col(selected);
            if (e.key === 'ArrowUp') r = (r + 8) % 9;
            if (e.key === 'ArrowDown') r = (r + 1) % 9;
            if (e.key === 'ArrowLeft') c = (c + 8) % 9;
            if (e.key === 'ArrowRight') c = (c + 1) % 9;
            select(r * 9 + c);
        } else if (/^[1-9]$/.test(e.key)) {
            setValue(Number(e.key));
        } else if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') {
            e.preventDefault();
            setValue(0);
        }
    });

    numpadEl.addEventListener('click', e => {
        const btn = e.target.closest('[data-value]');
        if (!btn) return;
        setValue(Number(btn.dataset.value));
        cells[selected].focus({ preventScroll: true });
    });

    difficultyButtons.forEach(btn => btn.addEventListener('click', () => {
        difficulty = btn.dataset.difficulty;
        difficultyButtons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        newGame();
    }));

    document.getElementById('sudoku-new').addEventListener('click', newGame);
    document.getElementById('sudoku-reset').addEventListener('click', reset);

    solvedEl.textContent = solvedCount;
    newGame();
})();
