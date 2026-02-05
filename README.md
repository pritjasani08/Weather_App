# Weather Application

A complete weather application with React frontend and Node.js backend.

## Prerequisites

- Node.js (v14 or higher)
- MySQL
- OpenWeatherMap API Key

## Installation

### 1. Install Dependencies

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

### 2. Setup Database

Run the SQL script in MySQL:
```bash
mysql -u root -p < database/schema.sql
```

Or open `database/schema.sql` in MySQL Workbench and execute it.

### 3. Configure API Key

Create `.env` file in `backend` folder:

```env
PORT=5000
WEATHER_API_KEY=your_api_key_here
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=weather_app
```

**How to get API key:**
1. Visit https://openweathermap.org/api
2. Sign up for free account
3. Go to https://home.openweathermap.org/api_keys
4. Copy your API key
5. Paste it in `.env` file (replace `your_api_key_here`)

## Running the Application

### Start Backend (Terminal 1)
```bash
cd backend
npm start
```

Backend runs on http://localhost:5000

### Start Frontend (Terminal 2)
```bash
cd frontend
npm start
```

Frontend opens automatically at http://localhost:3000

## Usage

1. Enter city name in the search box
2. Click "Search" button
3. View weather information

## Project Structure

```
weather_app/
├── backend/
│   ├── server.js
│   ├── database.js
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── App.js
│   │   ├── App.css
│   │   ├── index.js
│   │   └── index.css
│   └── package.json
└── database/
    └── schema.sql
```
