const loginBtn = document.getElementById("login-btn");
const errorBox = document.getElementById("error-box");

loginBtn.addEventListener("click", async () => {
    errorBox.textContent = "";

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    const res = await fetch("/admin-login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ username, password })
    });

    const data = await res.json();

    if (!data.success) {
        errorBox.textContent = "Wrong username or password";
        return;
    }

    localStorage.setItem("adminToken", data.token);
    window.location.href = "/admin.html";
});