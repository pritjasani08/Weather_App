const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'weather_app',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Database connected successfully');
    connection.release();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
}

async function saveSearchHistory(city, country) {
  try {
    const [result] = await pool.execute(
      'INSERT INTO search_history (city_name, country_code) VALUES (?, ?)',
      [city, country || null]
    );
    return result.insertId;
  } catch (error) {
    console.error('Error saving search history:', error.message);
    return null;
  }
}

async function getSearchHistory(limit = 10) {
  try {
    const [rows] = await pool.execute(
      'SELECT city_name, country_code, searched_at FROM search_history ORDER BY searched_at DESC LIMIT ?',
      [limit]
    );
    return rows;
  } catch (error) {
    console.error('Error fetching search history:', error.message);
    return [];
  }
}

async function getCachedWeather(city) {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM weather_cache WHERE city_name = ? AND expires_at > NOW()',
      [city]
    );
    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    console.error('Error fetching cached weather:', error.message);
    return null;
  }
}

async function saveWeatherCache(weatherData) {
  try {
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    
    await pool.execute(
      `INSERT INTO weather_cache (
        city_name, country_code, temperature, feels_like, humidity, wind_speed,
        pressure, visibility, weather_description, weather_main, weather_icon,
        sunrise, sunset, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        temperature = VALUES(temperature),
        feels_like = VALUES(feels_like),
        humidity = VALUES(humidity),
        wind_speed = VALUES(wind_speed),
        pressure = VALUES(pressure),
        visibility = VALUES(visibility),
        weather_description = VALUES(weather_description),
        weather_main = VALUES(weather_main),
        weather_icon = VALUES(weather_icon),
        sunrise = VALUES(sunrise),
        sunset = VALUES(sunset),
        cached_at = CURRENT_TIMESTAMP,
        expires_at = VALUES(expires_at)`,
      [
        weatherData.city,
        weatherData.country,
        weatherData.temperature,
        weatherData.feelsLike,
        weatherData.humidity,
        weatherData.windSpeed,
        weatherData.pressure,
        weatherData.visibility,
        weatherData.weatherDescription,
        weatherData.weatherMain,
        weatherData.weatherIcon,
        weatherData.sunrise,
        weatherData.sunset,
        expiresAt
      ]
    );
    return true;
  } catch (error) {
    console.error('Error saving weather cache:', error.message);
    return false;
  }
}

async function addFavoriteCity(city, country) {
  try {
    const [result] = await pool.execute(
      'INSERT INTO favorite_cities (city_name, country_code) VALUES (?, ?)',
      [city, country || null]
    );
    return result.insertId;
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return null;
    }
    console.error('Error adding favorite city:', error.message);
    return null;
  }
}

async function getFavoriteCities() {
  try {
    const [rows] = await pool.execute(
      'SELECT city_name, country_code, added_at FROM favorite_cities ORDER BY added_at DESC'
    );
    return rows;
  } catch (error) {
    console.error('Error fetching favorite cities:', error.message);
    return [];
  }
}

async function removeFavoriteCity(city, country) {
  try {
    const [result] = await pool.execute(
      'DELETE FROM favorite_cities WHERE city_name = ? AND (country_code = ? OR country_code IS NULL)',
      [city, country || null]
    );
    return result.affectedRows > 0;
  } catch (error) {
    console.error('Error removing favorite city:', error.message);
    return false;
  }
}

async function cleanExpiredCache() {
  try {
    const [result] = await pool.execute(
      'DELETE FROM weather_cache WHERE expires_at < NOW()'
    );
    return result.affectedRows;
  } catch (error) {
    console.error('Error cleaning expired cache:', error.message);
    return 0;
  }
}

module.exports = {
  pool,
  testConnection,
  saveSearchHistory,
  getSearchHistory,
  getCachedWeather,
  saveWeatherCache,
  addFavoriteCity,
  getFavoriteCities,
  removeFavoriteCity,
  cleanExpiredCache
};
