const express = require("express");
const cors = require("cors");
const path = require("path");
const { createServer } = require("http");
const { Server } = require("socket.io");


const app = express();

app.use(express.json());
app.use(cors());

app.use("/app1", express.static(path.join(__dirname, "app1")));      
app.use("/app2", express.static(path.join(__dirname, "app2")));      
app.use("/monitor", express.static(path.join(__dirname, "monitor"))); 


app.get("/", (req, res) => res.redirect("/monitor"));


let users = [{ id: 1, name: "John Doe" }];
app.get("/users", (req, res) => res.send(users));
app.post("/users", (req, res) => {
  const { id, name } = req.body;
  users.push({ id, name });
  res.send(users);
});
app.post("/change-screen", (req, res) => {
  io.emit("next-screen");
  res.send({ message: "Cambio de pantalla exitoso" });
});


const httpServer = createServer(app);
const io = new Server(httpServer, { path: "/real-time", cors: { origin: "*" } });


const gameState = {
  players: {},                              
  choices: { player1: null, player2: null },
  scores:  { player1: 0,    player2: 0    },
};

io.on("connection", (socket) => {
  const clientType  = socket.handshake.auth?.clientType || "player"; 
  const desiredSlot = socket.handshake.auth?.desiredSlot;            
  console.log("Conectado:", socket.id, "tipo:", clientType, "slot:", desiredSlot);


  if (clientType === "monitor") {
    socket.emit("viewer-assigned");
    io.emit("players-update", gameState.players);
    socket.on("disconnect", () => io.emit("players-update", gameState.players));
    return;
  }

  let assigned = null;
  if (desiredSlot === "1" && !gameState.players.player1) {
    assigned = "player1"; gameState.players.player1 = socket.id;
  } else if (desiredSlot === "2" && !gameState.players.player2) {
    assigned = "player2"; gameState.players.player2 = socket.id;
  } else if (!gameState.players.player1) {
    assigned = "player1"; gameState.players.player1 = socket.id;
  } else if (!gameState.players.player2) {
    assigned = "player2"; gameState.players.player2 = socket.id;
  } else {
    socket.emit("game-full");
    return;
  }

  socket.emit("player-assigned", assigned);
  io.emit("players-update", gameState.players);

  if (gameState.players.player1 && gameState.players.player2) {
    gameState.choices = { player1: null, player2: null };
    io.emit("game-ready");
  }

  socket.on("player-choice", ({ player, choice }) => {
    if (gameState.players[player] !== socket.id) return; 
    gameState.choices[player] = choice;
    io.emit("choice-made", { player, choice });

    if (gameState.choices.player1 && gameState.choices.player2) {
      const result = determineWinner(gameState.choices.player1, gameState.choices.player2);
      if (result.winner === "player1") gameState.scores.player1++;
      if (result.winner === "player2") gameState.scores.player2++;
      io.emit("game-result", result);
      io.emit("scores-update", gameState.scores);
      setTimeout(() => {
        gameState.choices = { player1: null, player2: null };
        io.emit("next-round");
      }, 3000);
    }
  });

  socket.on("disconnect", () => {
    if (gameState.players.player1 === socket.id) delete gameState.players.player1;
    if (gameState.players.player2 === socket.id) delete gameState.players.player2;
    gameState.choices = { player1: null, player2: null };
    io.emit("players-update", gameState.players);
    io.emit("player-disconnected");
  });
});


function determineWinner(p1, p2) {
  if (p1 === p2) return { result: "Empate", winner: null, player1Choice: p1, player2Choice: p2 };
  const p1Wins =
    (p1 === "rock"     && p2 === "scissors") ||
    (p1 === "paper"    && p2 === "rock")     ||
    (p1 === "scissors" && p2 === "paper");
  return {
    result:  p1Wins ? "¡Jugador 1 gana!" : "¡Jugador 2 gana!",
    winner:  p1Wins ? "player1" : "player2",
    player1Choice: p1,
    player2Choice: p2,
  };
}


httpServer.listen(5050, () => console.log("Servidor en http://localhost:5050"));
