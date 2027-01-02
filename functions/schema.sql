-- Base D1 des annonces proposées (voir functions/api/[[route]].js).
CREATE TABLE messages (id TEXT PRIMARY KEY, cle TEXT NOT NULL, statut TEXT NOT NULL, cree INTEGER NOT NULL, maj INTEGER NOT NULL, titre TEXT NOT NULL, texte TEXT NOT NULL, nom TEXT NOT NULL, classe TEXT NOT NULL, contact TEXT NOT NULL, departement TEXT NOT NULL DEFAULT '', publier INTEGER NOT NULL, expirer INTEGER NOT NULL, modifie INTEGER NOT NULL DEFAULT 0, motif TEXT NOT NULL DEFAULT '', origine TEXT NOT NULL, par TEXT NOT NULL DEFAULT '');
CREATE INDEX i_messages_statut ON messages(statut, publier);
CREATE INDEX i_messages_origine ON messages(origine, cree);
CREATE TABLE fichiers (id TEXT PRIMARY KEY, message TEXT NOT NULL, pos INTEGER NOT NULL, nom TEXT NOT NULL, type TEXT NOT NULL DEFAULT '', genre TEXT NOT NULL DEFAULT '', taille INTEGER NOT NULL, complet INTEGER NOT NULL DEFAULT 0);
CREATE INDEX i_fichiers_message ON fichiers(message);
CREATE TABLE reglages (cle TEXT PRIMARY KEY, valeur TEXT NOT NULL);
INSERT INTO reglages VALUES ('sel', lower(hex(randomblob(32))));
-- Clés des administrateurs (application admin) : seule l'empreinte SHA-256 est gardée, jamais la clé.
CREATE TABLE cles (id TEXT PRIMARY KEY, nom TEXT NOT NULL, empreinte TEXT NOT NULL UNIQUE, cree INTEGER NOT NULL, vue INTEGER NOT NULL DEFAULT 0);
