CREATE TABLE IF NOT EXISTS meals (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  name TEXT NOT NULL,
  slot TEXT NOT NULL,
  kcal INTEGER NOT NULL,
  protein_g REAL NOT NULL DEFAULT 0,
  carbs_g REAL NOT NULL DEFAULT 0,
  fat_g REAL NOT NULL DEFAULT 0,
  logged_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workouts (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  title TEXT NOT NULL,
  duration_min INTEGER NOT NULL,
  volume_lb INTEGER NOT NULL,
  url TEXT
);

CREATE TABLE IF NOT EXISTS seeded (k TEXT PRIMARY KEY);

INSERT OR IGNORE INTO meals (id, day, name, slot, kcal, protein_g, carbs_g, fat_g, logged_at)
SELECT * FROM (VALUES
  ('seed-m1', '2026-12-30', 'Indian chai with milk & sugar (1 cup)', 'Breakfast', 100, 3, 14, 4, '2026-12-30T16:00:00.000Z'),
  ('seed-m2', '2026-12-30', 'Croissant bread (2 slices)', 'Breakfast', 220, 6, 36, 10, '2026-12-30T16:01:00.000Z'),
  ('seed-m3', '2026-12-30', 'Paneer curry (1.5 cups)', 'Lunch', 550, 25, 25, 40, '2026-12-30T20:00:00.000Z'),
  ('seed-m4', '2026-12-30', 'White rice (3 cups cooked)', 'Lunch', 615, 13, 135, 1, '2026-12-30T20:01:00.000Z'),
  ('seed-m5', '2026-12-30', 'Plain yogurt (2 tbsp)', 'Lunch', 20, 1, 2, 1, '2026-12-30T20:02:00.000Z'),
  ('seed-m6', '2026-12-30', 'Starbucks Iced Sugar Cookie Latte (grande)', 'Snack', 210, 8, 34, 4, '2026-12-30T23:00:00.000Z')
) WHERE NOT EXISTS (SELECT 1 FROM seeded WHERE k = 'v1');

INSERT OR IGNORE INTO workouts (id, day, title, duration_min, volume_lb, url)
SELECT * FROM (VALUES
  ('hevy-Tz6z0HK0ZjP', '2026-12-29', 'Chest n. Triceps', 111, 21795, 'https://hevy.com/workout/Tz6z0HK0ZjP'),
  ('hevy-4IdMDvhzaWP', '2026-12-28', 'Legs', 71, 34600, 'https://hevy.com/workout/4IdMDvhzaWP'),
  ('hevy-qPhGfRjfQhs', '2026-12-23', 'Legs', 74, 42610, 'https://hevy.com/workout/qPhGfRjfQhs'),
  ('hevy-KDG0m45bxfx', '2026-12-22', 'Back, Shoulder n Biceps', 74, 18536, 'https://hevy.com/workout/KDG0m45bxfx'),
  ('hevy-jZbRNGDZiY9', '2026-12-21', 'Chest n. Triceps', 107, 21682, 'https://hevy.com/workout/jZbRNGDZiY9'),
  ('hevy-cch4Gb2dVEn', '2026-12-19', 'Chest n. Triceps', 119, 20705, 'https://hevy.com/workout/cch4Gb2dVEn'),
  ('hevy-mNNWYBlL1Mo', '2026-12-18', 'Legs', 81, 46540, 'https://hevy.com/workout/mNNWYBlL1Mo'),
  ('hevy-eHFQpEMoLMN', '2026-12-16', 'Back, Shoulder n Biceps', 108, 23310, 'https://hevy.com/workout/eHFQpEMoLMN'),
  ('hevy-m3rjnQvNjrQ', '2026-12-15', 'Chest n. Triceps', 131, 25195, 'https://hevy.com/workout/m3rjnQvNjrQ'),
  ('hevy-S0GAJisJ3JC', '2026-12-14', 'Legs', 73, 42610, 'https://hevy.com/workout/S0GAJisJ3JC'),
  ('hevy-aLWZy22cpIH', '2026-12-11', 'Back, Shoulder n Biceps', 118, 23961, 'https://hevy.com/workout/aLWZy22cpIH'),
  ('hevy-4oiKv8TQI2G', '2026-12-10', 'Chest n. Triceps', 99, 19540, 'https://hevy.com/workout/4oiKv8TQI2G'),
  ('hevy-b718pSlnOWJ', '2026-12-08', 'Back, Shoulder n Biceps', 126, 25148, 'https://hevy.com/workout/b718pSlnOWJ'),
  ('hevy-tBXJdEgeE6Z', '2026-12-07', 'Chest n. Triceps', 120, 22565, 'https://hevy.com/workout/tBXJdEgeE6Z'),
  ('hevy-YkChJB6v6fx', '2026-12-04', 'Chest n. Triceps', 67, 17832, 'https://hevy.com/workout/YkChJB6v6fx'),
  ('hevy-JoTSL1VRkMu', '2026-12-03', 'Legs', 75, 18790, 'https://hevy.com/workout/JoTSL1VRkMu'),
  ('hevy-QAut0KxvBG4', '2026-12-02', 'Back, Shoulder n Biceps', 128, 21224, 'https://hevy.com/workout/QAut0KxvBG4'),
  ('hevy-m88msk8f0AA', '2026-12-01', 'Chest n. Triceps', 90, 19608, 'https://hevy.com/workout/m88msk8f0AA')
) WHERE NOT EXISTS (SELECT 1 FROM seeded WHERE k = 'v1');

INSERT OR IGNORE INTO seeded (k) VALUES ('v1');

-- Per-meal time and display preference
CREATE TABLE IF NOT EXISTS meal_meta (
  id TEXT PRIMARY KEY,
  time TEXT,
  short_name TEXT,
  use_short INTEGER NOT NULL DEFAULT 1
);

-- One-time migration: default times by slot for meals logged before times existed
INSERT OR IGNORE INTO meal_meta (id, time, use_short)
SELECT id,
  CASE slot WHEN 'Breakfast' THEN '08:30' WHEN 'Lunch' THEN '13:00' WHEN 'Snack' THEN '16:00' ELSE '19:30' END,
  1
FROM meals WHERE NOT EXISTS (SELECT 1 FROM seeded WHERE k = 'v2');

INSERT OR IGNORE INTO seeded (k) VALUES ('v2');

-- Workouts logged with the in-app logger: sets, times and the Hevy hand-off
CREATE TABLE IF NOT EXISTS workout_detail (
  id TEXT PRIMARY KEY,
  start_time TEXT,
  started_at INTEGER,
  ended_at INTEGER,
  exercises TEXT NOT NULL DEFAULT '[]',
  hevy_sent INTEGER NOT NULL DEFAULT 0,
  hevy_requested_at TEXT
);

-- The in-progress workout, one per reader
CREATE TABLE IF NOT EXISTS active_workout (
  actor TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at TEXT
);

-- Hevy exercise template ids by exercise name
CREATE TABLE IF NOT EXISTS exercise_templates (
  name TEXT PRIMARY KEY,
  template_id TEXT NOT NULL
);

INSERT OR IGNORE INTO exercise_templates (name, template_id) VALUES
  ('Behind the Back Curl (Cable)', '2DBCA395'),
  ('Bench Press (Barbell)', '79D0BB3A'),
  ('Bulgarian Split Squat (Dumbbell)', 'B5D3A742'),
  ('Cable Fly Crossovers', '651F844C'),
  ('Calf Press (Machine)', '91237BDD'),
  ('Chest Fly (Machine)', '78683336'),
  ('Hip Adduction (Machine)', '8BEBFED6'),
  ('Incline Bench Press (Barbell)', '50DFDFAB'),
  ('Incline Bench Press (Dumbbell)', '07B38369'),
  ('Iso-Lateral Row (Machine)', 'AA1EB7D8'),
  ('JM Press', '8c111386-cd82-4305-a2a2-fac504d51891'),
  ('Kelsal Shrug', '8b7586d7-87cf-4f98-9535-7f85f5ab0ac5'),
  ('Lat Pulldown (Cable)', '6A6C31A5'),
  ('Lateral Raise (Machine)', 'D5D0354D'),
  ('Leg Extension (Machine)', '75A4F6C4'),
  ('Marcus RoWs', '91fa3b2e-5dd9-4e00-a71c-c725d785161c'),
  ('Overhead Triceps Extension (Cable)', 'B5EFBF9C'),
  ('Preacher Curl (Machine)', '1E9A6B8E'),
  ('Pullover (Machine)', 'B123DD01'),
  ('Reverse Flys (Single Arm)', '42b43ce0-f43a-48b0-9fae-99361311c8a9'),
  ('Seated Cable Row - V Grip (Cable)', '0393F233'),
  ('Seated Incline Curl (Dumbbell)', '8BAB2735'),
  ('Seated Leg Curl (Machine)', '11A123F3'),
  ('Shoulder Press (Dumbbell)', '878CD1D0'),
  ('Single Arm Lateral Raise (Cable)', 'DE68C825'),
  ('Sit Up (Weighted)', '9237BA12'),
  ('Triceps Dip (Weighted)', '10347BAC'),
  ('Triceps Dip', '28BB4A95'),
  ('Triceps Extension (Cable)', '21310F5F'),
  ('Triceps Pushdown', '93A552C6');

-- Routines, imported from Hevy, editable here
CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  pos INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS routine_exercises (
  routine_id TEXT NOT NULL,
  pos INTEGER NOT NULL,
  name TEXT NOT NULL,
  sets INTEGER NOT NULL,
  reps TEXT NOT NULL,
  rest_sec INTEGER,
  template_id TEXT,
  PRIMARY KEY (routine_id, pos)
);

INSERT OR IGNORE INTO routines (id, name, pos)
SELECT * FROM (VALUES
  ('r-upper', 'Upper', 1),
  ('r-back', 'Back, Shoulder n Biceps', 2),
  ('r-chest', 'Chest n. Triceps', 3),
  ('r-legs', 'Legs', 4)
) WHERE NOT EXISTS (SELECT 1 FROM seeded WHERE k = 'v3');

INSERT OR IGNORE INTO routine_exercises (routine_id, pos, name, sets, reps, rest_sec, template_id)
SELECT v.column1, v.column2, v.column3, v.column4, v.column5, v.column6, t.template_id FROM (VALUES
  ('r-upper', 1, 'Chest Fly (Machine)', 2, '8', 120),
  ('r-upper', 2, 'Bench Press (Barbell)', 3, '6-10', NULL),
  ('r-upper', 3, 'Incline Bench Press (Barbell)', 3, '6-8', NULL),
  ('r-upper', 4, 'Cable Fly Crossovers', 2, '12-15', NULL),
  ('r-upper', 5, 'Marcus RoWs', 2, '10', 135),
  ('r-upper', 6, 'Lat Pulldown (Cable)', 2, '8', NULL),
  ('r-upper', 7, 'Kelsal Shrug', 2, '8-10', NULL),
  ('r-upper', 8, 'Single Arm Lateral Raise (Cable)', 2, '15', NULL),
  ('r-upper', 9, 'Reverse Flys (Single Arm)', 2, '8', NULL),
  ('r-upper', 10, 'Shoulder Press (Dumbbell)', 2, '12', 150),
  ('r-upper', 11, 'Triceps Pushdown', 2, '10-12', NULL),
  ('r-upper', 12, 'Overhead Triceps Extension (Cable)', 2, '10-12', 135),
  ('r-upper', 13, 'Triceps Dip', 2, '8-10', 65),
  ('r-upper', 14, 'JM Press', 2, '8', NULL),
  ('r-upper', 15, 'Behind the Back Curl (Cable)', 2, '10', NULL),
  ('r-upper', 16, 'Lateral Raise (Machine)', 2, '25', NULL),
  ('r-upper', 17, 'Preacher Curl (Machine)', 2, '10', NULL),
  ('r-back', 1, 'Lat Pulldown (Cable)', 3, '8', 115),
  ('r-back', 2, 'Seated Cable Row - V Grip (Cable)', 3, '6', 180),
  ('r-back', 3, 'Single Arm Lateral Raise (Cable)', 2, '6', 165),
  ('r-back', 4, 'Iso-Lateral Row (Machine)', 3, '6', 120),
  ('r-back', 5, 'Reverse Flys (Single Arm)', 3, '6-8', 75),
  ('r-back', 6, 'Behind the Back Curl (Cable)', 3, '8-10', 70),
  ('r-back', 7, 'Seated Incline Curl (Dumbbell)', 3, '8', 120),
  ('r-back', 8, 'Preacher Curl (Machine)', 2, '6', NULL),
  ('r-back', 9, 'Pullover (Machine)', 3, '8', NULL),
  ('r-chest', 1, 'Bench Press (Barbell)', 4, '4-8', 180),
  ('r-chest', 2, 'Triceps Pushdown', 2, '12', 180),
  ('r-chest', 3, 'Chest Fly (Machine)', 3, '6', 120),
  ('r-chest', 4, 'Cable Fly Crossovers', 3, '6', 120),
  ('r-chest', 5, 'Incline Bench Press (Dumbbell)', 3, '6', 165),
  ('r-chest', 6, 'Shoulder Press (Dumbbell)', 3, '8', 180),
  ('r-chest', 7, 'Triceps Extension (Cable)', 3, '6', 95),
  ('r-chest', 8, 'Triceps Dip (Weighted)', 2, '4-6', 105),
  ('r-chest', 9, 'Lateral Raise (Machine)', 3, '10', 150),
  ('r-legs', 1, 'Hip Adduction (Machine)', 2, '10', NULL),
  ('r-legs', 2, 'Leg Extension (Machine)', 2, '8', 150),
  ('r-legs', 3, 'Seated Leg Curl (Machine)', 2, '8', 90),
  ('r-legs', 4, 'Calf Press (Machine)', 2, '20', NULL),
  ('r-legs', 5, 'Bulgarian Split Squat (Dumbbell)', 2, '6', 120),
  ('r-legs', 6, 'Sit Up (Weighted)', 3, '8', NULL)
) AS v LEFT JOIN exercise_templates t ON t.name = v.column3
WHERE NOT EXISTS (SELECT 1 FROM seeded WHERE k = 'v3');

INSERT OR IGNORE INTO seeded (k) VALUES ('v3');

-- Burned kcal entries (walks, cardio) and settings such as kcal burned per minute of lifting
CREATE TABLE IF NOT EXISTS burned (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  time TEXT NOT NULL,
  label TEXT NOT NULL,
  kcal INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);
INSERT OR IGNORE INTO settings (k, v) VALUES ('body_weight_kg', '80.7');
INSERT OR IGNORE INTO settings (k, v) VALUES ('include_resting', '1');
-- One-time: count resting energy by default (Apple Health, or an estimate on days without it)
UPDATE settings SET v = '1' WHERE k = 'include_resting' AND NOT EXISTS (SELECT 1 FROM seeded WHERE k = 'v6');
INSERT OR IGNORE INTO seeded (k) VALUES ('v6');

-- Apple Health, one row per Pacific day, pushed by Hark
CREATE TABLE IF NOT EXISTS health_days (
  day TEXT PRIMARY KEY,
  active_kcal INTEGER NOT NULL DEFAULT 0,
  resting_kcal INTEGER NOT NULL DEFAULT 0,
  steps INTEGER NOT NULL DEFAULT 0,
  workouts TEXT NOT NULL DEFAULT '[]',
  body_weight_kg REAL,
  updated_at TEXT NOT NULL
);

-- Health level per meal: healthy, okay, unhealthy or neutral; manual = set by a tap
CREATE TABLE IF NOT EXISTS meal_health (
  id TEXT PRIMARY KEY,
  level TEXT NOT NULL,
  manual INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO meal_health (id, level, manual)
SELECT * FROM (VALUES
  ('seed-m1', 'okay', 1), ('seed-m2', 'unhealthy', 1), ('seed-m3', 'okay', 1),
  ('seed-m4', 'okay', 1), ('seed-m5', 'healthy', 1), ('seed-m6', 'unhealthy', 1)
) WHERE NOT EXISTS (SELECT 1 FROM seeded WHERE k = 'v5');
INSERT OR IGNORE INTO seeded (k) VALUES ('v5');

-- Full Hevy history, imported once (Sep 15, 2025 to Dec 29, 2026), titles cleaned
CREATE TABLE IF NOT EXISTS hevy_import (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  time TEXT,
  title TEXT NOT NULL,
  duration_min INTEGER NOT NULL,
  volume_lb INTEGER NOT NULL
);

INSERT OR IGNORE INTO hevy_import (id, day, time, title, duration_min, volume_lb)
SELECT v.column1, v.column2, v.column3, t.column2, v.column5, v.column6 FROM (VALUES
('be101964-fd07-4ae9-a93c-ac9db6c2f2b6','2025-09-15','13:00',0,107,16613),('b511fa56-33bc-4edd-929e-c68ee8700505','2025-09-16','13:49',1,99,13650),('4c1bd499-3d4b-42d9-b2a7-fcf1d0ec9fb3','2025-09-17','16:48',2,78,18000),
('6a9109f0-6a93-44cd-bbd4-b5ae5474211e','2025-09-18','14:14',0,102,16344),('bcc327ca-68df-46b4-9887-7365c86b42f4','2025-09-22','12:07',0,92,16599),('994210b2-29b1-417f-96c7-479503309162','2025-09-23','12:19',1,89,15000),
('9ca2c6e3-492e-42fc-b108-965888ebd65f','2025-09-24','12:29',2,87,20182),('58ae5068-a493-4792-ab0a-fdc45119a42d','2025-09-25','10:35',0,90,15853),('94f08b6e-7fcb-42e7-a906-2ae6325a8bdf','2025-09-26','12:44',1,84,15900),
('16625adf-34cf-42f3-80f3-ddf73747f035','2025-09-29','11:38',0,98,18354),('88a48b7f-f65b-4f10-ab41-cc7d716c80de','2025-09-30','11:18',1,71,12350),('44f90798-c8be-425b-b5c2-a73dbbcbc767','2025-10-01','13:52',2,86,22072),
('0e61321a-f8a9-4965-af8c-50a60129bd47','2025-10-02','15:52',0,84,14394),('4a2f229e-18ff-4272-804e-c5d26071a700','2025-10-03','11:09',1,92,15906),('2c1a4a75-2508-442c-a768-efdafa4bb6b1','2025-10-06','12:23',0,94,14469),
('def567a6-fe1a-4303-9e72-185df73835c9','2025-10-07','11:57',1,74,16286),('a42d6091-2c88-4631-84e0-aac99a9a2f41','2025-10-08','13:38',2,88,22772),('f33f0bc1-2ff7-44eb-8685-eb19b6732a24','2025-10-09','11:13',0,100,19070),
('91b429c5-c598-409c-9f10-9379635dcb69','2025-10-13','10:57',0,107,18184),('dcc3ae34-ccfa-48df-890b-74fc43d34f60','2025-10-14','10:50',1,80,16286),('5c428354-f102-4a24-b400-c2d68dbf4002','2025-10-15','14:55',2,62,18322),
('f5976aa5-a1c5-40bd-b199-e0ebed0f0e5c','2025-10-16','14:21',0,93,18555),('628b92e1-f270-4385-8f5a-75eb9fe5dc48','2025-10-20','12:32',0,107,18746),('30d0a372-a59f-4384-8b74-644cc3e00f58','2025-10-21','15:52',1,73,16536),
('32a351d7-7bab-4788-84a1-f16f8af3f192','2025-10-22','15:23',2,91,17572),('f007ac31-7f44-4277-bdcf-bc6f1dc679a5','2025-10-23','11:43',0,99,17890),('05adf5e5-e101-462d-875a-c5d1e5336b4b','2025-10-27','11:33',0,103,18428),
('8982d25f-2683-4a31-80bf-d1daa1b9e15c','2025-10-29','15:20',2,110,24702),('a9b2cdc0-7688-4ec3-965b-0493e8e65451','2025-10-30','15:47',0,81,15462),('ba8bca7c-d456-4144-b400-3dce059a7d03','2025-10-31','13:48',1,75,11390),
('bf79efc4-24df-4565-b1bf-29582929a534','2025-11-03','13:49',0,99,17537),('04cb64c2-b29e-4968-922c-ba3fa63a8689','2025-11-04','15:04',1,85,16916),('de734002-5a0e-4fff-9732-c3759b2cee0c','2025-11-05','13:58',2,107,67446),
('fd62b870-06be-470f-9bdf-eb8258f70f8b','2025-11-06','15:54',0,99,18716),('bc384456-86f3-4b65-8d08-031b0dcf7726','2025-11-07','13:54',1,80,15346),('ac9233db-7344-4e4b-9549-b1496ca61c65','2025-11-10','15:33',0,108,19016),
('67f5b1d7-65c6-41c2-9b98-7b8b6376dc31','2025-11-12','14:27',2,102,31290),('cf89f795-b2e5-4b89-ac8e-976394cd01ea','2025-11-13','15:08',0,110,19356),('2480eab7-a5e4-4642-82c8-9074de9e10aa','2025-11-14','14:02',1,71,21436),
('4a530a7e-4a5d-4ffe-a86a-46c71c4a81d7','2025-11-17','12:36',0,92,17815),('84c67aec-ce3e-4502-8c9e-47d32664a306','2025-11-19','13:44',2,104,34390),('cd2cecdd-f42a-4b96-8e6a-900a245b8ea1','2025-11-20','11:37',0,91,18097),
('342f9d33-87c9-418e-a6ff-6a77ec40897c','2025-11-21','12:54',1,77,16016),('a68de163-0bff-40d6-b0d1-7662ba523c92','2025-11-24','12:26',0,113,19796),('a595707a-8173-4c07-8f86-abee364a1944','2025-11-25','15:17',1,78,12640),
('ed5fce47-7432-40c7-9101-ac8a34b8205c','2025-11-29','13:41',2,69,25360),('2467e3f9-7e2f-4ef2-b1e2-4bdf207e399d','2025-12-01','12:21',0,111,19916),('6f32684e-89ec-4c8f-b1a9-0d4e9c77d524','2025-12-02','15:40',1,74,12640),
('4c54c68a-6221-4a9c-8f8d-d44d2ea5e153','2025-12-03','12:34',2,97,36080),('e7fa0d8a-1cff-480f-98c6-4251c2f16a22','2025-12-04','11:55',0,86,17861),('5dafe0d8-9417-45ca-a63d-dec806923e36','2025-12-05','14:20',1,71,16136),
('874601d6-3986-42d7-acf1-4aa0db56a45d','2025-12-09','09:02',0,97,18620),('32c0f735-1a87-4bc2-8327-fbfac4784427','2025-12-10','14:28',1,68,17586),('f78fdd23-da62-4f3b-91c4-3d9ea66aa5b2','2025-12-11','15:37',2,94,32590),
('0049e5dd-16bf-4db5-a289-289d1537dfbb','2025-12-12','13:42',0,127,22636),('779731e9-5d7c-44c3-82f9-6bfe7fb671bc','2025-12-13','10:50',1,66,19482),('4dc773f2-7744-42c8-8e00-7630f82d0f49','2025-12-16','08:50',0,82,19400),
('b6a79885-523a-4336-afbc-f4143986b359','2025-12-17','12:43',3,77,17980),('6ed26c48-40dd-4c0f-8d9e-52c4387ca488','2025-12-18','10:13',2,83,19090),('d76872d3-5ed7-4676-a638-18f9a394ea94','2025-12-20','13:32',0,102,21186),
('bb2ab414-76ad-4b9a-9ed4-189c5c8a6a46','2025-12-22','10:54',0,113,26156),('af8b6b0c-6b5b-47eb-9d22-08fd5d88450c','2025-12-23','09:48',1,83,15976),('e01bbadd-a6d0-4daa-98ac-0653d4e29ff0','2025-12-29','10:29',0,86,18240),
('c33b0919-dc78-4e5e-a95a-35d00ffc53c5','2025-12-30','10:18',1,66,17276),('1bac07d8-9ae5-461c-9fe1-3cf7383b1579','2025-12-31','11:38',2,87,20120),('ee943495-73ac-4146-8745-ff51f124e961','2026-01-01','11:50',0,82,20276),
('05f28984-1ea4-41f1-927b-ae93b7b91f53','2026-01-02','11:31',1,78,16036),('d86df701-5f3a-4d06-84ee-5145893169a0','2026-01-03','11:37',2,80,18380),('22158be9-ed71-4c25-99d0-ddf7aea285f6','2026-01-05','16:48',0,88,18858),
('f1c80a1b-8910-49e4-91e0-0b7a37d5e0f6','2026-01-06','10:17',1,74,18746),('e9434f94-63ca-45c6-bbbc-eec9bf8fa1ba','2026-01-07','15:10',2,139,31182),('1bfcfeb9-ca0a-4a8d-9fe3-bb7b4a9a4537','2026-01-08','10:02',0,84,20182),
('65497889-e2aa-4407-b9eb-b7e176547dff','2026-01-09','12:52',1,75,19456),('d8cf71fa-ac11-4f58-9188-eb4a0b3e9f36','2026-01-13','10:04',0,115,22636),('26cf90c5-5d2d-4c22-93cf-7fc09905e750','2026-01-14','14:34',1,65,15256),
('bea1384e-69f0-4858-9b0c-6e9b2a04d95f','2026-01-16','12:55',2,84,36150),('3425715b-2b47-482e-82a1-57e7474f33a7','2026-01-19','09:50',0,128,20122),('f96037c6-357d-4d0a-bb25-5e3eedf8b390','2026-01-19','09:52',0,128,20432),
('b1c638b7-edde-480c-8297-624bc2b10e66','2026-01-20','10:08',1,70,19036),('d96f0126-34a6-4775-9c6a-ae57d244345a','2026-01-21','14:16',2,102,19735),('40666143-f197-40aa-88bd-0a53348bb0b0','2026-01-22','11:51',0,110,21116),
('4e7cd908-5917-41ce-b721-e959478416d5','2026-01-26','11:41',0,121,21777),('4f32e0d4-cb19-4a57-b2fb-55429c4fc878','2026-01-27','16:43',1,56,10690),('d095b9e5-5c30-4008-8f6d-9185d9792113','2026-01-29','16:01',0,108,22967),
('36e221dd-fcdc-4f69-9d91-f5920334c62d','2026-02-02','11:53',0,112,22427),('4d7aa981-3c14-4efa-b3df-ed4610fa6456','2026-02-03','10:30',1,78,19176),('bfe2f0a6-d013-409a-b1a7-9f657ffa58ac','2026-02-05','10:42',2,110,31637),
('b1c32a0b-6221-4cb3-94cb-7fbd5fa86465','2026-02-06','09:48',0,67,14705),('1fc6f34e-ac31-40ce-affe-3dbd73900715','2026-02-09','13:02',0,99,24397),('9d72fd12-1d18-470a-9ca1-f25bebe9a80a','2026-02-10','10:22',1,87,17184),
('941f2207-d903-41e0-9085-2974365d1053','2026-02-12','16:06',2,71,25342),('6816cae3-8300-497f-9c43-b6b9e18e4c2c','2026-02-13','12:14',0,105,23667),('84a9bf9c-9b33-4df7-b5f4-208b680fb858','2026-02-16','10:24',0,120,21517),
('403ddde6-a882-4879-839b-8390aff0ee9b','2026-02-17','10:37',1,74,13936),('6de27af5-9cb4-430f-9f86-182abbccf9f3','2026-02-18','12:25',2,81,25637),('6617a717-0b8a-4670-a287-095905b2df46','2026-02-20','11:40',0,88,16115),
('6b5e503f-25ad-42fe-8dc7-2c689601b0cb','2026-02-21','09:03',1,52,10980),('98aea520-eb88-4340-9c78-f93e731d0608','2026-02-23','13:42',0,139,20740),('8375d951-022d-4fe6-841a-b7f40c2e14ac','2026-02-24','15:54',1,77,15340),
('ab76ffbb-459c-4471-be7b-abf379666b69','2026-02-25','11:51',2,100,27262),('60090cbd-fa42-44f2-8180-764aaef95d10','2026-02-26','11:09',0,84,19805),('804b3ab6-f91c-4ed7-b33d-82d507bc5e90','2026-02-27','13:05',1,63,9760),
('f8cffcae-3825-4ab1-8a7f-3706859713d4','2026-03-02','12:12',0,100,12832),('363b6a29-ca74-4595-9ef9-4f79acf50c24','2026-03-03','10:34',1,91,18940),('4dba0afe-b059-4818-987d-7fc24640820d','2026-03-05','16:56',2,39,8050),
('ce8efb87-0242-461f-9fb0-7285927e974d','2026-03-06','12:02',0,120,12897),('81f8d5dd-58a0-404c-a9bd-550d29d7748a','2026-03-09','10:50',0,123,23517),('139a5d9a-187f-4ef2-a6af-0ff3c87305d0','2026-03-10','10:40',1,71,15820),
('866dd7a3-4adb-4215-8657-daea4afc18db','2026-03-11','16:19',2,69,17270),('19749bf6-f21f-44d4-8b57-279bdbe55fe8','2026-03-12','16:08',0,85,18520),('56694552-9f7a-4e26-8dac-b4116b4c7b7a','2026-03-13','13:15',1,52,10600),
('a2300010-1c7e-4be0-b70e-868f66e42e59','2026-03-14','09:27',2,96,25762),('de91f256-3224-4373-81b1-5944b0bd2ab7','2026-03-16','10:57',0,107,22072),('1e5088fd-8a3b-4d7d-86e8-7bac7bce9b7b','2026-03-17','10:54',1,92,19104),
('25282929-a1aa-4b33-ab32-c6e0ac98ca56','2026-03-18','13:08',2,98,29312),('bb32c7dd-ddf3-4db7-a052-84a67868e9de','2026-03-20','14:09',0,98,22652),('83044c31-f06f-4433-a2ed-992fdc63ca18','2026-03-21','10:07',1,59,15144),
('f54070eb-19be-4e86-83d1-f0008cc75c6b','2026-03-23','09:56',0,102,16890),('da5ad029-dfa7-4892-a95b-ceb618170fc1','2026-03-24','11:16',1,114,20156),('6f01ffa0-f7b9-4021-8861-237f592f86fc','2026-03-25','13:37',2,83,27512),
('a70c5b6a-269b-42b8-b5b7-1afe52ef3573','2026-03-30','09:32',0,145,22306),('70b529b7-4c07-445f-b15b-9097f2062303','2026-04-06','11:07',0,118,22212),('f008d040-6692-471a-8dbe-cfda27d3f7f6','2026-04-07','16:16',1,75,17092),
('7c588914-133d-4243-b96d-d5e658c6e4da','2026-04-08','15:45',2,113,29912),('2bfaf29f-1279-418e-8609-cad04b6c7c61','2026-04-09','11:29',0,90,16278),('9a3b0db2-b507-4c01-9d80-0807693878d5','2026-04-10','12:50',1,93,12054),
('9f4105f2-adce-4c81-add6-a9e77da419ab','2026-04-13','11:24',0,85,14124),('6adf04c7-705c-4ee4-be6c-83e22fbb41f4','2026-04-14','10:25',1,72,15778),('49f47c20-eab9-4265-baa7-502780354b01','2026-04-16','14:28',0,110,19700),
('1c5b1208-bbc1-44ad-9109-359a7ad302cf','2026-04-20','15:42',0,82,13522),('40846b98-1d02-4dbb-aac5-66286b92ca24','2026-04-21','11:53',1,67,18639),('c518b210-60ca-41c1-9454-83869ac62cf4','2026-04-22','13:01',2,75,22442),
('97db81fb-6571-430e-a101-37dc43aec948','2026-04-24','13:30',0,139,19460),('f177728e-44d4-4fae-b2f5-62eba198ff3e','2026-04-27','14:08',0,99,16138),('19c476a8-b56e-4d8e-a4f8-785ba5e5e3a4','2026-04-28','11:02',1,58,15154),
('ce11d73d-de92-46d7-b1f6-7215aed7e188','2026-04-29','16:46',2,38,27070),('96f48760-fd46-4c02-a4d7-edc13b3cb60a','2026-04-30','10:44',0,83,16226),('c350666e-fb59-46db-bd45-ac1a813b43d6','2026-05-01','13:25',1,73,20491),
('0738ad95-2d34-48a6-b994-d9a1d1ebe08a','2026-05-04','11:41',0,113,16214),('86f38c45-b0c0-4f20-8808-a87c9b12bfb8','2026-05-05','16:27',3,46,9600),('0e9c29f2-5b39-4b30-bab4-a0204904b856','2026-05-06','16:17',2,73,29997),
('5815598e-9f9e-403f-bce8-9d482b8a2cf1','2026-05-08','14:17',3,154,28190),('99570b96-0608-461c-a8d7-4b67bdf58e1d','2026-05-09','09:03',2,42,28540),('9ef03235-5d23-411a-ac10-92d9230ed3fe','2026-05-11','16:01',3,90,12034),
('329b2338-f8b7-4f2c-956d-167fe2467386','2026-05-12','14:52',4,92,15675),('cdc53348-9d01-47ec-b60d-d9b638fecc3c','2026-05-13','14:54',2,81,46127),('58e60e0a-1415-485d-acd6-df1c78c92922','2026-05-15','13:36',3,204,34165),
('64532a90-a593-4cbf-bf9f-31faee1a19c0','2026-05-16','09:46',2,70,46875),('8beb89cf-3ab3-4e9f-ae19-9c2c8c0ac9f9','2026-05-18','16:03',5,118,13008),('4343c5be-9144-49e5-aad1-12654ecbf483','2026-05-19','16:00',6,55,8490),
('35d4ab09-ff2e-483c-9427-acc5c2b7a4f4','2026-05-20','16:20',2,85,29385),('879909f1-7d4b-42f6-b808-8a7cd1cb49f7','2026-05-22','13:20',3,146,19860),('02c7d9d1-7a92-49f0-9a4f-687040ed46a2','2026-05-26','08:59',7,85,19175),
('1e6e4e00-0f55-40a5-a9a2-549751710f8f','2026-05-27','16:06',2,105,30855),('5a20d6e8-cb37-4b78-9781-7f0813882ee7','2026-05-29','13:40',3,122,24460),('f3a63d80-4862-48a9-90d0-22d56598a661','2026-05-30','13:09',2,58,43790),
('8c25d299-228c-47a9-bde4-fd5c9195e350','2026-06-01','15:05',3,131,13160),('5f15d219-4551-458a-b306-fe79df38060b','2026-06-02','18:48',8,112,25262),('606cc947-374e-426c-b2b4-5f934883a9b0','2026-06-03','17:01',2,55,34115),
('97155f49-6f80-4ec7-b090-b9eae3bfd91b','2026-06-04','14:37',0,152,29455),('8cb583d8-b566-4ff4-ad92-7076687a1b56','2026-06-07','11:10',2,54,42310),('d87a984c-8133-475f-9596-bff408c42e5c','2026-06-08','15:50',3,131,15526),
('c27a4e6c-c864-4bc1-9e5f-80f375dc0383','2026-06-09','15:01',3,120,23660),('ef88e4f5-43d6-4afc-8339-b3da8ed9982a','2026-06-10','16:23',2,65,41470),('8456d7a2-ee13-4974-b5ec-4a062b6b63e5','2026-06-12','12:59',9,205,30242),
('8d94686d-f647-4acf-a969-2921d2578d19','2026-06-15','13:00',10,74,11857),('3da1733a-8331-42dd-ae9f-d5a42a02b5b2','2026-06-16','12:50',3,116,23390),('f22a4cc4-58b7-41c7-9431-9c68c4c7892d','2026-06-19','12:36',11,173,29350),
('7703f7dc-c309-43ff-9d04-ce32cd6c2b57','2026-06-22','08:37',12,82,12675),('57e2a55b-ea47-487a-8f48-a637e1e080af','2026-06-23','13:28',13,97,23250),('329603c4-6a96-44bc-8c3e-5ad44053e1d1','2026-06-24','15:53',2,77,31600),
('1b6b7422-e349-4fae-b8bb-5eda4b7de3f4','2026-06-26','11:44',3,219,34265),('038d17f9-03b1-49f9-9b9c-ae3b9ba2f1dd','2026-06-29','16:38',3,101,15539),('3de9c74f-974d-4611-be81-452f9967a3bf','2026-06-30','13:13',3,107,23055),
('5d3bad1a-7e20-4d2c-bd2a-632f357ae437','2026-07-01','14:48',2,137,38930),('fef7ba71-6f9d-49f0-8702-2e85252c8568','2026-07-02','13:57',14,127,19303),('e3787071-1102-4073-bc67-2c4192ce3408','2026-07-03','12:07',15,80,19040),
('ee3eab61-6922-4e8b-bd4f-0d3b9f88e1e6','2026-07-06','14:33',14,109,14955),('49d9cfb0-8341-4730-855d-b0d8f02b6999','2026-07-07','14:02',15,108,22780),('f0512a0a-fd6a-42c3-8fb2-b4e9e76e5c1d','2026-07-08','15:13',2,125,45225),
('749f1797-3e8e-4359-bebf-b37cc0aef378','2026-07-10','12:15',16,186,35665),('2ce377c8-4b28-48d2-8c99-2e97df7602b2','2026-07-13','14:31',14,101,15263),('49750783-1c59-4a10-9847-6165c7a9e69f','2026-07-14','13:43',15,92,18290),
('8b35607f-2313-4834-9419-b2490d48ee34','2026-07-15','15:33',2,72,44160),('63db52c5-8546-4310-a594-7665770cfae6','2026-07-16','13:52',14,100,15180),('4f332ef9-0f69-4364-9602-76c89f963453','2026-07-17','11:54',15,107,22955),
('04931548-8281-449a-9282-fcc4f9d8df7c','2026-07-20','13:55',14,132,16770),('5710826e-45ef-45e7-8cdb-b757a5b5f28d','2026-07-21','14:23',15,97,19295),('03870f0e-9127-4891-84ef-202820efa324','2026-07-22','14:08',2,60,17750),
('62748aa5-65a2-480c-9d97-acbae6b1c776','2026-07-24','12:58',15,104,21795),('ef0a5975-c16b-4502-a9b9-bcba7982d027','2026-07-26','14:26',3,71,39380),('d489741e-aef5-460f-878c-45574d039d23','2026-07-28','11:46',15,76,20520),
('ff9e3bbd-40a5-41a6-b073-1a0d5aeaaa83','2026-07-29','16:06',14,89,14270),('7d219301-9261-49df-a438-86e4da5f47c5','2026-07-30','14:20',2,88,49730),('d656cde4-1a25-424e-903a-e92f2c16abd9','2026-07-31','14:03',14,95,13865),
('e205b4d2-20a8-4595-98ea-96cdcc203c72','2026-08-01','17:18',17,42,13480),('ed2232ae-9bb7-496e-9c27-3b59c2d338cf','2026-08-03','14:19',14,110,16565),('7d7d6102-fb3b-462a-821c-0fe6dfed53b7','2026-08-04','13:24',15,103,24690),
('96265191-daa9-43e0-b1d2-bb72f062fd3b','2026-08-05','15:29',2,99,47470),('7f06024f-ac73-43bf-b16d-75e953676457','2026-08-06','15:03',14,80,14825),('c1554778-b883-4e93-b1f6-329811049978','2026-08-07','13:35',15,86,21080),
('0bc5dfcd-8ddc-4926-8835-cbd4989c7bc8','2026-08-11','13:45',15,150,24730),('16bcd0e1-99be-4b00-b28a-0c68cfa827c1','2026-08-12','14:16',14,91,14620),('b152b5fb-fd39-4019-b9d5-3a4c0e95cc5f','2026-08-13','13:15',3,77,17485),
('8abe8297-1934-4e7c-b337-0cb61bd14ba1','2026-08-14','13:08',2,74,38430),('5122841b-b73f-41b8-93ab-19fd3728c64e','2026-08-17','13:36',14,136,16780),('d59e8368-b56e-4fc8-87e3-0ae33629732e','2026-08-18','13:14',15,134,26325),
('952ae633-cc34-49e7-ac2d-6563118bc90e','2026-08-19','16:15',2,72,47330),('75d85091-8aee-433a-9258-f3d17ec5c021','2026-08-20','13:11',14,110,16750),('b297f38b-d983-49ce-9378-575f95fde367','2026-08-21','14:23',15,123,27360),
('f9ff50fc-358c-42f0-b097-2a37f411403f','2026-08-24','13:30',14,93,16925),('b401086b-bfbb-40e0-9a5c-cb414f9fc859','2026-08-25','08:14',15,83,20440),('558fe371-301c-4d63-b4c9-8ec9a79e2d96','2026-08-28','12:06',15,123,24370),
('bc58879e-f60f-4993-a48d-51ab7d2b5653','2026-08-29','11:31',14,102,15805),('f9f8f7d8-4e63-463c-8442-2b22ae014a16','2026-08-30','10:16',15,90,25475),('b1670306-39c6-481f-aeb8-8f26f808ae03','2026-08-31','13:02',14,131,15935),
('0fbe5a67-4b64-4f4a-8b3f-fe9c26d6ce67','2026-09-02','16:54',15,85,23130),('dd341222-a6c6-4b57-b00d-aa8797c41426','2026-09-03','14:22',14,90,17490),('27be9585-9769-441f-a914-006bc0f078b4','2026-09-04','12:16',2,81,53738),
('adbef910-5f6a-49ce-9c52-787970e4312f','2026-09-07','12:54',14,100,17500),('c6f9e9d3-5c0c-4f39-8878-de0da12935a3','2026-09-08','13:31',15,123,28930),('5a88cf98-d4c3-449c-b76f-0969ac75b298','2026-09-09','14:51',2,89,35090),
('ab116b09-4cb7-4263-ba4f-f0a7bf5af180','2026-09-10','13:55',14,120,18425),('db980aea-d6f1-4995-bd06-54fe256bb961','2026-09-11','12:49',15,129,28050),('a5ce9597-2028-4d6c-8769-1ddc73c999b7','2026-09-15','12:43',14,81,18765),
('1a1b5f82-cade-449f-ab8c-276071bb154a','2026-09-16','16:09',15,80,25990),('ff638135-ffe6-4d78-be31-f92cf39ccdb4','2026-09-23','15:02',14,89,18272),('3c3e8264-a2af-4732-8f6e-12a5f45ef3e0','2026-09-24','13:47',15,128,28990),
('785720fa-3f0e-4053-ab2f-e8cee22e3a90','2026-09-25','17:00',3,90,17360),('69abc589-10e6-4581-a40e-b1ced2125ed8','2026-09-28','12:57',14,91,17352),('30e06a93-5792-448a-847b-1d13b2bd210c','2026-09-29','12:42',15,109,23360),
('71312743-9b28-4d07-bfcd-48d4cec3234a','2026-09-30','14:51',15,103,14422),('852f8030-2a5f-4587-b200-f9c8209520f4','2026-10-02','09:58',14,94,18645),('9eaaae87-0949-47fa-84c9-2c8e0f90a916','2026-10-05','13:49',14,80,17275),
('81e45cfd-64cb-4519-abcc-5c82d7d15af6','2026-10-06','16:15',15,96,20160),('23daf198-f33f-47ca-950f-59a2968e3572','2026-10-07','16:13',2,81,52410),('881f1140-22c6-4bdd-bd10-aa4ad0688aa8','2026-10-08','10:43',14,75,14935),
('4922c376-ca6b-469a-8c16-ba98b587a5ea','2026-10-09','15:09',15,106,16860),('64519114-1de0-4ebc-958f-4bd0da4cc58b','2026-10-12','16:16',14,81,13630),('9824da37-338c-454b-9f69-34082e08b013','2026-10-13','10:04',15,96,18500),
('fe77dd9a-125d-4139-86e1-66089d5ead48','2026-10-14','16:35',2,65,45500),('e87309b6-0743-4252-892a-c6b019785b18','2026-10-15','10:48',18,119,24950),('7b758da3-f8be-45b9-b5ed-cb5a575aeb18','2026-10-16','14:19',19,86,13418),
('ae4ebc21-c841-4761-909e-92e22709efd0','2026-10-19','16:06',14,90,14730),('9ab92694-14a5-4359-959f-e7dc8b77f3eb','2026-10-20','11:52',15,142,23392),('2610f9fc-1516-4416-96ef-4752fa686365','2026-10-21','15:57',2,89,39030),
('c17b77df-dd80-458c-959a-994ed39daa7a','2026-10-22','15:42',20,97,21392),('fc1e0ee5-5af8-4723-b9a9-35ca5a0d922b','2026-10-23','13:04',14,98,15420),('05f2d119-abbb-4b57-8eed-fc28dc9247ac','2026-10-26','14:35',14,102,15900),
('7b80b8ae-b739-454b-836b-361c0ee4fec4','2026-10-27','13:51',15,95,22228),('bd695014-7552-4494-805a-d72c240a0a13','2026-10-28','16:03',2,89,40510),('cbc6a833-de32-49e9-a3d8-849c773533ba','2026-10-29','15:07',15,137,15668),
('96447576-d923-4ca6-b316-63b0b46509a7','2026-10-30','13:26',14,80,11605),('ea9de5c5-67e6-44ec-b09d-ba5a390301b3','2026-11-02','14:49',2,100,51990),('e48920b2-f549-4c59-b827-f68b02d20832','2026-11-03','14:46',14,88,14145),
('e2b77ac2-6c5e-440d-976b-97a8186298f7','2026-11-04','14:55',15,145,21892),('41b4d6e6-6bcb-442f-b6b7-f984dfa60ae7','2026-11-05','15:47',2,102,41670),('5b00c94d-d381-4908-ba6d-738cb114117b','2026-11-06','13:52',14,106,16845),
('bb1ffa59-7e31-45c1-9576-ac1c44f7a4a4','2026-11-09','13:30',14,113,15390),('aa877786-de8b-4e1d-910d-fa0a053ed3c3','2026-11-10','12:46',15,74,16880),('9b289cd3-6944-4e68-8b23-af6b7ba1d279','2026-11-11','16:37',2,46,42400),
('26f30023-8201-4862-b729-513623aa1c65','2026-11-12','16:46',14,81,12530),('beec2383-00a5-4fe0-b2f6-bfe701da0cdf','2026-11-13','18:35',8,40,9500),('b0490ee6-540e-4051-afb3-54f8c554c074','2026-11-16','15:03',14,109,15455),
('c4fa4e59-2b18-45d7-a41c-4f95367523fa','2026-11-17','13:10',21,108,19249),('d01f378c-f6b9-4148-920a-b1ee0cd1adcc','2026-11-18','16:22',2,99,39570),('b874bc1b-f0d7-415c-9788-194d4ab3bccb','2026-11-19','14:30',14,143,15820),
('8783af3c-1985-4d02-8a30-a1ff057a1d02','2026-11-21','15:30',15,95,24738),('995dbb80-0377-43ef-9808-29866137202b','2026-11-23','15:55',14,109,15830),('dea3ea36-b7ba-41f5-923a-c6852207ecad','2026-11-24','16:49',22,92,19401),
('4cbc7d8a-1dc7-479d-866b-d9e9caae8f7e','2026-11-25','14:23',2,95,39300),('5fdb46a5-8253-412d-b054-cb1922f8af05','2026-11-28','09:47',14,109,16595),('71aaeaf4-4080-42fa-86e0-16748d03e774','2026-11-30','14:39',2,66,23712),
('0dc43ce0-9d41-4508-b991-873f9fdd31d5','2026-12-01','15:00',14,90,12310),('342b2765-986a-40fb-ae63-93944b65d24e','2026-12-02','13:58',15,128,21224),('832d6ff2-3a5a-4da8-ae56-6056e951846f','2026-12-03','15:59',2,75,18790),
('0f2c97f9-0de1-4ccd-9f99-fc733bf9507a','2026-12-04','18:51',14,67,13560),('0f3f952f-d8d7-4137-b1b5-88db23fff75d','2026-12-07','13:37',14,120,20785),('d1483de5-34e9-4f3a-b9f4-060a218955dd','2026-12-08','12:31',15,126,25148),
('1410bb37-3f01-4c26-8a8d-926f12555912','2026-12-10','14:12',14,99,17350),('991bbdf1-52e3-4b4d-9c4b-c9cfc189d473','2026-12-11','14:00',15,118,23961),('4b01718a-f7fb-4337-982b-bfd9e6e12d2c','2026-12-14','15:52',2,73,42610),
('acf4fa12-d748-406d-b8b1-cb532bfb816e','2026-12-15','14:01',14,131,23005),('783e0b47-29d3-4239-8ef2-718f9fc061cd','2026-12-16','17:37',15,108,23310),('1450cde2-1a85-457c-bcb2-00dd9ad692b8','2026-12-18','13:26',2,81,46540),
('aad6eef2-cd04-49ee-a58f-2955f3b3f342','2026-12-19','09:33',14,119,18515),('cf3730e7-dfcf-47f5-9646-d852f65dbdae','2026-12-21','13:00',14,107,19310),('12bab272-327d-438f-aef3-260d893dcae7','2026-12-22','11:52',15,74,18536),
('0faa393c-af6b-4675-8e65-8db599434d2a','2026-12-23','16:05',2,74,42610),('9a1b1326-37ee-49cb-99ac-f10ef2266b49','2026-12-28','12:23',2,71,34600),('46924104-6cf1-451f-91a1-238de071e1a4','2026-12-29','14:39',14,111,19970)
) AS v JOIN (VALUES
  (0, 'Arms n chest'), (1, 'Shoulder and Back'), (2, 'Legs'), (3, 'Afternoon workout'), (4, 'Shoulder, back n arms'), (5, 'Tricep, forearm, chest'), (6, 'Short workout'), (7, 'Morning workout'), (8, 'Evening workout'), (9, 'Biggie workout'), (10, 'Chest n tri'), (11, 'Upper body'), (12, 'Chest. n Tris'), (13, 'Back, biceps, shoulders'), (14, 'Chest n. Triceps'), (15, 'Back, Shoulder n Biceps'), (16, 'Upper'), (17, 'Calm short workout'), (18, 'Back, biceps, shoulders (heavy)'), (19, 'Chest n tris (Brian v)'), (20, 'Back, Shoulder n Biceps (pre game workout)'), (21, 'Calm Pull day'), (22, 'Pull dayyy')
) AS t ON t.column1 = v.column4
WHERE NOT EXISTS (SELECT 1 FROM seeded WHERE k = 'v4');

-- Into the workout log, keeping a Hevy link from the earlier seed on the same day
INSERT OR IGNORE INTO workouts (id, day, title, duration_min, volume_lb, url)
SELECT h.id, h.day, h.title, h.duration_min, h.volume_lb,
  (SELECT o.url FROM workouts o WHERE o.day = h.day AND o.url IS NOT NULL AND o.id NOT IN (SELECT id FROM hevy_import) LIMIT 1)
FROM hevy_import h
WHERE NOT EXISTS (SELECT 1 FROM seeded WHERE k = 'v4');

-- The earlier, partial Hevy seed is replaced by the full import
DELETE FROM workouts
WHERE id NOT IN (SELECT id FROM hevy_import)
  AND id NOT IN (SELECT id FROM workout_detail)
  AND day IN (SELECT day FROM hevy_import)
  AND NOT EXISTS (SELECT 1 FROM seeded WHERE k = 'v4');

INSERT OR IGNORE INTO seeded (k) VALUES ('v4');
