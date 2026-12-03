ALTER TABLE group_devices ADD COLUMN participant_count integer NOT NULL DEFAULT 1 CHECK(participant_count>0);
