CREATE TABLE workshops (
    id SERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL,
    title VARCHAR(100) NOT NULL,
    hours INTEGER NOT NULL
        CHECK (hours BETWEEN 1 AND 8)
);

INSERT INTO workshops (code, title, hours)
VALUES
    ('WS001', 'Web Development', 3),
    ('WS002', 'Database Design', 5),
    ('WS003', 'Software Testing', 2),
    ('WS004', 'Cyber Security', 8);