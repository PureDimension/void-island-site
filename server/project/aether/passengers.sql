CREATE TABLE IF NOT EXISTS aetherPassengers (
  identityId TEXT PRIMARY KEY NOT NULL,
  uuid TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'guest',
  profile TEXT NOT NULL DEFAULT '这个访客很懒，什么都没写。',
  currentAvatar TEXT NOT NULL DEFAULT 'MGMT_SakurabaEma',
  unlockedAvatars TEXT NOT NULL DEFAULT '["default","XingHui","YingCao","MGMT_SakurabaEma","MGMT_NikaidouHiro","MGMT_SherryTachibana"]'
);
