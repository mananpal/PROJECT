/* ============================================================
   script.js — Insertion Sort Visual Learning Website
   Description: Controls the sorting animation, bar rendering,
                UI state, code tabs, and scroll reveal effects.
   ============================================================ */

/* =============================================
   STATE VARIABLES
   ============================================= */

let array          = [];   // Current array being visualised
let isSorting      = false; // Is an animation running?
let isPaused       = false; // Is animation paused?
let stopFlag       = false; // Signal to abort running animation
let stepNum        = 0;     // Count of animation steps taken
let resolveRef     = null;  // Holds Promise resolve fn for pause/resume

/* =============================================
   CONFIG — changed by sliders
   ============================================= */

let arraySize       = 12;  // Number of bars
let speedMultiplier = 5;   // Higher = faster (divides delay)

/* =============================================
   INITIALISATION — runs when DOM is ready
   ============================================= */

window.onload = () => {
  generateArray();     // Draw first random array
  initScrollReveal();  // Start scroll-reveal observer
};

/* Speed slider listener */
document.getElementById('speedSlider').addEventListener('input', function () {
  speedMultiplier = parseInt(this.value);
  document.getElementById('speedLabel').textContent = this.value + 'x';
});

/* Array size slider listener — only works when not sorting */
document.getElementById('sizeSlider').addEventListener('input', function () {
  if (!isSorting) {
    arraySize = parseInt(this.value);
    document.getElementById('sizeLabel').textContent = this.value;
    generateArray();  // Rebuild bars at new size
  }
});

/* =============================================
   GENERATE RANDOM ARRAY
   ============================================= */

/**
 * Creates a fresh random array and renders it.
 * Blocked during active sort so it doesn't corrupt animation.
 */
function generateArray() {
  if (isSorting) return;

  stopFlag = true;  // Stop any lingering animation

  array = [];
  for (let i = 0; i < arraySize; i++) {
    array.push(Math.floor(Math.random() * 85) + 10); // Values: 10–94
  }

  renderBars(array, [], -1, [], []);
  updateProgress(0);
  updateStep('The array will be sorted using Insertion Sort', 'Press "Start" to begin the animation');

  // Reset button states
  document.getElementById('startBtn').disabled = false;
  document.getElementById('pauseBtn').disabled = true;
}

/* =============================================
   RESET ARRAY
   ============================================= */

/**
 * Stops any running sort and redraws the CURRENT array
 * without generating new random values.
 */
function resetArray() {
  stopFlag  = true;
  isSorting = false;
  isPaused  = false;

  // Unblock a paused sleep so the animation loop can exit
  if (resolveRef) resolveRef();

  setTimeout(() => {
    renderBars(array, [], -1, [], []);
    updateProgress(0);
    updateStep('Array reset to original', 'Press "Start" to begin the animation');
    document.getElementById('startBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
    document.getElementById('pauseBtn').textContent = '⏸ Pause';
  }, 50);
}

/* =============================================
   RENDER BARS
   ============================================= */

/**
 * Clears and redraws all bars with correct colour states.
 *
 * @param {number[]} arr            - Values to render
 * @param {number[]} sortedIndices  - Indices already sorted (green)
 * @param {number}   activeIdx      - Key element index (pink)
 * @param {number[]} compareIndices - Element being compared (purple)
 * @param {number[]} shiftIndices   - Elements being shifted (yellow)
 */
function renderBars(arr, sortedIndices, activeIdx, compareIndices, shiftIndices) {
  const container = document.getElementById('bar-container');
  container.innerHTML = '';  // Clear previous bars

  const maxVal = Math.max(...arr, 1);  // Avoid divide-by-zero

  arr.forEach((val, i) => {
    /* --- Wrapper div (positions label below bar) --- */
    const wrapper = document.createElement('div');
    wrapper.className = 'bar-wrapper';

    /* --- Bar div --- */
    const bar = document.createElement('div');
    bar.className = 'bar';

    // Height proportional to value, max 90% of container
    const heightPct = (val / maxVal) * 90;
    bar.style.height = heightPct + '%';

    /*
     * Colour priority (highest to lowest):
     *   sorted  >  pivot (key)  >  shifting  >  comparing
     */
    if (sortedIndices.includes(i)) {
      bar.classList.add('sorted');
    } else if (i === activeIdx) {
      bar.classList.add('pivot');      // Key element — pink
    } else if (shiftIndices.includes(i)) {
      bar.classList.add('compare');   // Being shifted — yellow
    } else if (compareIndices.includes(i)) {
      bar.classList.add('active');    // Being compared — purple
    }

    /* --- Numeric label --- */
    const label = document.createElement('span');
    label.className = 'bar-value';
    label.textContent = val;

    wrapper.appendChild(bar);
    wrapper.appendChild(label);
    container.appendChild(wrapper);
  });
}

/* =============================================
   SLEEP HELPER
   ============================================= */

/**
 * Awaitable delay that respects speedMultiplier and pause state.
 * When paused, stores the resolve function so togglePause can
 * unblock it later.
 *
 * @param {number} ms - Base delay in milliseconds
 */
function sleep(ms) {
  return new Promise(resolve => {
    const actualMs = Math.max(20, ms / speedMultiplier);
    setTimeout(() => {
      if (isPaused) {
        resolveRef = resolve;  // Hold until resumed
      } else {
        resolve();
      }
    }, actualMs);
  });
}

/**
 * Busy-waits while isPaused is true.
 * Called inside the sort loop to freeze execution cleanly.
 */
async function waitIfPaused() {
  while (isPaused) {
    await new Promise(r => { resolveRef = r; });
  }
}

/* =============================================
   PROGRESS BAR
   ============================================= */

/**
 * Updates the horizontal progress bar above the bars.
 * @param {number} pct - 0 to 100
 */
function updateProgress(pct) {
  document.getElementById('progressBar').style.width = pct + '%';
}

/* =============================================
   STEP DESCRIPTION
   ============================================= */

/**
 * Updates the description box below the controls.
 * @param {string} mainText  - Main explanation shown to user
 * @param {string} countText - Small label (step count / pass info)
 */
function updateStep(mainText, countText) {
  document.getElementById('stepText').textContent = mainText;
  if (countText !== undefined) {
    document.getElementById('stepCount').textContent = countText;
  }
}

/* =============================================
   START SORT
   ============================================= */

/**
 * Kicks off the Insertion Sort animation.
 * Passes a COPY of the array so the original is preserved for reset.
 */
async function startSort() {
  if (isSorting) return;

  isSorting = true;
  isPaused  = false;
  stopFlag  = false;
  stepNum   = 0;

  document.getElementById('startBtn').disabled = true;
  document.getElementById('pauseBtn').disabled = false;
  document.getElementById('newBtn').disabled   = true;

  await insertionSortAnimation([...array]);  // Spread = shallow copy

  // Re-enable buttons only if sort completed (not stopped mid-way)
  if (!stopFlag) {
    document.getElementById('pauseBtn').disabled = true;
    document.getElementById('newBtn').disabled   = false;
    isSorting = false;
  }
}

/* =============================================
   PAUSE / RESUME
   ============================================= */

/**
 * Toggles pause state and updates button label.
 * When resuming, unblocks the waiting sleep() call.
 */
function togglePause() {
  if (!isSorting) return;

  isPaused = !isPaused;
  const btn = document.getElementById('pauseBtn');

  if (isPaused) {
    btn.textContent = '▶ Resume';
    updateStep('Animation paused. Click Resume to continue.', 'PAUSED');
  } else {
    btn.textContent = '⏸ Pause';
    // Unblock the stored resolve reference
    if (resolveRef) {
      const r = resolveRef;
      resolveRef = null;
      r();
    }
  }
}

/* =============================================
   INSERTION SORT ANIMATION (Core Algorithm)
   ============================================= */

/**
 * Animated Insertion Sort.
 *
 * For each element (starting at index 1):
 *   1. Mark it as the KEY (pink)
 *   2. Compare it with each sorted element to its left (purple)
 *   3. Shift larger elements right (yellow)
 *   4. Insert the key at the correct position
 *   5. Mark the sorted portion green
 *
 * Checks stopFlag after every await so Reset/New Array
 * can abort cleanly.
 *
 * @param {number[]} arr - A copy of the array to sort
 */
async function insertionSortAnimation(arr) {
  const n = arr.length;

  // Index 0 is trivially "sorted" — show it green immediately
  let sortedSoFar = [0];
  renderBars(arr, sortedSoFar, -1, [], []);
  await sleep(400);

  /* ---- Outer loop: pick each unsorted element ---- */
  for (let i = 1; i < n; i++) {
    if (stopFlag) return;
    await waitIfPaused();

    const key = arr[i];
    stepNum++;

    /* Step 1 — Highlight the KEY element (pink) */
    renderBars(arr, sortedSoFar, i, [], []);
    updateStep(
      `Step ${stepNum}: Picked KEY = ${key} at index ${i}. Finding its correct position in the sorted left side.`,
      `PASS ${i} of ${n - 1}`
    );
    updateProgress(Math.round((i / (n - 1)) * 100));
    await sleep(600);
    if (stopFlag) return;

    let j = i - 1;

    /* ---- Inner loop: compare & shift ---- */
    while (j >= 0) {
      if (stopFlag) return;
      await waitIfPaused();

      /* Step 2 — Compare key with arr[j] (purple on arr[j]) */
      renderBars(arr, sortedSoFar, i, [j], []);
      stepNum++;
      updateStep(
        `Comparing KEY (${key}) with arr[${j}] = ${arr[j]}. ` +
        `Is ${arr[j]} > ${key}? ${arr[j] > key ? 'YES → shift right' : 'NO → insert here'}`,
        `Step ${stepNum}`
      );
      await sleep(500);
      if (stopFlag) return;

      if (arr[j] > key) {
        /* Step 3 — Shift arr[j] one position right (yellow) */
        arr[j + 1] = arr[j];
        stepNum++;

        renderBars(arr, sortedSoFar, -1, [], [j, j + 1]);
        updateStep(
          `Shifting ${arr[j]} from index ${j} → index ${j + 1} to make room for KEY (${key}).`,
          `Step ${stepNum} — Shifting`
        );
        await sleep(350);
        if (stopFlag) return;

        j--;
      } else {
        /* Correct position found — exit inner loop */
        break;
      }
    }

    /* Step 4 — Place key at its correct position */
    arr[j + 1] = key;

    /* Step 5 — Everything from 0 to i is now sorted */
    const newSorted = [];
    for (let k = 0; k <= i; k++) newSorted.push(k);
    sortedSoFar = newSorted;

    stepNum++;
    renderBars(arr, sortedSoFar, -1, [], []);
    updateStep(
      `✓ KEY (${key}) placed at index ${j + 1}. Left side [0..${i}] is now sorted!`,
      `Step ${stepNum} — Inserted`
    );
    await sleep(600);
  }

  /* ---- Sort complete ---- */
  if (!stopFlag) {
    const allIndices = arr.map((_, i) => i);
    renderBars(arr, allIndices, -1, [], []);
    updateProgress(100);
    updateStep(
      `🎉 Array fully sorted! Total passes: ${n - 1}. Insertion Sort complete!`,
      `DONE — ${stepNum} steps total`
    );

    isSorting = false;
    document.getElementById('startBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
    document.getElementById('newBtn').disabled   = false;
  }
}

/* =============================================
   CODE TABS
   ============================================= */

/**
 * Switches the visible code panel (C / C++ / Python).
 *
 * @param {string} lang - 'c' | 'cpp' | 'python'
 * @param {Event}  e    - Click event from the tab button
 */
function showTab(lang, e) {
  // Deactivate all panels and tabs
  document.querySelectorAll('.code-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.code-tab').forEach(t => t.classList.remove('active'));

  // Activate selected
  document.getElementById('tab-' + lang).classList.add('active');
  if (e && e.target) e.target.classList.add('active');
}

/* =============================================
   COPY CODE
   ============================================= */

/**
 * Copies code from a <pre> block to the clipboard.
 * Strips the "Copy" button text from the output.
 *
 * @param {string} preId - The id of the <pre> element
 */
function copyCode(preId) {
  const pre  = document.getElementById(preId);
  const text = pre.innerText.replace('Copy\n', '').trim();

  navigator.clipboard.writeText(text).then(() => {
    // Visual feedback
    const btn = pre.querySelector('.copy-btn');
    btn.textContent = 'Copied!';
    setTimeout(() => (btn.textContent = 'Copy'), 2000);
  }).catch(() => {
    // Fallback for older browsers that lack clipboard API
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  });
}

/* =============================================
   SCROLL REVEAL
   ============================================= */

/**
 * Uses IntersectionObserver to add the 'visible' class to
 * .reveal elements as they scroll into the viewport.
 * This triggers the CSS fade-up animation.
 */
function initScrollReveal() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    },
    { threshold: 0.1 }   // Trigger when 10% of element is visible
  );

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}
