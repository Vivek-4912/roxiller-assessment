-- Table 1: Users (stores all 3 role types in one table)
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  address VARCHAR(400),
  role VARCHAR(20) CHECK (role IN ('admin', 'user', 'store_owner')) DEFAULT 'user',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Table 2: Stores
CREATE TABLE stores (
  id SERIAL PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  address VARCHAR(400),
  owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Table 3: Ratings
CREATE TABLE ratings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, store_id)
);

INSERT INTO users (name, email, password, address, role)
VALUES (
  'System Administrator One',
  'admin@roxiller.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/ig',
  'Roxiller Headquarters Pune Maharashtra India',
  'admin'
);

select * from users;

UPDATE users 
SET name = 'System Administrator' 
WHERE email = 'admin@roxiller.com';

UPDATE users 
SET email = 'admin@gmail.com' 
WHERE email = 'admin@roxiller.com';

select * from users;

UPDATE users 
SET name = 'Vivek Pawar(User)' 
WHERE email = 'vivek.test@gmail.com';

UPDATE users 
SET name = 'Abhishek Pawar(User)' 
WHERE email = 'abhi123@gmail.com';

UPDATE users 
SET name = 'System Administrator(Admin)' 
WHERE email = 'admin@gmail.com';

UPDATE users 
SET address = 'Mumbai, Maharashtra,India' 
WHERE email = 'admin@gmail.com';
