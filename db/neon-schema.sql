CREATE TABLE IF NOT EXISTS marktrial_demo_state (
  id smallint PRIMARY KEY CHECK (id = 1),
  state jsonb NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
