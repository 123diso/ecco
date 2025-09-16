const socket = io("/", {
  path: "/real-time",
  auth: { clientType: "player", desiredSlot: "2" } 
});

let myRole = null;
const whoami = document.getElementById("whoami");
const statusEl = document.getElementById("status");
const buttons = [...document.querySelectorAll(".choice")];

socket.on("player-assigned", (role) => {
  myRole = role;
  whoami.textContent = role === "player1" ? "Eres Jugador 1" : "Eres Jugador 2";
});

socket.on("viewer-assigned", () => {
  whoami.textContent = "Solo visualización (no puedes jugar desde aquí)";
});

socket.on("players-update", (players) => {
  const ready = players.player1 && players.player2;
  statusEl.textContent = ready ? "¡Elige tu jugada!" : "Esperando a otro jugador…";
  buttons.forEach(b => (b.disabled = !(myRole && ready)));
});

buttons.forEach(btn =>
  btn.addEventListener("click", () => {
    if (!myRole) return;
    buttons.forEach(b => (b.disabled = true));
    socket.emit("player-choice", { player: myRole, choice: btn.dataset.choice });
  })
);

socket.on("next-round", () => {
  if (myRole) buttons.forEach(b => (b.disabled = false));
});


