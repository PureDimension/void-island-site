function isStage3CombatAttacker(self, attacker) {
  return self?.id && attacker?.id && self.id === attacker.id;
}

module.exports = { isStage3CombatAttacker };
