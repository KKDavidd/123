import { db } from './firebase-config.js';
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { isNameBlocked } from './blocklist.js';

const regForm = document.getElementById('regForm');
const submitBtn = document.getElementById('submitBtn');
const statusMessage = document.getElementById('statusMessage');

regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    submitBtn.disabled = true;
    submitBtn.innerText = "Feldolgozás...";
    statusMessage.className = "status-msg";
    statusMessage.innerText = "";

    const teamNameInput = document.getElementById('teamName').value.trim();
    const gameInput = document.getElementById('game').value;

    if (isNameBlocked(teamNameInput)) {
        statusMessage.className = "status-msg error";
        statusMessage.innerText = "Ez a csapatnév nem engedélyezett!";
        submitBtn.disabled = false;
        submitBtn.innerText = "Jelentkezés leadása";
        return;
    }

    const teamData = {
        teamName: teamNameInput,
        game: gameInput,
        timestamp: serverTimestamp(),
        players: []
    };

    let captainEmail = "";
    let captainName = "";

    for (let i = 1; i <= 5; i++) {
        const playerData = {
            name: document.getElementById(`pName_${i}`).value.trim(),
            className: document.getElementById(`pClass_${i}`).value.trim(),
            ingame: document.getElementById(`pIngame_${i}`).value.trim()
        };

        if (i === 1) {
            playerData.email = document.getElementById('pEmail_1').value.trim();
            captainEmail = playerData.email;
            captainName = playerData.name;
        }

        teamData.players.push(playerData);
    }

    const safeGame = gameInput.toLowerCase().replace(/[^a-z0-9]/g, '');
    const safeTeam = teamNameInput.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, '');
    const customDocId = `${safeGame}_${safeTeam}`;

    try {
        await setDoc(doc(db, "registrations", customDocId), teamData);

        if (captainEmail) {
            const templateParams = {
                to_email: captainEmail,
                to_name: captainName,
                team_name: teamNameInput,
                game_name: gameInput,
                p1_name: teamData.players[0].name,
                p1_class: teamData.players[0].className,
                p2_name: teamData.players[1].name,
                p2_class: teamData.players[1].className,
                p3_name: teamData.players[2].name,
                p3_class: teamData.players[2].className,
                p4_name: teamData.players[3].name,
                p4_class: teamData.players[3].className,
                p5_name: teamData.players[4].name,
                p5_class: teamData.players[4].className
            };

            await fetch('send_email.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(templateParams)
            });
        }

        document.querySelectorAll('.form-step').forEach(step => step.classList.remove('active'));
        document.querySelector('.form-step').classList.add('active');

        statusMessage.className = "status-msg success";
        statusMessage.innerText = "Sikeresen leadtad a jelentkezést!";
        regForm.reset();
    } catch (err) {
        statusMessage.className = "status-msg error";
        if (err.code === 'permission-denied') {
            statusMessage.innerText = "Ezzel a névvel már regisztráltak ebben a játékban!";
        } else {
            statusMessage.innerText = "Hiba történt a szerverrel való kommunikációban.";
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = "Jelentkezés leadása";
    }
});
