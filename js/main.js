import { Game } from './game.js';
import { UI } from './ui.js';

const ui = new UI(null);
const game = new Game(ui);
ui.game = game;
window.ashenOath = {
  game,
  version: '0.4.0',
  showHub: () => game.showHub(),
  newRun: () => game.startRun(game.character)
};
