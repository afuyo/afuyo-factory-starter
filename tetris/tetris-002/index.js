'use strict';

const { createGame } = require('./game');
const { render } = require('./terminal');

render(createGame());
