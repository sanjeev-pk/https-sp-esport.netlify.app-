const viewButtons = document.querySelectorAll(".viewBtn");
const popup = document.getElementById("popup");
const popupDetails = document.getElementById("popupDetails");
const closeBtn = document.querySelector(".closeBtn");

// Data for each box
const data = {
    1: "<h2>Solo Tournament 🔥</h2>Time: 3:00 PM <p>Total Player - 48</p><p>Entry Fee: ₹10</p><h3>Prize</h3><p> 1st🥇 16+ Kills</span> — Reward: <strong> ₹70</strong></p><p> 2nd🥈 8–15 Kills</span> — Reward: <strong>₹30</strong></p><p>3nd🥉 4–7 Kills</span> — Reward: <strong>₹10</strong></p>",
    2: "<h2>Squad Tournament 🔥</h2><p>Total Player - 48</p>Time: 6:00 PM <p>Date: 15/ 04 / 2026 April</p><p>Entry Fee: ₹40</p><h3>Prize</h3><p> 1st🥇 Squad Team</span> - Reward: <strong> ₹100</strong></p><p> 2nd🥈 Squad Team</span> - Reward: <strong>₹80</strong></p>"
};
viewButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        popup.style.display = "block";
        popupDetails.innerHTML = data[id];
    });
});

// Close button
closeBtn.onclick = () => {
    popup.style.display = "none";
};

// Click outside popup
window.onclick = (e) => {
    if (e.target === popup) {
        popup.style.display = "none";
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const whatsAppURL = 'https://whatsapp.com/channel/0029Vb7FSms3LdQd6yCU7o0a';

    const button = document.createElement('button');
    button.classList.add('whatsapp-btn');
    button.setAttribute('aria-label', 'Open WhatsApp group invite in new tab');
    const icon = document.createElement('img');
    icon.src = 'https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg';
    icon.alt = 'WhatsApp Icon';

    button.appendChild(icon);

    // No sound on click, only vibration is needed

    button.addEventListener('click', () => {
        if (navigator.vibrate) {
            // More noticeable vibration pattern (similar to system back click/feedback)
            navigator.vibrate([150, 40, 150]); // Vibrate for 100ms, pause for 50ms, then vibrate for another 100ms
        }
        window.open(whatsAppURL, '_blank', 'noopener,noreferrer');
    });

    document.body.appendChild(button);
});
