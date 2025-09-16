const socket = io("/", { path: "/real-time", auth: { clientType: "monitor" } });

const p1Status = document.getElementById("p1-status");
const p2Status = document.getElementById("p2-status");
const p1Choice = document.getElementById("p1-choice");
const p2Choice = document.getElementById("p2-choice");
const result = document.getElementById("result");
const s1 = document.getElementById("s1");
const s2 = document.getElementById("s2");

const icon = { rock: "✊", paper: "✋", scissors: "✌️" };

socket.on("players-update", (players) => {
  p1Status.textContent = players.player1 ? "Conectado" : "Desconectado";
  p2Status.textContent = players.player2 ? "Conectado" : "Desconectado";
  result.textContent = players.player1 && players.player2 ? "Elige tu jugada" : "Esperando jugadores…";
});

socket.on("game-ready", () => {
  p1Choice.textContent = "-";
  p2Choice.textContent = "-";
  result.textContent = "Elige tu jugada";
});

socket.on("choice-made", ({ player, choice }) => {
  if (player === "player1") p1Choice.textContent = icon[choice];
  if (player === "player2") p2Choice.textContent = icon[choice];
});

socket.on("game-result", ({ result: r, player1Choice, player2Choice }) => {
  p1Choice.textContent = icon[player1Choice];
  p2Choice.textContent = icon[player2Choice];
  result.textContent = r;
});

socket.on("scores-update", (scores) => {
  s1.textContent = scores.player1;
  s2.textContent = scores.player2;
});

socket.on("next-round", () => {
  result.textContent = "Nueva ronda…";
});

socket.on("player-disconnected", () => {
  result.textContent = "Un jugador se desconectó. Reiniciando…";
});


