CREATE TABLE courses (
    id SERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    credits INTEGER NOT NULL
        CHECK (credits BETWEEN 1 AND 6)
);

INSERT INTO courses (code, name, credits)
VALUES
    ('CSS233', 'Web Programming I', 3),
    ('CSS221', 'Database Systems', 3),
    ('CSS222', 'Operating Systems', 3);