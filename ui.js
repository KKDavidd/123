import { db } from './firebase-config.js';
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { isNameBlocked } from './blocklist.js';

const nextBtns = document.querySelectorAll('.btn-next');
const statusMessage = document.getElementById('statusMessage');
const regForm = document.getElementById('regForm');
const stepDots = document.querySelectorAll('.step-dot');

function updateStepDots(activeIndex) {
    stepDots.forEach((dot, i) => {
        dot.classList.remove('active', 'done');
        if (i < activeIndex) dot.classList.add('done');
        else if (i === activeIndex) dot.classList.add('active');
    });
}

if (regForm) {
    regForm.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') e.preventDefault();
    });
}

if (nextBtns.length > 0) {
    nextBtns.forEach((btn, btnIndex) => {
        btn.addEventListener('click', async (e) => {
            e.preventDefault();

            const currentStep = e.target.closest('.form-step');
            if (!currentStep) return;

            const inputs = currentStep.querySelectorAll('input, select');
            let isValid = true;

            inputs.forEach(input => {
                if (!input.checkValidity()) {
                    input.reportValidity();
                    isValid = false;
                }
            });

            if (isValid && currentStep.querySelector('#teamName')) {
                const teamName = document.getElementById('teamName').value.trim();
                const game = document.getElementById('game').value;
                const originalText = btn.innerText;

                if (isNameBlocked(teamName)) {
                    isValid = false;
                    if (statusMessage) {
                        statusMessage.className = 'status-msg error';
                        statusMessage.innerText = 'Ez a csapatnév nem engedélyezett!';
                    }
                } else {
                    btn.disabled = true;
                    btn.innerText = 'Ellenőrzés…';

                    const safeGame = game.toLowerCase().replace(/[^a-z0-9]/g, '');
                    const safeTeam = teamName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
                    const customDocId = `${safeGame}_${safeTeam}`;

                    try {
                        const docRef = doc(db, 'registrations', customDocId);
                        const docSnap = await getDoc(docRef);

                        if (docSnap.exists()) {
                            isValid = false;
                            if (statusMessage) {
                                statusMessage.className = 'status-msg error';
                                statusMessage.innerText = 'Ezzel a névvel már regisztráltak ebben a játékban!';
                            }
                        } else {
                            if (statusMessage) statusMessage.innerText = '';
                        }
                    } catch {
                        isValid = false;
                        if (statusMessage) {
                            statusMessage.className = 'status-msg error';
                            statusMessage.innerText = 'Hiba történt a név ellenőrzésekor.';
                        }
                    } finally {
                        btn.disabled = false;
                        btn.innerText = originalText;
                    }
                }
            } else if (isValid) {
                if (statusMessage) statusMessage.innerText = '';
            }

            if (isValid) {
                const allSteps = Array.from(document.querySelectorAll('.form-step'));
                const currentIndex = allSteps.indexOf(currentStep);

                currentStep.classList.remove('active');
                const nextStep = currentStep.nextElementSibling;
                if (nextStep && nextStep.classList.contains('form-step')) {
                    nextStep.classList.add('active');
                    updateStepDots(currentIndex + 1);
                }
            }
        });
    });
}

const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiIndex = 0;

const easterEggImages = [
    'kepek/sziauram.jpg',
    'kepek/kisu.jpg',
    'kepek/fart.jpg',
    'kepek/delulu.jpg',
    'kepek/Cement.webp',
    'kepek/cafe.jpg',
    'kepek/sonquest.png',
    'kepek/tet.gif',
];

document.addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;

    if (key === konamiCode[konamiIndex]) {
        konamiIndex++;
        if (konamiIndex === konamiCode.length) {
            showEasterEgg();
            konamiIndex = 0;
        }
    } else {
        konamiIndex = key === konamiCode[0] ? 1 : 0;
    }
});

function showEasterEgg() {
    if (document.querySelector('.konami-overlay')) return;

    const randomImg = easterEggImages[Math.floor(Math.random() * easterEggImages.length)];

    const overlay = document.createElement('div');
    overlay.className = 'konami-overlay';
    overlay.innerHTML = `
        <div class="konami-content">
            <img src="${randomImg}" alt="Easter Egg">
            <button class="konami-close">Bezárás</button>
        </div>
    `;

    document.body.appendChild(overlay);

    overlay.querySelector('.konami-close').addEventListener('click', () => {
        overlay.remove();
    });
}
