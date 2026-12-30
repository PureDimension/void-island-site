const { bookActions } = require("./books");
const { gatewayActions } = require("./gateway");

module.exports = { ...gatewayActions, ...bookActions };
