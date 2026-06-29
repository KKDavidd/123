import { db, auth } from './firebase-config.js';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { collection, getDocs, query, orderBy, doc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const loginBox = document.getElementById('loginBox');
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
    loginStatus.innerText = "";
    const email = document.getElementById('aEmail').value;
    const pass = document.getElementById('aPass').value;

    try {
        await signInWithEmailAndPassword(auth, email, pass);
    } catch (err) {
        loginStatus.innerText = "Érvénytelen belépési adatok!";
    }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
    signOut(auth);
});

modalCloseBtn.addEventListener('click', () => {
    emailModal.classList.add('hidden');
});

profileBtn.addEventListener('click', () => {
    if (auth.currentUser) {
        profileEmailText.innerText = auth.currentUser.email;
        profileStatusMsg.innerText = "";
        profileStatusMsg.className = "status-msg";
        profileModal.classList.remove('hidden');
    }
});

closeProfileBtn.addEventListener('click', () => {
    profileModal.classList.add('hidden');
});

resetPasswordBtn.addEventListener('click', async () => {
    if (!auth.currentUser) return;

    resetPasswordBtn.disabled = true;
    profileStatusMsg.innerText = "Feldolgozás...";
    profileStatusMsg.className = "status-msg";

    try {
        await sendPasswordResetEmail(auth, auth.currentUser.email);
        profileStatusMsg.className = "status-msg success";
        profileStatusMsg.innerText = "Email elküldve a postafiókodba!";
    } catch (err) {
        profileStatusMsg.className = "status-msg error";
        profileStatusMsg.innerText = "Hiba történt az email küldésekor.";
    } finally {
        resetPasswordBtn.disabled = false;
    }
});

massEmailBtn.addEventListener('click', () => {
    composerStatus.innerText = "";
    composerStatus.className = "status-msg";
    composerModal.classList.remove('hidden');
});

closeComposerBtn.addEventListener('click', () => {
    composerModal.classList.add('hidden');
});

targetTypeRadios.forEach(radio => {
    radio.addEventListener('change', () => {
        const isGame = document.querySelector('input[name="targetType"]:checked').value === 'game';
        gameSelectGroup.classList.toggle('hidden', !isGame);
    });
});

sendMassEmailBtn.addEventListener('click', async () => {
    const targetType = document.querySelector('input[name="targetType"]:checked').value;
    const subject = document.getElementById('emailSubject').value.trim();
    const body = document.getElementById('emailBody').value.trim();

    if (!subject || !body) {
        composerStatus.className = "status-msg error";
        composerStatus.innerText = "Töltsd ki a tárgyat és az üzenetet!";
        return;
    }

    let targets = [];

    if (targetType === 'selected') {
        const checkboxes = document.querySelectorAll('.team-checkbox:checked');
        if (checkboxes.length === 0) {
            composerStatus.className = "status-msg error";
            composerStatus.innerText = "Jelölj ki legalább egy csapatot!";
            return;
        }
        checkboxes.forEach(cb => {
            const teamId = cb.dataset.teamId;
            const team = loadedTeams.find(t => t.id === teamId);
            if (team && team.captainEmail) {
                targets.push({ email: team.captainEmail, name: team.captainName, teamName: team.teamName });
            }
        });
    } else {
        const game = document.getElementById('targetGame').value;
        loadedTeams.forEach(team => {
            if (team.game === game && team.captainEmail) {
                targets.push({ email: team.captainEmail, name: team.captainName, teamName: team.teamName });
            }
        });
    }

    if (targets.length === 0) {
        composerStatus.className = "status-msg error";
        composerStatus.innerText = "Nincs elérhető célcím a kiválasztott feltételek alapján.";
        return;
    }

    sendMassEmailBtn.disabled = true;
    composerStatus.className = "status-msg";
    composerStatus.innerText = `Küldés folyamatban (0/${targets.length})...`;

    let successCount = 0;

    for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        try {
            await fetch('send_custom_email.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    to_email: t.email,
                    to_name: t.name,
                    team_name: t.teamName,
                    subject: subject,
                    body: body
                })
            });
            successCount++;
        } catch (err) {
        }
        composerStatus.innerText = `Küldés folyamatban (${i + 1}/${targets.length})...`;
    }

    sendMassEmailBtn.disabled = false;
    composerStatus.className = successCount === targets.length ? "status-msg success" : "status-msg error";
    composerStatus.innerText = `${successCount}/${targets.length} email sikeresen elküldve.`;
});

onAuthStateChanged(auth, async (user) => {
    if (user) {
        loginBox.classList.add('hidden');
        dashBox.classList.remove('hidden');
        await loadRegistrations();
    } else {
        loginBox.classList.remove('hidden');
        dashBox.classList.add('hidden');
        dataList.innerHTML = "";
        loadedTeams = [];
    }
});

async function loadRegistrations() {
    dataList.innerHTML = "<p style='color:var(--text-muted);text-align:center;padding:20px 0;'>Betöltés...</p>";
    loadedTeams = [];

    try {
        const q = query(collection(db, "registrations"), orderBy("timestamp", "desc"));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            dataList.innerHTML = "<p style='color:var(--text-muted);text-align:center;padding:20px 0;'>Még nem érkezett jelentkezés.</p>";
            return;
        }

        dataList.innerHTML = "";

        snapshot.forEach(docSnap => {
            const data = docSnap.data();
            const id = docSnap.id;
            const captain = data.players && data.players[0] ? data.players[0] : null;
            const captainEmail = captain && captain.email ? captain.email : null;
            const captainName = captain ? captain.name : "";

            loadedTeams.push({
                id,
                teamName: data.teamName,
                game: data.game,
                captainEmail,
                captainName,
                players: data.players || []
            });

            const dateStr = data.timestamp ? new Date(data.timestamp.seconds * 1000).toLocaleString('hu-HU') : "—";

            let rows = "";
            (data.players || []).forEach((p, idx) => {
                const isCaptain = idx === 0;
                const emailCell = isCaptain && captainEmail
                    ? `<td><button class="btn-delete" style="border-color:rgba(155,93,229,0.4);color:#9b5de5;" data-email="${captainEmail}">Email</button></td>`
                    : `<td></td>`;
                rows += `
                    <tr class="${isCaptain ? 'captain-row' : ''}">
                        <td>${p.name || "—"}${isCaptain ? ' ★' : ''}</td>
                        <td>${p.className || "—"}</td>
                        <td>${p.ingame || "—"}</td>
                        ${emailCell}
                    </tr>`;
            });

            const card = document.createElement('div');
            card.className = 'admin-team-card';
            card.innerHTML = `
                <div class="admin-team-header">
                    <h3>
                        <input type="checkbox" class="team-checkbox" data-team-id="${id}">
                        <span class="clickable-team" data-team-id="${id}">${data.teamName || id}</span>
                        <span class="game-tag">${data.game || "?"}</span>
                        <span class="date-tag">${dateStr}</span>
                    </h3>
                    <div class="header-controls">
                        <button class="btn-delete" data-delete-id="${id}">Törlés</button>
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Név</th>
                                <th>Osztály</th>
                                <th>In-game név</th>
                                <th>Email</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            `;

            card.querySelector('.clickable-team').addEventListener('click', () => {
                if (captainEmail) {
                    modalEmailText.innerText = captainEmail;
                    emailModal.classList.remove('hidden');
                }
            });

            card.querySelector('[data-delete-id]').addEventListener('click', async () => {
                if (!confirm(`Törlöd a(z) "${data.teamName}" csapatot?`)) return;
                try {
                    await deleteDoc(doc(db, "registrations", id));
                    card.remove();
                    loadedTeams = loadedTeams.filter(t => t.id !== id);
                } catch (err) {
                    alert("Hiba a törlés során.");
                }
            });

            const emailBtn = card.querySelector('[data-email]');
            if (emailBtn) {
                emailBtn.addEventListener('click', () => {
                    modalEmailText.innerText = captainEmail;
                    emailModal.classList.remove('hidden');
                });
            }

            dataList.appendChild(card);
        });
    } catch (err) {
        dataList.innerHTML = "<p style='color:var(--red);text-align:center;padding:20px 0;'>Hiba az adatok betöltésekor.</p>";
    }
}
