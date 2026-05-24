document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("loginForm");
    const message = document.getElementById("message");
    const loginBox = document.querySelector(".login-box");

    if (!form) return;

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        // 1. Setup Elements
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value.trim();
        const btn = form.querySelector(".prime-btn") || form.querySelector("button");

        // 2. Visual Feedback (Loading State)
        btn.innerHTML = '<span class="loader"></span> Authenticating...';
        btn.style.opacity = "0.7";
        btn.style.pointerEvents = "none"; // Prevent double-clicking

        // 3. Simulated Network Delay (Professional Touch)
        setTimeout(() => {
            if (email === "rahul@gmail.com" && password === "RAHUL") {
                // SUCCESS STATE
                btn.innerHTML = "Welcome, Grandmaster";
                btn.style.background = "#2ecc71";
                btn.style.color = "#fff";
                btn.style.opacity = "1";
                
                message.style.color = "#2ecc71";
                message.innerText = "Login Successful! Preparing the board...";

                // Store session
                localStorage.setItem("user", email);

                // Smooth Page Exit
                setTimeout(() => {
                    document.body.style.opacity = "0";
                    setTimeout(() => {
                        window.location.href = "dashboard.html";
                    }, 400);
                }, 800);

            } else {
                // FAILURE STATE
                btn.innerHTML = "Enter Arena";
                btn.style.opacity = "1";
                btn.style.pointerEvents = "all";
                
                message.style.color = "#ff4757";
                message.innerText = "Invalid credentials. Try again.";

                // Professional Shake Effect
                loginBox.classList.add('shake');
                setTimeout(() => {
                    loginBox.classList.remove('shake');
                }, 400);
            }
        }, 1200); // 1.2s feels more "secure" than a fast flash
    });
});

/**
 * Toggles the password visibility between dots and text
 */
function togglePassword() {
    const passInput = document.getElementById('password');
    const toggleIcon = document.querySelector('.toggle-pass');
    
    if (passInput.getAttribute('type') === 'password') {
        passInput.setAttribute('type', 'text');
        if (toggleIcon) toggleIcon.innerText = '🔒'; // Optional: Change icon
    } else {
        passInput.setAttribute('type', 'password');
        if (toggleIcon) toggleIcon.innerText = '👁️';
    }
}
