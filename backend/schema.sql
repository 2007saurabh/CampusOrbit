CREATE DATABASE IF NOT EXISTS campusorbit
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campusorbit;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'organizer') NOT NULL DEFAULT 'student',
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
);

CREATE TABLE IF NOT EXISTS events (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(180) NOT NULL,
  organizer VARCHAR(120) NOT NULL,
  category VARCHAR(80) NOT NULL,
  mode ENUM('Offline', 'Online') NOT NULL,
  price DECIMAL(10, 2) UNSIGNED NOT NULL DEFAULT 0.00,
  event_date DATETIME NOT NULL,
  venue VARCHAR(180) NOT NULL,
  poster_url MEDIUMTEXT NOT NULL,
  PRIMARY KEY (id),
  KEY idx_events_category (category),
  KEY idx_events_event_date (event_date)
);

CREATE TABLE IF NOT EXISTS registrations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  event_id INT UNSIGNED NOT NULL,
  registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_registrations_user_event (user_id, event_id),
  CONSTRAINT fk_registrations_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_registrations_event
    FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE
);

INSERT INTO events
  (title, organizer, category, mode, price, event_date, venue, poster_url)
SELECT 'Hack The Future 2027', 'Coding Club', 'Tech & Coding', 'Offline', 0.00,
       '2027-03-15 10:00:00', 'Main Auditorium',
       'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?q=80&w=600&auto=format&fit=crop'
WHERE NOT EXISTS (
  SELECT 1 FROM events
  WHERE title = 'Hack The Future 2027' AND event_date = '2027-03-15 10:00:00'
);

INSERT INTO events
  (title, organizer, category, mode, price, event_date, venue, poster_url)
SELECT 'Amplify Music Fest', 'Cultural Committee', 'Cultural & Arts', 'Offline', 499.00,
       '2027-03-20 18:00:00', 'Open Ground',
       'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=600&auto=format&fit=crop'
WHERE NOT EXISTS (
  SELECT 1 FROM events
  WHERE title = 'Amplify Music Fest' AND event_date = '2027-03-20 18:00:00'
);

INSERT INTO events
  (title, organizer, category, mode, price, event_date, venue, poster_url)
SELECT 'AI & Machine Learning Bootcamp', 'Tech Society', 'Science & Robotics', 'Online', 0.00,
       '2027-03-25 09:00:00', 'Google Meet',
       'https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=600&auto=format&fit=crop'
WHERE NOT EXISTS (
  SELECT 1 FROM events
  WHERE title = 'AI & Machine Learning Bootcamp' AND event_date = '2027-03-25 09:00:00'
);
