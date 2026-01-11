// La variable WORDS se carga desde words.js globalmente

const NUMBER_OF_GUESSES = 6;
const WORD_LENGTH = 5;

let guessesRemaining = NUMBER_OF_GUESSES;
let currentGuess = [];
let nextLetter = 0;
let rightGuessString = "";
let gameActive = true;

// Audio Context for sound effects
let audioCtx = null;

function initGame() {
    // Select a random word
    // We filter words to ensure they are 5 letters just in case
    const validWords = WORDS.filter(w => w.length === WORD_LENGTH);
    rightGuessString = validWords[Math.floor(Math.random() * validWords.length)];
    console.log("Secret Word (Debug):", rightGuessString); // Keep for debug, remove in prod if strictly secret

    // Reset state
    guessesRemaining = NUMBER_OF_GUESSES;
    currentGuess = [];
    nextLetter = 0;
    gameActive = true;

    // Clear board
    document.getElementById("board").innerHTML = "";
    initBoard();

    // Clear keyboard
    document.getElementById("keyboard-container").innerHTML = "";
    initKeyboard();

    // Hide Modal
    document.getElementById("game-modal").classList.add("hidden");

    // Listen for inputs
    document.removeEventListener("keyup", handleKeyboard); // Avoid duplicates on restart
    document.addEventListener("keyup", handleKeyboard);
}

function initBoard() {
    let board = document.getElementById("board");

    for (let i = 0; i < NUMBER_OF_GUESSES; i++) {
        let row = document.createElement("div");
        row.className = "row";

        for (let j = 0; j < WORD_LENGTH; j++) {
            let box = document.createElement("div");
            box.className = "tile";
            row.appendChild(box);
        }
        board.appendChild(row);
    }
}

function initKeyboard() {
    const rows = [
        ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
        ["a", "s", "d", "f", "g", "h", "j", "k", "l", "ñ"],
        ["Enter", "z", "x", "c", "v", "b", "n", "m", "Backspace"]
    ];

    const container = document.getElementById("keyboard-container");

    rows.forEach(rowKeys => {
        let rowDiv = document.createElement("div");
        rowDiv.className = "keyboard-row";

        rowKeys.forEach(key => {
            let button = document.createElement("button");
            button.textContent = key === "Backspace" ? "⌫" : key;
            button.className = "key";
            if (key === "Enter" || key === "Backspace") {
                button.classList.add("wide");
            }
            button.setAttribute("data-key", key);
            button.addEventListener("click", () => {
                if (!gameActive) return;

                if (key === "Enter") {
                    checkGuess();
                } else if (key === "Backspace") {
                    deleteLetter();
                } else {
                    insertLetter(key);
                }
            });
            rowDiv.appendChild(button);
        });
        container.appendChild(rowDiv);
    });
}

function handleKeyboard(e) {
    if (!gameActive) return;

    let pressedKey = String(e.key);

    if (pressedKey === "Backspace" || pressedKey === "Delete") {
        deleteLetter();
        return;
    }

    if (pressedKey === "Enter") {
        checkGuess();
        return;
    }

    // Allow only exactly one character that is a letter or ñ
    if (pressedKey.length === 1 && pressedKey.match(/^[a-zñ]$/i)) {
        insertLetter(pressedKey.toLowerCase());
    }
}

function insertLetter(pressedKey) {
    if (nextLetter === 5) {
        return;
    }

    pressedKey = pressedKey.toLowerCase();

    let row = document.getElementsByClassName("row")[6 - guessesRemaining];
    let box = row.children[nextLetter];

    // Animation for popping letter in
    box.classList.add("pop");
    setTimeout(() => box.classList.remove("pop"), 100);

    box.textContent = pressedKey;
    box.setAttribute("data-state", "active");
    box.classList.add("active");

    currentGuess.push(pressedKey);
    nextLetter += 1;

    playSound("type");
}

function deleteLetter() {
    if (nextLetter === 0) {
        return;
    }
    let row = document.getElementsByClassName("row")[6 - guessesRemaining];
    let box = row.children[nextLetter - 1];
    box.textContent = "";
    box.removeAttribute("data-state");
    box.classList.remove("active");

    currentGuess.pop();
    nextLetter -= 1;
}

function checkGuess() {
    let row = document.getElementsByClassName("row")[6 - guessesRemaining];
    let guessString = currentGuess.join("");

    if (currentGuess.length !== WORD_LENGTH) {
        showMessage("¡Faltan letras!");
        shakeRow(row);
        playSound("error");
        return;
    }

    if (!WORDS.includes(guessString)) {
        showMessage("No está en la lista de palabras");
        shakeRow(row);
        playSound("error");
        return;
    }

    // Validation algorithm
    // We need to handle multiples correctly.
    // First pass: Correct letters (Green)
    // Second pass: Present letters (Yellow)

    let rightGuess = Array.from(rightGuessString);
    let checkTitleState = Array(5).fill("absent"); // Default to absent
    let rightGuessRemaining = [...rightGuess]; // To track which letters from answer are used for Yellows

    // First Pass - Find Greens
    for (let i = 0; i < 5; i++) {
        if (rightGuess[i] === currentGuess[i]) {
            checkTitleState[i] = "correct";
            rightGuessRemaining[i] = null; // Mark as used
        }
    }

    // Second Pass - Find Yellows
    for (let i = 0; i < 5; i++) {
        if (checkTitleState[i] === "correct") continue;

        let letter = currentGuess[i];
        let indexInRemaining = rightGuessRemaining.indexOf(letter);

        if (indexInRemaining !== -1) {
            checkTitleState[i] = "present";
            rightGuessRemaining[indexInRemaining] = null; // Mark used
        }
    }

    // Apply animations and colors with delay
    for (let i = 0; i < 5; i++) {
        let box = row.children[i];
        let letter = currentGuess[i];
        let state = checkTitleState[i];

        let delay = 250 * i;
        setTimeout(() => {
            // Flip animation
            box.classList.add("flip");

            box.setAttribute("data-state", state);
            shadeKeyboard(letter, state);
            playSound("flip");
        }, delay);
    }

    // Handle game logic after animation completes
    setTimeout(() => {
        if (guessString === rightGuessString) {
            gameActive = false;
            showMessage("¡¡Ganaste!!", 2000);
            playSound("win");
            showModal("¡Ganaste!", "La palabra era: " + rightGuessString.toUpperCase());
            return;
        } else {
            guessesRemaining -= 1;
            currentGuess = [];
            nextLetter = 0;

            if (guessesRemaining === 0) {
                gameActive = false;
                showMessage("¡Fin del juego!", 2000);
                playSound("lose");
                showModal("Perdiste", "La palabra era: " + rightGuessString.toUpperCase());
            }
        }
    }, 250 * 5); // Wait for all flips
}

function shadeKeyboard(letter, state) {
    let keyButton = document.querySelector(`button[data-key='${letter}']`);
    if (!keyButton) return;

    let oldState = keyButton.getAttribute("data-state");

    // Priority: correct > present > absent
    if (state === "correct") {
        keyButton.setAttribute("data-state", "correct");
        return;
    }

    if (state === "present" && oldState !== "correct") {
        keyButton.setAttribute("data-state", "present");
        return;
    }

    if (state === "absent" && oldState !== "correct" && oldState !== "present") {
        keyButton.setAttribute("data-state", "absent");
        return;
    }
}

function showMessage(text, duration = 1000) {
    const container = document.getElementById("message-container");
    const msg = document.createElement("div");
    msg.className = "message";
    msg.textContent = text;

    container.appendChild(msg);

    setTimeout(() => {
        msg.style.opacity = "0";
        setTimeout(() => {
            container.removeChild(msg);
        }, 500);
    }, duration);
}

function shakeRow(row) {
    row.classList.add("shake");
    setTimeout(() => {
        row.classList.remove("shake");
    }, 600);
}

function showModal(title, body) {
    setTimeout(() => {
        document.getElementById("modal-title").innerText = title;
        document.getElementById("modal-message").innerText = body;
        document.getElementById("game-modal").classList.remove("hidden");
    }, 1500);
}

// Sound Effects using Web Audio API
function playSound(type) {
    if (!audioCtx) {
        // Init on first interaction if possible, or usually handled by button click
        // Browsers block AudioContext unless user gesture.
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            return;
        }
    }

    // Resume if suspended (browser policy)
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    // Types
    if (type === "type") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
    } else if (type === "flip") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(300, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === "error") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
    } else if (type === "win") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        osc.frequency.setValueAtTime(600, audioCtx.currentTime + 0.1);
        osc.frequency.setValueAtTime(1000, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.6);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.6);
    } else if (type === "lose") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(300, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.5);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
    }
}

// Restart
document.getElementById("restart-btn").addEventListener("click", () => {
    initGame();
});

// Start Game
initGame();
