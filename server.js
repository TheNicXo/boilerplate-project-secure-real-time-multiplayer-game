require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const expect = require('chai');
const socket = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');

const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner.js');

const app = express();
app.use(helmet.noSniff());
app.use(helmet.xssFilter());
app.use(helmet.noCache());
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' }));

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

//For FCC testing purposes and enables user to connect from outside the hosting platform
app.use(cors({origin: '*'})); 

// Index page (static HTML)
app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  }); 

//For FCC testing purposes
fccTestingRoutes(app);
    
// 404 Not Found Middleware
app.use(function(req, res, next) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

const portNum = process.env.PORT || 3000;

// Set up server and tests
const server = app.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV==='test') {
    console.log('Running Tests...');
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }, 1500);
  }
});
const io = socket(server);
let playersList = [];

function randomItem() {
  return {
    id: Date.now(),
    x: Math.floor(Math.random() * 580) + 20,
    y: Math.floor(Math.random() * 420) + 20,
    value: 1
  };
}

let collectible = randomItem();

io.on('connection', (sock) => {
  sock.emit('init', { id: sock.id, playersList, collectible });

  sock.on('new-player', (player) => {
    playersList.push(player);
    io.emit('update-players', playersList);
  });

  sock.on('move-player', ({ id, x, y, score }) => {
    const p = playersList.find((pl) => pl.id === id);
    if (p) {
      p.x = x;
      p.y = y;
      p.score = score;
      io.emit('update-players', playersList);
    }
  });

  sock.on('collect-item', ({ id, score }) => {
    const p = playersList.find((pl) => pl.id === id);
    if (p) p.score = score;
    collectible = randomItem();
    io.emit('update-item', collectible);
    io.emit('update-players', playersList);
  });

  sock.on('disconnect', () => {
    playersList = playersList.filter((p) => p.id !== sock.id);
    io.emit('update-players', playersList);
  });
});
module.exports = app; // For testing
