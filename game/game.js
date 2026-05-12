/**
 * Fuzzy Friends Lucky Spin Wheel – Game Logic
 *
 * Prize config:
 *  - Voucher $1      : 100 per day
 *  - Free Diaper     : 10 per day
 *  - HAPPi Bag       : 10 per day
 *  - Croc Shoes      : 15 per day
 *  - Sample 1 Pack   : 30 per day
 *  - Thank You!      : unlimited (filler)
 *
 * Rules:
 *  - Each user (identified by name+contact stored in localStorage) may spin ONLY ONCE (ever, not per day).
 *  - Prize pools reset daily.
 *  - Prizes are weighted; Thank You has a high weight to absorb excess spins.
 */

// ─── Prize Definitions ─────────────────────────────────────────────────────────
const PRIZES = [
    {
        id: 'voucher',
        label: 'Voucher $1',
        emoji: '🎫',
        color: '#FF6B9D',        // pink
        dailyLimit: 100,
        weight: 8,               // relative probability
        claimMsg: 'Show this screen to our staff at the booth to claim your Voucher $1! 🎉',
    },
    {
        id: 'diaper',
        label: 'Free Diaper\n1 Pack',
        emoji: '🩲',
        color: '#7DD4FC',        // sky blue
        dailyLimit: 10,
        weight: 4,
        claimMsg: 'Show this screen to our staff to collect your Free Diaper Pack! 🎉',
    },
    {
        id: 'happi',
        label: 'HAPPi Bag',
        emoji: '👜',
        color: '#C9B8FF',        // lavender
        dailyLimit: 10,
        weight: 4,
        claimMsg: 'Show this screen to our staff to collect your HAPPi Bag! 🎉',
    },
    {
        id: 'crocs',
        label: 'Croc Shoes',
        emoji: '👟',
        color: '#FFD93D',        // yellow
        dailyLimit: 15,
        weight: 5,
        claimMsg: 'Show this screen to our staff to collect your Croc Shoes! 🎉',
    },
    {
        id: 'sample',
        label: 'Sample\n1 Pack',
        emoji: '🎀',
        color: '#22C98A',        // mint green
        dailyLimit: 30,
        weight: 10,
        claimMsg: 'Show this screen to our staff to collect your Sample Pack! 🎉',
    },
    {
        id: 'thanks',
        label: 'Thank You!',
        emoji: '💖',
        color: '#FF9F55',        // orange
        dailyLimit: Infinity,    // unlimited
        weight: 50,
        claimMsg: 'Thank you for spinning! We appreciate your support. ❤️',
    },
];

// ─── Storage Keys ──────────────────────────────────────────────────────────────
const KEY_USER        = 'ff_user';        // { name, contact }
const KEY_SPUN        = 'ff_spun';        // { spun: true, prizeId, prizeLabel, ts }
const KEY_DAILY_DATE  = 'ff_daily_date';  // ISO date string (YYYY-MM-DD)
const KEY_DAILY_COUNT = 'ff_daily_count'; // { voucher: n, diaper: n, ... }

// ─── Helpers ───────────────────────────────────────────────────────────────────
function todayStr() {
    return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

/** Return current daily counts (reset if new day). */
function getDailyCounts() {
    const storedDate = localStorage.getItem(KEY_DAILY_DATE);
    const today = todayStr();
    if (storedDate !== today) {
        // New day — reset counts
        const fresh = {};
        PRIZES.forEach(p => fresh[p.id] = 0);
        localStorage.setItem(KEY_DAILY_DATE, today);
        localStorage.setItem(KEY_DAILY_COUNT, JSON.stringify(fresh));
        return fresh;
    }
    try {
        return JSON.parse(localStorage.getItem(KEY_DAILY_COUNT)) || {};
    } catch { return {}; }
}

function saveDailyCounts(counts) {
    localStorage.setItem(KEY_DAILY_COUNT, JSON.stringify(counts));
}

/** Get remaining count for a prize today. */
function remaining(prizeId, counts) {
    const prize = PRIZES.find(p => p.id === prizeId);
    if (!prize) return 0;
    if (!isFinite(prize.dailyLimit)) return Infinity;
    return Math.max(0, prize.dailyLimit - (counts[prizeId] || 0));
}

/** Pick a random prize respecting weights and daily limits. */
function pickPrize(counts) {
    // Build weighted pool — only include prizes that still have stock
    const pool = [];
    PRIZES.forEach(prize => {
        const rem = remaining(prize.id, counts);
        if (rem > 0 || !isFinite(prize.dailyLimit)) {
            for (let i = 0; i < prize.weight; i++) pool.push(prize);
        }
    });
    if (!pool.length) return PRIZES.find(p => p.id === 'thanks'); // fallback
    return pool[Math.floor(Math.random() * pool.length)];
}

/** Get stored spin result. */
function getSpunData() {
    try { return JSON.parse(localStorage.getItem(KEY_SPUN)); } catch { return null; }
}

/** Get registered user. */
function getUser() {
    try { return JSON.parse(localStorage.getItem(KEY_USER)); } catch { return null; }
}

// ─── Canvas Wheel Drawing ──────────────────────────────────────────────────────
const canvas = document.getElementById('wheel-canvas');
const ctx = canvas.getContext('2d');
const NUM_SEGMENTS = PRIZES.length;
const ARC = (2 * Math.PI) / NUM_SEGMENTS;

function wrapText(ctx, text, maxWidth) {
    const lines = [];
    text.split('\n').forEach(line => {
        const words = line.split(' ');
        let current = '';
        words.forEach(word => {
            const test = current ? current + ' ' + word : word;
            if (ctx.measureText(test).width <= maxWidth) {
                current = test;
            } else {
                if (current) lines.push(current);
                current = word;
            }
        });
        if (current) lines.push(current);
    });
    return lines;
}

function drawWheel(rotation) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const r  = cx - 4;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    PRIZES.forEach((prize, i) => {
        const startAngle = rotation + i * ARC;
        const endAngle   = startAngle + ARC;
        const midAngle   = startAngle + ARC / 2;

        // Segment fill
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = prize.color;
        ctx.fill();

        // Segment border
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Emoji
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(midAngle);
        ctx.translate(r * 0.62, 0);
        ctx.rotate(Math.PI / 2);
        ctx.font = '18px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(prize.emoji, 0, -14);
        ctx.restore();

        // Label text
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(midAngle);
        ctx.translate(r * 0.60, 0);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#fff';
        ctx.font = `bold 10px 'Nunito', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur  = 3;

        const maxW = r * 0.52;
        const lines = wrapText(ctx, prize.label, maxW);
        const lineH = 12;
        const totalH = lines.length * lineH;
        lines.forEach((line, li) => {
            ctx.fillText(line, 0, 4 + li * lineH - totalH / 2);
        });
        ctx.restore();
    });

    // Center circle
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#FFB3C6';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Center logo text
    ctx.fillStyle = '#FF4D8D';
    ctx.font = `bold 8px 'Nunito', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FUZZY', cx, cy - 5);
    ctx.fillText('FRIENDS', cx, cy + 5);
}

// ─── Spin Animation ────────────────────────────────────────────────────────────
let currentRotation = 0;
let isSpinning = false;

/**
 * Spin the wheel and land on a specific prize segment.
 * @param {number} prizeIndex - index in PRIZES array
 * @param {function} onDone - callback when animation ends
 */
function spinTo(prizeIndex, onDone) {
    if (isSpinning) return;
    isSpinning = true;

    const spinBtn = document.getElementById('spin-btn');
    spinBtn.disabled = true;
    canvas.classList.add('spinning');

    // We want the pointer (top = -π/2) to land in the middle of the target segment.
    // Segment midAngle (from current drawing) = currentRotation + prizeIndex * ARC + ARC/2
    // We need that angle to equal -π/2 (mod 2π) at end.
    // targetRotation = -π/2 - prizeIndex*ARC - ARC/2  (mod 2π) + multiple full rotations

    const fullSpins   = 5 + Math.floor(Math.random() * 4); // 5–8 full spins
    const targetAngle = -Math.PI / 2 - prizeIndex * ARC - ARC / 2;
    let   target      = targetAngle % (2 * Math.PI);
    if (target > currentRotation % (2 * Math.PI)) {
        target -= 2 * Math.PI;
    }
    const targetRotation = currentRotation + fullSpins * 2 * Math.PI + (target - currentRotation % (2 * Math.PI));

    const duration = 5000 + Math.random() * 2000; // 5–7 s
    const startRot = currentRotation;
    const startTs  = performance.now();

    function easeOut(t) {
        // Cubic ease-out
        return 1 - Math.pow(1 - t, 3);
    }

    function frame(now) {
        const elapsed  = now - startTs;
        const progress = Math.min(elapsed / duration, 1);
        const eased    = easeOut(progress);

        currentRotation = startRot + (targetRotation - startRot) * eased;
        drawWheel(currentRotation);

        if (progress < 1) {
            requestAnimationFrame(frame);
        } else {
            currentRotation = targetRotation;
            isSpinning = false;
            canvas.classList.remove('spinning');
            onDone();
        }
    }

    requestAnimationFrame(frame);
}

// ─── Confetti ──────────────────────────────────────────────────────────────────
function launchConfetti(count = 120) {
    const container = document.getElementById('confetti-container');
    const colors = ['#FF4D8D', '#FFD93D', '#22C98A', '#C9B8FF', '#7DD4FC', '#FF9F55', '#fff'];

    for (let i = 0; i < count; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left   = Math.random() * 100 + 'vw';
        piece.style.width  = (6 + Math.random() * 8) + 'px';
        piece.style.height = (6 + Math.random() * 8) + 'px';
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
        const dur = 2 + Math.random() * 2;
        piece.style.animationDuration = dur + 's';
        piece.style.animationDelay = Math.random() * 1 + 's';
        container.appendChild(piece);
        setTimeout(() => piece.remove(), (dur + 1.5) * 1000);
    }
}

// ─── UI Update Helpers ─────────────────────────────────────────────────────────
function updateCountDisplay(counts) {
    PRIZES.forEach(prize => {
        const el = document.getElementById('count-' + prize.id);
        if (!el) return;
        const rem = remaining(prize.id, counts);
        const item = el.closest('.prize-item');
        if (!isFinite(prize.dailyLimit)) {
            el.textContent = '∞';
        } else {
            el.textContent = rem + ' left';
            if (rem === 0) item.classList.add('sold-out');
            else item.classList.remove('sold-out');
        }
    });
}

function showModal(prize) {
    const user = getUser();
    const overlay   = document.getElementById('modal-overlay');
    const iconEl    = document.getElementById('modal-prize-icon');
    const titleEl   = document.getElementById('modal-title');
    const nameEl    = document.getElementById('modal-prize-name');
    const instrEl   = document.getElementById('modal-instructions');
    const userInfoEl= document.getElementById('modal-user-info');

    const isThanks = prize.id === 'thanks';

    iconEl.textContent = prize.emoji;
    titleEl.textContent = isThanks ? 'Thank You! 💖' : 'Congratulations! 🎉';
    nameEl.textContent  = prize.label.replace('\n', ' ');
    instrEl.textContent = prize.claimMsg;

    if (user && !isThanks) {
        userInfoEl.innerHTML = `<div>👤 <strong>${user.name}</strong></div><div>📞 ${user.contact}</div><div>🕐 ${new Date().toLocaleString()}</div>`;
    } else {
        userInfoEl.innerHTML = '';
    }

    overlay.style.display = 'flex';

    if (!isThanks) launchConfetti();
}

function hideModal() {
    document.getElementById('modal-overlay').style.display = 'none';
}

function showAlreadyPlayedBanner(prizeLabel) {
    const banner = document.getElementById('already-played-banner');
    const bannerPrize = document.getElementById('banner-prize-name');
    bannerPrize.textContent = `You already won: ${prizeLabel.replace('\n',' ')}`;
    banner.style.display = 'flex';
}

// ─── Main Init ─────────────────────────────────────────────────────────────────
(function init() {
    const spinBtn  = document.getElementById('spin-btn');
    const spinNote = document.getElementById('spin-note');

    // Draw initial wheel
    drawWheel(currentRotation);

    // Load daily counts
    let counts = getDailyCounts();
    updateCountDisplay(counts);

    // Check if user already spun (lifetime check)
    const spunData = getSpunData();
    if (spunData && spunData.spun) {
        spinBtn.disabled = true;
        spinBtn.querySelector('.spin-btn-text').textContent = 'Already Played!';
        spinNote.textContent = 'You have already used your one spin. Thank you! 💖';
        showAlreadyPlayedBanner(spunData.prizeLabel || spunData.prizeId);

        // Show their prize in the modal automatically after a brief delay
        setTimeout(() => {
            const prize = PRIZES.find(p => p.id === spunData.prizeId) || PRIZES.find(p => p.id === 'thanks');
            showModal(prize);
        }, 600);
        return;
    }

    // Spin on button click
    spinBtn.addEventListener('click', handleSpin);
    // Also allow clicking the canvas
    canvas.addEventListener('click', handleSpin);

    document.getElementById('modal-close-btn').addEventListener('click', hideModal);

    function handleSpin() {
        if (isSpinning || spinBtn.disabled) return;

        // Refresh counts (in case day changed)
        counts = getDailyCounts();
        updateCountDisplay(counts);

        // Pick the prize
        const prize = pickPrize(counts);

        // Find segment index
        const prizeIndex = PRIZES.findIndex(p => p.id === prize.id);

        // Disable spin button
        spinBtn.disabled = true;
        spinNote.textContent = 'Spinning… 🤞';

        spinTo(prizeIndex, () => {
            // Deduct from daily counts (not for unlimited)
            if (isFinite(prize.dailyLimit)) {
                counts[prize.id] = (counts[prize.id] || 0) + 1;
                saveDailyCounts(counts);
            }

            // Mark user as having spun (permanent)
            const spinRecord = {
                spun: true,
                prizeId: prize.id,
                prizeLabel: prize.label,
                ts: new Date().toISOString(),
            };
            localStorage.setItem(KEY_SPUN, JSON.stringify(spinRecord));

            // Update UI
            updateCountDisplay(counts);
            spinBtn.querySelector('.spin-btn-text').textContent = 'Already Played!';
            spinNote.textContent = 'You have used your one spin. Thank you! 💖';
            showAlreadyPlayedBanner(prize.label);

            // Show modal
            showModal(prize);
        });
    }
})();
