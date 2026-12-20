-- YAMS database schema

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS sectors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_no VARCHAR(20) NOT NULL UNIQUE,          -- the Bilkent student id
  name VARCHAR(100) NOT NULL,
  surname VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  department_id INT NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  cgpa DECIMAL(3,2) NULL,
  interview_language VARCHAR(30) NULL,
  phone VARCHAR(30) NULL,
  cv_filename VARCHAR(255) NULL,                     -- stored file name inside uploads/cvs
  cv_uploaded_at DATETIME NULL,
  evaluation_score INT NULL,                         -- 0-100, given by the administrator
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- Up to five preferred sectors per student
CREATE TABLE IF NOT EXISTS student_sectors (
  student_id INT NOT NULL,
  sector_id INT NOT NULL,
  PRIMARY KEY (student_id, sector_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (sector_id) REFERENCES sectors(id)
);

-- A company and its (single) representative account
CREATE TABLE IF NOT EXISTS companies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_name VARCHAR(150) NOT NULL UNIQUE,
  rep_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  website VARCHAR(255) NULL,
  address VARCHAR(255) NULL,
  phone VARCHAR(30) NULL,
  interview_language VARCHAR(30) NULL,
  description TEXT NULL,
  quota INT NOT NULL DEFAULT 0,
  min_cgpa DECIMAL(3,2) NULL,                        -- optional
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS company_departments (
  company_id INT NOT NULL,
  department_id INT NOT NULL,
  PRIMARY KEY (company_id, department_id),
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE IF NOT EXISTS company_sectors (
  company_id INT NOT NULL,
  sector_id INT NOT NULL,
  PRIMARY KEY (company_id, sector_id),
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (sector_id) REFERENCES sectors(id)
);

-- Suggested / final matches. Whether they are final is stored in settings (matching_finalized).
CREATE TABLE IF NOT EXISTS matches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  company_id INT NOT NULL,
  is_manual TINYINT(1) NOT NULL DEFAULT 0,           -- 1 if the admin added it by hand
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (student_id, company_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- Simple key/value settings: application_deadline, matching_finalized
CREATE TABLE IF NOT EXISTS settings (
  name VARCHAR(50) PRIMARY KEY,
  value VARCHAR(255) NULL
);

INSERT IGNORE INTO settings (name, value) VALUES ('application_deadline', NULL), ('matching_finalized', '0');
