const { defineUnit } = require("./definition");
const shadows = require("./shadows");
const immuneCells = require("./immuneCells");
const books = require("./books");
const memories = require("./memories");
const constructs = require("./constructs");

const units = {
  ...shadows,
  ...immuneCells,
  ...books,
  ...Object.fromEntries(Object.entries(memories).map(([id, ability]) => [
    id, { ...ability, roles: ["memory-fragment", ...(ability.roles ?? [])] },
  ])),
  ...constructs,
};

function getUnitDefinition(code) {
  return units[code] || defineUnit({
    name: code,
    power: 0,
    description: "",
  });
}

module.exports = { getUnitDefinition };
