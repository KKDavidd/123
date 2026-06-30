import { db, auth } from './firebase-config.js';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { collection, getDocs, query, orderBy, doc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const loginBox = document.getElementById('loginBox');
const adminNav = document.getElementById('adminNav');
const dashBox = document.getElementById('dashBox');
const dataList = document.getElementById('dataList');
const adminForm = document.getElementById('adminForm');
const loginStatus = document.getElementById('loginStatus');

const emailModal = document.getElementById('emailModal');
const modalEmailText = document.getElementById('modalEmailText');
const modalCloseBtn = document.getElementById('modalCloseBtn');

const profileBtn = document.getElementById('profileBtn');
const profileModal = document.getElementById('profileModal');
const closeProfileBtn = document.getElementById('closeProfileBtn');
const resetPasswordBtn = document.getElementById('resetPasswordBtn');
const profileEmailText = document.getElementById('profileEmailText');
const profileStatusMsg = document.getElementById('profileStatusMsg');

const massEmailBtn = document.getElementById('massEmailBtn');
const composerModal = document.getElementById('composerModal');
const closeComposerBtn = document.getElementById('closeComposerBtn');
const sendMassEmailBtn = document.getElementById('sendMassEmailBtn');
const composerStatus = document.getElementById('composerStatus');
const targetTypeRadios = document.getElementsByName('targetType');
const gameSelectGroup = document.getElementById('gameSelectGroup');

let loadedTeams = [];

adminForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginStatus.innerText = '';

    const email = document.getElementById('aEmail').value;
    const pass = document.getElementById('aPass').value;

    try {
        await signInWithEmailAndPassword(auth, email, pass);
    } catch {
        loginStatus.innerText = 'Érvénytelen belépési adatok!';
    }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
    signOut(auth);
});

modalCloseBtn.addEventListener('click', () => {
    emailModal.classList.add('hidden');
});

profileBtn.addEventListener('click', () => {
    if (!auth.currentUser) return;
    profileEmailText.innerText = auth.currentUser.email;
    profileStatusMsg.innerText = '';
    profileStatusMsg.className = 'status-msg';
    profileModal.classList.remove('hidden');
});

closeProfileBtn.addEventListener('click', () => {
    profileModal.classList.add('hidden');
});

resetPasswordBtn.addEventListener('click', async () => {
    if (!auth.currentUser) return;

    resetPasswordBtn.disabled = true;
    profileStatusMsg.innerText = 'Feldolgozás…';
    profileStatusMsg.className = 'status-msg';

    try {
        await sendPasswordResetEmail(auth, auth.currentUser.email);
        profileStatusMsg.className = 'status-msg success';
        profileStatusMsg.innerText = 'Email elküldve a postafiókodba!';
    } catch {
        profileStatusMsg.className = 'status-msg error';
        profileStatusMsg.innerText = 'Hiba történt az email küldésekor.';
    } finally {
        resetPasswordBtn.disabled = false;
    }
});

massEmailBtn.addEventListener('click', () => {
    composerStatus.innerText = '';
    composerStatus.className = 'status-msg';
    document.getElementById('emailSubject').value = '';
    document.getElementById('emailBody').value = '';
    composerModal.classList.remove('hidden');
});

closeComposerBtn.addEventListener('click', () => {
    composerModal.classList.add('hidden');
});

targetTypeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
        if (e.target.value === 'game') {
            gameSelectGroup.classList.remove('hidden');
        } else {
            gameSelectGroup.classList.add('hidden');
        }
    });
});

sendMassEmailBtn.addEventListener('click', async () => {
    const subject = document.getElementById('emailSubject').value.trim();
    const body = document.getElementById('emailBody').value.trim();
    let targetType = 'selected';

    targetTypeRadios.forEach(r => {
        if (r.checked) targetType = r.value;
    });

    if (!subject || !body) {
        composerStatus.className = 'status-msg error';
        composerStatus.innerText = 'A tárgy és az üzenet kitöltése kötelező!';
        return;
    }

    let targetEmails = [];

    if (targetType === 'selected') {
        document.querySelectorAll('.team-checkbox:checked').forEach(cb => {
            targetEmails.push(cb.value);
        });
    } else if (targetType === 'game') {
        const selectedGame = document.getElementById('targetGame').value;
        loadedTeams.forEach(team => {
            if (team.game === selectedGame && team.captainEmail) {
                targetEmails.push(team.captainEmail);
            }
        });
    }

    targetEmails = [...new Set(targetEmails)].filter(email => email && email !== 'Nincs megadva');

    if (targetEmails.length === 0) {
        composerStatus.className = 'status-msg error';
        composerStatus.innerText = 'Nincs kiválasztva érvényes email cím!';
        return;
    }

    sendMassEmailBtn.disabled = true;
    sendMassEmailBtn.innerText = 'Küldés folyamatban…';
    composerStatus.className = 'status-msg';
    composerStatus.innerText = `Küldés ${targetEmails.length} címre…`;

    try {
        const response = await fetch('send_custom_email.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ emails: targetEmails, subject, message: body })
        });

        const result = await response.json();

        if (result.status === 'success') {
            composerStatus.className = 'status-msg success';
            composerStatus.innerText = 'Az üzenetek sikeresen elküldve!';
            setTimeout(() => {
                composerModal.classList.add('hidden');
                sendMassEmailBtn.disabled = false;
                sendMassEmailBtn.innerText = 'Levél küldése';
            }, 2000);
        } else {
            throw new Error('server error');
        }
    } catch {
        composerStatus.className = 'status-msg error';
        composerStatus.innerText = 'Hiba történt a küldés során!';
        sendMassEmailBtn.disabled = false;
        sendMassEmailBtn.innerText = 'Levél küldése';
    }
});

onAuthStateChanged(auth, user => {
    if (user) {
        loginBox.classList.add('hidden');
        adminNav.classList.remove('hidden');
        dashBox.classList.remove('hidden');
        document.body.style.paddingTop = '64px';
        fetchData();
    } else {
        loginBox.classList.remove('hidden');
        adminNav.classList.add('hidden');
        dashBox.classList.add('hidden');
        document.body.style.paddingTop = '';
        dataList.innerHTML = '';
        adminForm.reset();
        profileModal.classList.add('hidden');
        composerModal.classList.add('hidden');
    }
});

async function fetchData() {
    dataList.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:40px 0;">Adatok szinkronizálása…</p>';

    try {
        const q = query(collection(db, 'registrations'), orderBy('timestamp', 'desc'));
        const snap = await getDocs(q);
        dataList.innerHTML = '';
        loadedTeams = [];

        if (snap.empty) {
            dataList.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:40px 0;">Még nincs jelentkező.</p>';
            return;
        }

        snap.forEach(documentSnapshot => {
            const d = documentSnapshot.data();
            const docId = documentSnapshot.id;
            const players = d.players || [];

            const captainEmail = players[0]?.email || 'Nincs megadva';
            loadedTeams.push({ id: docId, teamName: d.teamName, game: d.game, captainEmail });

            let rows = '';
            players.forEach((player, idx) => {
                const isCaptain = idx === 0;
                rows += `
                    <tr${isCaptain ? ' class="captain-row"' : ''}>
                        <td>${idx + 1}</td>
                        <td>${player.name}${isCaptain ? ' <small>(K)</small>' : ''}</td>
                        <td>${player.className}</td>
                        <td>${player.ingame || '–'}</td>
                    </tr>
                `;
            });

            const tStr = d.timestamp ? d.timestamp.toDate().toLocaleString('hu-HU') : '–';

            const card = document.createElement('div');
            card.className = 'admin-team-card';
            card.innerHTML = `
                <div class="admin-team-header">
                    <h3>
                        <input type="checkbox" class="team-checkbox" value="${captainEmail}" title="Kijelölés email küldéshez">
                        <span class="clickable-team" data-email="${captainEmail}">${d.teamName}</span>
                        <span class="date-tag">${tStr}</span>
                    </h3>
                    <div class="header-controls">
                        <span class="game-tag">${d.game}</span>
                        <button class="btn-delete" data-id="${docId}">Törlés</button>
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Név</th>
                                <th>Osztály</th>
                                <th>In-Game Név</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            `;
            dataList.appendChild(card);
        });

        document.querySelectorAll('.clickable-team').forEach(el => {
            el.addEventListener('click', (e) => {
                modalEmailText.innerText = e.target.getAttribute('data-email');
                emailModal.classList.remove('hidden');
            });
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                if (!confirm('Biztosan törölni szeretnéd ezt a jelentkezést?')) return;
                const id = e.target.getAttribute('data-id');
                try {
                    await deleteDoc(doc(db, 'registrations', id));
                    fetchData();
                } catch {
                    alert('Hiba történt a törlés során!');
                }
            });
        });

    } catch {
        dataList.innerHTML = '<p class="status-msg error" style="text-align:center;padding:40px 0;">Adatbázis hiba történt.</p>';
    }
}
