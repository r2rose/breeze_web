-- create database
DROP DATABASE IF EXISTS art_platform;
CREATE DATABASE art_platform;
USE art_platform;

-- users table
CREATE TABLE users(
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    username varchar(50) NOT NULL UNIQUE,
    hashed_password varchar(255) NOT NULL,
    salt VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- scrapbooks table; users can create scrapbooks
CREATE TABLE scrapbooks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(100) NOT NULL,
    description TEXT NULL,
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE /* removes scrapbooks when a user is removed from the db */
);

-- pages table; users can create scrapbook pages; scrapbooks contain pages
CREATE TABLE pages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    scrapbook_id INT NULL,
    title VARCHAR(100) NOT NULL,
    page_type ENUM('profile', 'scrapbook_page', 'standalone') DEFAULT 'scrapbook_page',
    page_order INT DEFAULT 0, /* keep track of page's order inside a scrapbook */
    is_blendable BOOLEAN DEFAULT TRUE,
    source_page_id INT NULL,
    is_public BOOLEAN DEFAULT TRUE,
    page_config JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE, /* removes pages when its user is removed from the db */
    FOREIGN KEY (scrapbook_id) REFERENCES scrapbooks(id) ON DELETE CASCADE, /* removes child pages when its parent scrapbook is deleted */
    FOREIGN KEY (source_page_id) REFERENCES pages(id) ON DELETE SET NULL /* if the source page is deleted, set the source page id to null in the db */
);

-- components table; pages can hold custom components
CREATE TABLE components (
    id INT AUTO_INCREMENT PRIMARY KEY,
    page_id INT NOT NULL,
    component_type VARCHAR(50) NOT NULL,
    position_x INT DEFAULT 0, /* component's x position on its parent page */
    position_y INT DEFAULT 0, /* component's y position on its parent page */
    width INT DEFAULT 200, /* component's custom width (for scaling) */
    height INT DEFAULT 200, /* component's custom height (for scaling) */
    z_index INT DEFAULT 0, /* stacking/layer order on its parent page */
    content_data JSON,
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE /* when a component's parent page is deleted, delete the child components too */
);

-- follows table; users can follow each other
CREATE TABLE follows(
    follower_id INT NOT NULL,
    following_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (follower_id, following_id),
    FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE, /* when a user is removed from the db, remove all their follows */
    FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE /* when a user is removed from the db, remove their follows */
);

-- comments table; users can comment on pages
CREATE TABLE comments(
    id INT AUTO_INCREMENT PRIMARY KEY,
    page_id INT NOT NULL,
    user_id INT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE, /* when a page is deleted, delete all its comments */
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE /* when a user is removed from the db, remove all their comments */
);

-- likes table; users can like pages
CREATE TABLE likes (
    user_id INT NOT NULL,
    page_id INT NOT NULL,
    PRIMARY KEY (user_id, page_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE, /* when a user is removed from the db, remove all their given likes */
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE /* when a page is deleted, delete all its likes */
);