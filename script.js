const socket = io();

window.addEventListener("load", function () {
    const ageBox = document.getElementById("age-box");
    const yesBtn = document.getElementById("yes-btn");
    const noBtn = document.getElementById("no-btn");

    const entryScreen = document.getElementById("entry-screen");
    const choiceScreen = document.getElementById("choice-screen");
    const chatScreen = document.getElementById("chat-screen");

    const guestBtn = document.getElementById("guest-btn");
    const namedBtn = document.getElementById("named-btn");
    const nameArea = document.getElementById("name-area");
    const nicknameInput = document.getElementById("nickname-input");
    const startChatBtn = document.getElementById("start-chat-btn");

    const currentUserName = document.getElementById("current-user-name");
    const matchStatus = document.getElementById("match-status");
    const chatBox = document.getElementById("chat-box");
    const messageInput = document.getElementById("message-input");
    const typingIndicator = document.getElementById("typing-indicator");
    const imageInput = document.getElementById("image-input");
    const sendBtn = document.getElementById("send-btn");
    const skipBtn = document.getElementById("skip-btn");
    const stopBtn = document.getElementById("stop-btn");

    const iamBtn = document.getElementById("iam-btn");
    const lookingBtn = document.getElementById("looking-btn");
    const iamMenu = document.getElementById("iam-menu");
    const lookingMenu = document.getElementById("looking-menu");
    const iamSelected = document.getElementById("iam-selected");
    const lookingSelected = document.getElementById("looking-selected");
    const filterOptions = document.querySelectorAll(".filter-option");

    const statOnline = document.getElementById("stat-online");

    let currentName = "ანონიმი";
    let canChat = false;
    let stopped = false;
    let hadPartner = false;
    let typingTimeout = null;
    let isBanned = false;

    setTimeout(() => {
        ageBox.classList.remove("hidden");
        setTimeout(() => {
            ageBox.classList.add("show");
        }, 50);
    }, 2200);

    noBtn.addEventListener("click", function () {
        window.location.href = "https://google.com";
    });

    yesBtn.addEventListener("click", function () {
        if (isBanned) return;

        entryScreen.classList.add("hidden");
        choiceScreen.classList.remove("hidden");
    });

    guestBtn.addEventListener("click", function () {
        if (isBanned) return;
        currentName = "ანონიმი";
        openChat();
    });

    namedBtn.addEventListener("click", function () {
        if (isBanned) return;
        nameArea.classList.remove("hidden");
    });

    startChatBtn.addEventListener("click", function () {
        if (isBanned) return;

        const typedName = nicknameInput.value.trim();

        if (typedName === "") {
            alert("გთხოვ შეიყვანო სახელი ან ნიკნეიმი");
            return;
        }

        currentName = typedName;
        openChat();
    });

    function showBanScreen() {
        isBanned = true;

        entryScreen.classList.add("hidden");
        choiceScreen.classList.add("hidden");
        chatScreen.classList.add("hidden");

        document.body.innerHTML = `
            <div style="display:flex;justify-content:center;align-items:center;height:100vh;background:#0b0b0b;color:#ff4d4d;font-family:Arial,sans-serif;text-align:center;padding:20px;">
                <div style="background:#151515;padding:40px;border-radius:14px;max-width:520px;font-size:32px;font-weight:bold;">
                    თქვენ გადევთ სამუდამო ბანი
                </div>
            </div>
        `;
    }

    function openChat() {
        choiceScreen.classList.add("hidden");
        chatScreen.classList.remove("hidden");
        currentUserName.textContent = "შენი სახელი: " + currentName;
        clearChatForNewSearch();
        canChat = false;
        stopped = false;
        hadPartner = false;
        typingIndicator.textContent = "";
        matchStatus.classList.remove("found");
        matchStatus.textContent = "გეძებნება ადამიანი...";
        socket.emit("find partner");
    }

    function clearChatForNewSearch() {
        chatBox.innerHTML = "";
        typingIndicator.textContent = "";
    }

    function addTextMessage(text, isSelf) {
        const msg = document.createElement("div");
        msg.className = "message " + (isSelf ? "message-self" : "message-other");

        const msgLabel = document.createElement("div");
        msgLabel.className = "message-label";
        msgLabel.textContent = isSelf ? "შენი" : "ის";

        const msgText = document.createElement("div");
        msgText.className = "message-text";
        msgText.textContent = text;

        msg.appendChild(msgLabel);
        msg.appendChild(msgText);
        chatBox.appendChild(msg);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    function addImageMessage(imageData, isSelf) {
        const msg = document.createElement("div");
        msg.className = "message " + (isSelf ? "message-self" : "message-other");

        const msgLabel = document.createElement("div");
        msgLabel.className = "message-label";
        msgLabel.textContent = isSelf ? "შენი" : "ის";

        const img = document.createElement("img");
        img.className = "chat-image";
        img.src = imageData;
        img.alt = "sent image";

        msg.appendChild(msgLabel);
        msg.appendChild(img);
        chatBox.appendChild(msg);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    function addSystemMessage(text) {
        const msg = document.createElement("div");
        msg.className = "system-message";
        msg.textContent = text;

        chatBox.appendChild(msg);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    function sendMessage() {
        const text = messageInput.value.trim();
        if (text === "" || !canChat || isBanned) return;

        socket.emit("chat message", {
            name: currentName,
            message: text
        });

        messageInput.value = "";
        typingIndicator.textContent = "";
    }

    function sendImage() {
        const file = imageInput.files[0];
        if (!file || !canChat || isBanned) return;

        if (!file.type.startsWith("image/")) {
            alert("მხოლოდ სურათის გაგზავნა შეიძლება");
            return;
        }

        const reader = new FileReader();
        reader.onload = function () {
            socket.emit("image message", {
                name: currentName,
                image: reader.result
            });
        };
        reader.readAsDataURL(file);

        imageInput.value = "";
    }

    function closeMenus() {
        iamMenu.classList.add("hidden");
        lookingMenu.classList.add("hidden");
    }

    iamBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        const opening = iamMenu.classList.contains("hidden");
        closeMenus();
        if (opening) {
            iamMenu.classList.remove("hidden");
        }
    });

    lookingBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        const opening = lookingMenu.classList.contains("hidden");
        closeMenus();
        if (opening) {
            lookingMenu.classList.remove("hidden");
        }
    });

    filterOptions.forEach(option => {
        option.addEventListener("click", function () {
            const type = this.dataset.type;
            const value = this.dataset.value;

            if (type === "iam") {
                iamSelected.textContent = value;
            }

            if (type === "looking") {
                lookingSelected.textContent = value;
            }

            closeMenus();
        });
    });

    document.addEventListener("click", function () {
        closeMenus();
    });

    socket.on("banned", function () {
        showBanScreen();
    });

    socket.on("chat message", function (data) {
        const isSelfMessage = data.senderId === socket.id;
        addTextMessage(data.message, isSelfMessage);
    });

    socket.on("image message", function (data) {
        const isSelfMessage = data.senderId === socket.id;
        addImageMessage(data.image, isSelfMessage);
    });

    socket.on("typing", function () {
        if (!canChat || isBanned) return;

        typingIndicator.textContent = "ის წერს...";

        clearTimeout(typingTimeout);

        typingTimeout = setTimeout(() => {
            typingIndicator.textContent = "";
        }, 1500);
    });

    socket.on("online count", function (count) {
        if (statOnline) {
            statOnline.innerHTML = `
                <svg width="22" height="22" viewBox="0 -64 640 640" xmlns="http://www.w3.org/2000/svg" fill="#ffffff" aria-hidden="true" focusable="false">
                    <path d="M96 224c35.3 0 64-28.7 64-64s-28.7-64-64-64-64 28.7-64 64 28.7 64 64 64zm448 0c35.3 0 64-28.7 64-64s-28.7-64-64-64-64 28.7-64 64 28.7 64 64 64zm32 32h-64c-17.6 0-33.5 7.1-45.1 18.6 40.3 22.1 68.9 62 75.1 109.4h66c17.7 0 32-14.3 32-32v-32c0-35.3-28.7-64-64-64zm-256 0c61.9 0 112-50.1 112-112S381.9 32 320 32 208 82.1 208 144s50.1 112 112 112zm76.8 32h-8.3c-20.8 10-43.9 16-68.5 16s-47.6-6-68.5-16h-8.3C179.6 288 128 339.6 128 403.2V432c0 26.5 21.5 48 48 48h288c26.5 0 48-21.5 48-48v-28.8c0-63.6-51.6-115.2-115.2-115.2zm-223.7-13.4C161.5 263.1 145.6 256 128 256H64c-35.3 0-64 28.7-64 64v32c0 17.7 14.3 32 32 32h65.9c6.3-47.4 34.9-87.3 75.2-109.4z"/>
                </svg>
                ${count} ონლაინი
            `;
        }
    });

    socket.on("waiting", function () {
        canChat = false;
        hadPartner = false;
        typingIndicator.textContent = "";
        matchStatus.classList.remove("found");

        if (!stopped) {
            matchStatus.textContent = "გეძებნება ადამიანი...";
        }
    });

    socket.on("partner found", function () {
        clearChatForNewSearch();
        canChat = true;
        stopped = false;
        hadPartner = true;
        matchStatus.textContent = "ნაპოვნია ადამიანი!";
        matchStatus.classList.add("found");
    });

    socket.on("partner skipped", function () {
        canChat = false;
        hadPartner = false;
        stopped = true;
        typingIndicator.textContent = "";
        matchStatus.classList.remove("found");
        clearChatForNewSearch();
        addSystemMessage("კონტაქტი დაიხურა :(");
        matchStatus.textContent = "ძებნა გაჩერებულია";
    });

    socket.on("partner left", function () {
        canChat = false;
        hadPartner = false;
        typingIndicator.textContent = "";
        matchStatus.classList.remove("found");

        if (!stopped) {
            clearChatForNewSearch();
            matchStatus.textContent = "ადამიანი გავიდა. გეძებნება ახალი ადამიანი...";
        }
    });

    socket.on("stopped finding", function () {
        canChat = false;
        stopped = true;
        hadPartner = false;
        typingIndicator.textContent = "";
        matchStatus.classList.remove("found");
        matchStatus.textContent = "ძებნა გაჩერებულია";
        chatBox.innerHTML = "";
    });

    sendBtn.addEventListener("click", sendMessage);

    imageInput.addEventListener("change", function () {
        sendImage();
    });

    messageInput.addEventListener("keydown", function (e) {
        if (canChat && e.key !== "Enter" && !isBanned) {
            socket.emit("typing");
        }

        if (e.key === "Enter") {
            sendMessage();
        }
    });

    skipBtn.addEventListener("click", function () {
        if (isBanned) return;

        const wasInRealChat = hadPartner;

        canChat = false;
        stopped = false;
        hadPartner = false;
        typingIndicator.textContent = "";
        matchStatus.classList.remove("found");
        clearChatForNewSearch();

        if (wasInRealChat) {
            addSystemMessage("კონტაქტი დაიხურა :(");
        }

        matchStatus.textContent = "გეძებნება ახალი ადამიანი...";
        socket.emit("skip partner");
    });

    stopBtn.addEventListener("click", function () {
        if (isBanned) return;
        socket.emit("stop finding");
    });
});