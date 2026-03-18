const token = localStorage.getItem("adminToken");

if (!token) {
    window.location.href = "/admin-login.html";
}

const onlineCount = document.getElementById("online-count");
const chatCount = document.getElementById("chat-count");
const waitingUser = document.getElementById("waiting-user");
const matchingStatus = document.getElementById("matching-status");

const usersList = document.getElementById("users-list");
const chatsList = document.getElementById("chats-list");
const bannedList = document.getElementById("banned-list");
const messagesList = document.getElementById("messages-list");
const imagesList = document.getElementById("images-list");
const eventsList = document.getElementById("events-list");

const refreshBtn = document.getElementById("refresh-btn");
const logoutBtn = document.getElementById("logout-btn");
const stopMatchingBtn = document.getElementById("stop-matching-btn");
const startMatchingBtn = document.getElementById("start-matching-btn");

async function adminFetch(url, options = {}) {
    const res = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "x-admin-token": token,
            ...(options.headers || {})
        }
    });

    if (res.status === 401) {
        localStorage.removeItem("adminToken");
        window.location.href = "/admin-login.html";
        return null;
    }

    return res.json();
}

function rowHtml(left, right) {
    return `
        <div class="admin-row">
            <div class="log-text">${left}</div>
            <div class="admin-actions">${right || ""}</div>
        </div>
    `;
}

async function loadStats() {
    const data = await adminFetch("/admin-stats");
    if (!data) return;

    onlineCount.textContent = data.onlineUsers;
    chatCount.textContent = data.activePairs.length;
    waitingUser.textContent = data.waitingUser || "None";
    matchingStatus.textContent = data.matchingEnabled ? "ON" : "OFF";

    usersList.innerHTML = "";
    chatsList.innerHTML = "";
    bannedList.innerHTML = "";
    messagesList.innerHTML = "";
    imagesList.innerHTML = "";
    eventsList.innerHTML = "";

    data.users.forEach(user => {
        usersList.innerHTML += rowHtml(
            `Socket: ${user.socketId}<br>IP: ${user.ip}<br>Joined: ${user.joinedAt}`,
            `<button data-kick="${user.socketId}">Kick</button>
             <button data-ban="${user.socketId}">Ban IP</button>`
        );
    });

    data.activePairs.forEach(pair => {
        chatsList.innerHTML += rowHtml(
            `${pair.user1} ↔ ${pair.user2}<br>Room: ${pair.roomId}`,
            `<button data-end="${pair.user1}">End Chat</button>`
        );
    });

    data.bannedIps.forEach(ip => {
        bannedList.innerHTML += rowHtml(
            `IP: ${ip}`,
            `<button data-unban="${ip}">Unban</button>`
        );
    });

    data.messageLogs.slice().reverse().forEach(log => {
        messagesList.innerHTML += rowHtml(
            `[${log.time}] ${log.name} (${log.from})<br>${log.message}`
        );
    });

    data.imageLogs.slice().reverse().forEach(log => {
        imagesList.innerHTML += `
            <div class="image-card">
                <div class="log-text">[${log.time}] ${log.name} (${log.from})</div>
                <img src="${log.image}" alt="sent image">
            </div>
        `;
    });

    data.eventLogs.slice().reverse().forEach(log => {
        eventsList.innerHTML += rowHtml(`[${log.time}] ${log.text}`);
    });

    document.querySelectorAll("[data-kick]").forEach(btn => {
        btn.onclick = async () => {
            const socketId = btn.getAttribute("data-kick");
            await adminFetch("/admin/kick-user", {
                method: "POST",
                body: JSON.stringify({ socketId })
            });
            loadStats();
        };
    });

    document.querySelectorAll("[data-ban]").forEach(btn => {
        btn.onclick = async () => {
            const socketId = btn.getAttribute("data-ban");
            await adminFetch("/admin/ban-ip", {
                method: "POST",
                body: JSON.stringify({ socketId })
            });
            loadStats();
        };
    });

    document.querySelectorAll("[data-end]").forEach(btn => {
        btn.onclick = async () => {
            const socketId = btn.getAttribute("data-end");
            await adminFetch("/admin/end-chat", {
                method: "POST",
                body: JSON.stringify({ socketId })
            });
            loadStats();
        };
    });

    document.querySelectorAll("[data-unban]").forEach(btn => {
        btn.onclick = async () => {
            const ip = btn.getAttribute("data-unban");
            await adminFetch("/admin/unban-ip", {
                method: "POST",
                body: JSON.stringify({ ip })
            });
            loadStats();
        };
    });
}

refreshBtn.addEventListener("click", loadStats);

stopMatchingBtn.addEventListener("click", async () => {
    await adminFetch("/admin/stop-matching", {
        method: "POST",
        body: JSON.stringify({})
    });
    loadStats();
});

startMatchingBtn.addEventListener("click", async () => {
    await adminFetch("/admin/start-matching", {
        method: "POST",
        body: JSON.stringify({})
    });
    loadStats();
});

logoutBtn.addEventListener("click", async () => {
    await adminFetch("/admin-logout", {
        method: "POST",
        body: JSON.stringify({})
    });

    localStorage.removeItem("adminToken");
    window.location.href = "/admin-login.html";
});

(async function init() {
    const check = await adminFetch("/admin-verify");
    if (!check || !check.success) return;
    loadStats();
    setInterval(loadStats, 3000);
})();