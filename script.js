const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwlWDiyEMiI33We_roIrbYCruq3vmEYMBvLijxQw9Cmj3yMRBFsOOgSSS7R8DzkbrJD/exec";
const WEDDING = new Date('February 15, 2027 08:00:00').getTime();

// ===== TOAST NOTIFICATION =====
function toast(msg) {
    const t = document.getElementById('app-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
}

// ===== CLIPBOARD =====
window.copyToClipboard = function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    const txt = el.innerText || el.textContent;
    navigator.clipboard.writeText(txt).then(() => toast("✅ Disalin: " + txt)).catch(() => toast("⚠️ Gagal menyalin."));
};

function esc(s) {
    const m = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };
    return s.replace(/[&<>"']/g, c => m[c]);
}

// ===== MAIN RUNNER =====
document.addEventListener('DOMContentLoaded', () => {
    
    // Nama Tamu
    const raw = new URLSearchParams(location.search).get('to');
    const gEl = document.getElementById('guest-name');
    const nIn = document.getElementById('nama');
    if (raw) {
        const clean = decodeURIComponent(raw).replace(/</g, "&lt;").replace(/>/g, "&gt;");
        if (gEl) gEl.innerText = clean;
        if (nIn) nIn.value = clean;
    }

    // Musik Player (Tombol pause/play style)
    const music = document.getElementById('bg-music');
    const mBtn = document.getElementById('music-control');
    const mIcon = document.getElementById('music-icon');
    let playing = false;

    function toggleMusic() {
        if (playing) { 
            music.pause(); 
            mIcon.className = 'fas fa-play';
            playing = false; 
        } else { 
            music.play().then(() => { 
                mIcon.className = 'fas fa-pause';
                playing = true; 
            }).catch(() => {}); 
        }
    }
    if (mBtn) mBtn.addEventListener('click', toggleMusic);

    // Buka Undangan (Overlay) & Trigger Animasi Hero
    const ov = document.getElementById('overlay');
    const ob = document.getElementById('open-btn');
    if (ob && ov) {
        ob.addEventListener('click', () => {
            toggleMusic(); // Nyalakan musik otomatis
            
            // Munculkan tombol musik dengan animasi
            if(mBtn) mBtn.classList.add('show');

            ov.classList.add('slide-up');
            document.body.classList.remove('no-scroll');
            window.scrollTo(0, 0);
            
            // Trigger Animasi Atas ke Bawah (Hero Section) secara berurutan
            setTimeout(() => {
                document.querySelectorAll('.hero-anim').forEach((el, index) => {
                    // Animasi muncul bergantian (delay 150ms tiap elemen)
                    setTimeout(() => el.classList.add('active'), index * 150);
                });
            }, 400); // Mulai animasi sedikit setelah overlay bergeser

            setTimeout(() => ov.style.display = 'none', 1200);
        });
    }

    // Animasi Scroll Bawah
    const io = new IntersectionObserver((entries) => {
        entries.forEach(e => {
            if (e.isIntersecting) e.target.classList.add('active');
        });
    }, { threshold: 0.15 });
    document.querySelectorAll('.animate-box').forEach(el => io.observe(el));

    // Countdown Timer & Alhamdulillah Sah 
    const cd = setInterval(() => {
        const d = WEDDING - Date.now();
        if (d < 0) { 
            clearInterval(cd); 
            const box = document.getElementById('countdown-box');
            // Ukuran teks sudah diperkecil menjadi 1.8rem
            if(box) box.innerHTML = "<h3 style='font-family: var(--f-script); font-size:1.8rem; color:var(--primary); margin-top:15px;'>Alhamdulillah Sah ♥</h3>";
            return; 
        }
        document.getElementById('days').innerText = Math.floor(d / 864e5);
        document.getElementById('hours').innerText = Math.floor((d % 864e5) / 36e5);
        document.getElementById('minutes').innerText = Math.floor((d % 36e5) / 6e4);
        document.getElementById('seconds').innerText = Math.floor((d % 6e4) / 1e3);
    }, 1000);

    // Gift Modal
    const gm = document.getElementById('gift-modal');
    const gb = document.getElementById('show-gift-btn');
    const gc = document.querySelector('.close-modal');
    if (gb) gb.addEventListener('click', () => gm.style.display = 'flex');
    if (gc) gc.addEventListener('click', () => gm.style.display = 'none');
    window.addEventListener('click', e => { if (e.target === gm) gm.style.display = 'none'; });

    // Calendar Action
    const sdBtn = document.getElementById('save-date-btn');
    if (sdBtn) sdBtn.addEventListener('click', () => {
        const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=The+Wedding+of+Qurrota+%26+Fajar&dates=20260215T010000Z/20260215T050000Z&details=Acara+Pernikahan&location=Infinity+Hall`;
        window.open(url, '_blank');
    });

    // Load Data RSVP
    loadComments();

    // Submit RSVP
    const form = document.getElementById('rsvp-form');
    if (form) {
        form.addEventListener('submit', e => {
            e.preventDefault();
            const btn = document.getElementById('btn-kirim');
            const orig = btn.innerText;
            btn.innerText = "Mengirim..."; btn.disabled = true;

            const fd = new FormData();
            fd.append('nama', document.getElementById('nama').value);
            fd.append('status', document.getElementById('status').value);
            fd.append('ucapan', document.getElementById('ucapan').value);

            fetch(SCRIPT_URL, { method: 'POST', body: fd })
                .then(r => r.json())
                .then(d => {
                    if (d.result === 'success') { 
                        toast("Terima kasih atas ucapannya!"); 
                        document.getElementById('ucapan').value = ''; // Hanya reset ucapan
                        loadComments(); 
                    } else throw new Error('fail');
                })
                .catch(() => toast("Gagal mengirim, coba lagi."))
                .finally(() => { btn.innerText = orig; btn.disabled = false; });
        });
    }
});

// ===== LOAD COMMENTS =====
function loadComments() {
    const c = document.getElementById('wishes-container');
    const sH = document.getElementById('count-hadir');
    const sT = document.getElementById('count-tidak');
    if (!c) return;

    fetch(SCRIPT_URL).then(r => r.json()).then(data => {
        c.innerHTML = '';
        if (!data || !data.length) {
            c.innerHTML = '<p style="color:#aaa; text-align:center;">Belum ada ucapan.</p>';
            return;
        }
        let h = 0, t = 0;
        data.forEach(item => {
            const st = (item.status || '').toLowerCase().trim();
            if ((st.includes('hadir') || st === 'ya') && !st.includes('tidak') && !st.includes('maaf')) h++; else t++;

            let timeStr = '';
            if (item.timestamp) { 
                const d = new Date(item.timestamp); 
                if (!isNaN(d.getTime())) timeStr = `<span class="wish-time"><i class="far fa-clock"></i> ${d.toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' })}</span>`; 
            }

            const w = document.createElement('div');
            w.className = 'wish-card';
            w.innerHTML = `
                <div class="wish-name">${esc(item.nama)} <i class="fas fa-check-circle" style="color:var(--gold); font-size:0.8rem;"></i></div>
                <div class="wish-text">${esc(item.ucapan)}</div>
                ${timeStr}
            `;
            c.appendChild(w);
        });
        if (sH) sH.innerText = h; 
        if (sT) sT.innerText = t;
    }).catch(() => { 
        c.innerHTML = '<p style="color:#FDBABA;">Gagal memuat data.</p>'; 
    });
}