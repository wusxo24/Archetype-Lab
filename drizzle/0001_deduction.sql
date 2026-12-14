CREATE TABLE rpg_users (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL CHECK(revision>=0));
--> statement-breakpoint
CREATE TABLE rpg_frameworks (id TEXT PRIMARY KEY);
--> statement-breakpoint
INSERT INTO rpg_frameworks (id) VALUES ('MBTI'), ('Enneagram'), ('Instinctual Variants'), ('Tritype'), ('Socionics'), ('Attitudinal Psyche');
--> statement-breakpoint
CREATE TABLE rpg_profiles (
  owner TEXT NOT NULL REFERENCES rpg_users(owner),
  id TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner,id)
);
--> statement-breakpoint
CREATE TABLE rpg_journal_entries (
  owner TEXT NOT NULL REFERENCES rpg_users(owner),
  id TEXT NOT NULL,
  raw TEXT NOT NULL,
  PRIMARY KEY(owner,id)
);
--> statement-breakpoint
CREATE TABLE rpg_observations (
  owner TEXT NOT NULL REFERENCES rpg_users(owner),
  id TEXT NOT NULL,
  profile_id TEXT,
  journal_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner,id),
  FOREIGN KEY(owner,profile_id) REFERENCES rpg_profiles(owner,id),
  FOREIGN KEY(owner,journal_id) REFERENCES rpg_journal_entries(owner,id)
);
--> statement-breakpoint
CREATE TABLE rpg_evidence (
  owner TEXT NOT NULL REFERENCES rpg_users(owner),
  id TEXT NOT NULL,
  observation_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner,id),
  FOREIGN KEY(owner,observation_id) REFERENCES rpg_observations(owner,id)
);
--> statement-breakpoint
CREATE TABLE rpg_investigations (
  owner TEXT NOT NULL REFERENCES rpg_users(owner),
  id TEXT NOT NULL,
  profile_id TEXT,
  framework_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner,id),
  FOREIGN KEY(owner,profile_id) REFERENCES rpg_profiles(owner,id),
  FOREIGN KEY(framework_id) REFERENCES rpg_frameworks(id)
);
--> statement-breakpoint
CREATE TABLE rpg_hypotheses (
  owner TEXT NOT NULL REFERENCES rpg_users(owner),
  id TEXT NOT NULL,
  profile_id TEXT,
  investigation_id TEXT,
  framework_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner,id),
  FOREIGN KEY(owner,profile_id) REFERENCES rpg_profiles(owner,id),
  FOREIGN KEY(owner,investigation_id) REFERENCES rpg_investigations(owner,id),
  FOREIGN KEY(framework_id) REFERENCES rpg_frameworks(id)
);
--> statement-breakpoint
CREATE TABLE rpg_hypothesis_revisions (
  owner TEXT NOT NULL REFERENCES rpg_users(owner),
  id TEXT NOT NULL,
  hypothesis_id TEXT,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner,id),
  FOREIGN KEY(owner,hypothesis_id) REFERENCES rpg_hypotheses(owner,id)
);
--> statement-breakpoint
CREATE TABLE rpg_analyses (
  owner TEXT NOT NULL REFERENCES rpg_users(owner),
  id TEXT NOT NULL,
  profile_id TEXT,
  investigation_id TEXT,
  framework_id TEXT NOT NULL,
  hypothesis_id TEXT,
  compare_id TEXT,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner,id),
  FOREIGN KEY(owner,profile_id) REFERENCES rpg_profiles(owner,id),
  FOREIGN KEY(owner,investigation_id) REFERENCES rpg_investigations(owner,id),
  FOREIGN KEY(framework_id) REFERENCES rpg_frameworks(id),
  FOREIGN KEY(owner,hypothesis_id) REFERENCES rpg_hypotheses(owner,id),
  FOREIGN KEY(owner,compare_id) REFERENCES rpg_hypotheses(owner,id)
);
--> statement-breakpoint
CREATE TABLE rpg_xp_transactions (
  owner TEXT NOT NULL REFERENCES rpg_users(owner),
  id TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner,id)
);
--> statement-breakpoint
CREATE TABLE rpg_practice (
  owner TEXT NOT NULL REFERENCES rpg_users(owner),
  id TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner,id)
);
--> statement-breakpoint
CREATE TABLE rpg_analysis_observations (
    owner TEXT NOT NULL,
    analysis_id TEXT NOT NULL,
    observation_id TEXT NOT NULL,
    PRIMARY KEY(owner,analysis_id,observation_id),
    FOREIGN KEY(owner,analysis_id) REFERENCES rpg_analyses(owner,id),
    FOREIGN KEY(owner,observation_id) REFERENCES rpg_observations(owner,id)
  );
--> statement-breakpoint
CREATE TABLE rpg_analysis_evidence (
    owner TEXT NOT NULL,
    analysis_id TEXT NOT NULL,
    evidence_id TEXT NOT NULL,
    PRIMARY KEY(owner,analysis_id,evidence_id),
    FOREIGN KEY(owner,analysis_id) REFERENCES rpg_analyses(owner,id),
    FOREIGN KEY(owner,evidence_id) REFERENCES rpg_evidence(owner,id)
  );
--> statement-breakpoint
CREATE TABLE rpg_missions (id TEXT PRIMARY KEY);
--> statement-breakpoint
INSERT INTO rpg_missions (id) VALUES ('drive'),('attention'),('habit'),('pattern'),('decision'),('position'),('challenge'),('rivals'),('context');
--> statement-breakpoint
CREATE TABLE rpg_mission_completions (
  owner TEXT NOT NULL,
  mission_id TEXT NOT NULL,
  practice_id TEXT NOT NULL,
  PRIMARY KEY(owner,mission_id),
  FOREIGN KEY(owner,practice_id) REFERENCES rpg_practice(owner,id)
);
--> statement-breakpoint
CREATE TABLE rpg_progression (owner TEXT PRIMARY KEY REFERENCES rpg_users(owner), xp INTEGER NOT NULL, rank INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE rpg_cosmetic_unlocks (owner TEXT NOT NULL REFERENCES rpg_users(owner), rank INTEGER NOT NULL, PRIMARY KEY(owner,rank));
