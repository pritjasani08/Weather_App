const express = require('express');
const cors = require('cors');
const axios = require('axios');
const db = require('./database');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const WEATHER_API_KEY = process.env.WEATHER_API_KEY || 'YOUR_API_KEY_HERE';
const BASE_URL = 'http://api.openweathermap.org/data/2.5/weather';

app.get('/health', async (req, res) => {
  const dbConnected = await db.testConnection();
  res.json({
    status: 'healthy',
    message: 'Weather API Backend is running',
    apiKeyConfigured: WEATHER_API_KEY !== 'YOUR_API_KEY_HERE',
    databaseConnected: dbConnected
  });
});

app.get('/api/weather', async (req, res) => {
  const city = req.query.city;

  if (!city) {
    return res.status(400).json({
      success: false,
      error: 'City parameter is required',
      message: 'Please provide a city name'
    });
  }

  if (WEATHER_API_KEY === 'YOUR_API_KEY_HERE') {
    return res.status(500).json({
      success: false,
      error: 'API key not configured',
      message: 'Please set your OpenWeatherMap API key in .env file'
    });
  }

  try {
    const cachedData = await db.getCachedWeather(city);
    if (cachedData) {
      await db.saveSearchHistory(city, cachedData.country_code);
      
      const result = {
        success: true,
        data: {
          city: cachedData.city_name,
          country: cachedData.country_code,
          temperature: parseFloat(cachedData.temperature),
          feelsLike: parseFloat(cachedData.feels_like),
          humidity: cachedData.humidity,
          windSpeed: parseFloat(cachedData.wind_speed),
          pressure: cachedData.pressure,
          visibility: cachedData.visibility,
          weatherDescription: cachedData.weather_description,
          weatherMain: cachedData.weather_main,
          weatherIcon: cachedData.weather_icon,
          sunrise: cachedData.sunrise,
          sunset: cachedData.sunset
        },
        cached: true
      };
      return res.json(result);
    }

    const params = {
      q: city,
      appid: WEATHER_API_KEY,
      units: 'metric'
    };

    const response = await axios.get(BASE_URL, { params, timeout: 10000 });

    if (response.status === 200) {
      const weatherData = response.data;

      const formattedData = {
        city: weatherData.name,
        country: weatherData.sys.country,
        temperature: Math.round(weatherData.main.temp * 100) / 100,
        feelsLike: Math.round(weatherData.main.feels_like * 100) / 100,
        humidity: weatherData.main.humidity,
        windSpeed: weatherData.wind.speed,
        pressure: weatherData.main.pressure,
        visibility: weatherData.visibility,
        weatherDescription: weatherData.weather[0].description
          .split(' ')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' '),
        weatherMain: weatherData.weather[0].main,
        weatherIcon: weatherData.weather[0].icon,
        sunrise: new Date(weatherData.sys.sunrise * 1000).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }),
        sunset: new Date(weatherData.sys.sunset * 1000).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        })
      };

      await db.saveWeatherCache(formattedData);
      await db.saveSearchHistory(formattedData.city, formattedData.country);

      const result = {
        success: true,
        data: formattedData,
        cached: false
      };

      return res.json(result);
    }
  } catch (error) {
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data;

      if (status === 404) {
        return res.status(404).json({
          success: false,
          error: 'City not found',
          message: 'Please check the city name and try again'
        });
      } else if (status === 401) {
        const errorMessage = errorData.message || 'Invalid API key';
        console.error('❌ API Key Error:', errorMessage);
        console.error('Current API Key:', WEATHER_API_KEY.substring(0, 10) + '...');
        return res.status(401).json({
          success: false,
          error: 'Invalid API key',
          message: errorMessage + '. Please verify your API key is correct and activated at https://home.openweathermap.org/api_keys'
        });
      } else {
        return res.status(status).json({
          success: false,
          error: `API Error ${status}`,
          message: errorData.message || 'Unknown error occurred'
        });
      }
    } else if (error.code === 'ECONNABORTED') {
      return res.status(504).json({
        success: false,
        error: 'Request timeout',
        message: 'The weather service is taking too long to respond'
      });
    } else {
      return res.status(503).json({
        success: false,
        error: 'Network error',
        message: error.message || 'Unable to connect to weather service'
      });
    }
  }
});

app.get('/api/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const history = await db.getSearchHistory(limit);
    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch search history',
      message: error.message
    });
  }
});

app.get('/api/favorites', async (req, res) => {
  try {
    const favorites = await db.getFavoriteCities();
    res.json({
      success: true,
      data: favorites
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch favorite cities',
      message: error.message
    });
  }
});

app.post('/api/favorites', async (req, res) => {
  try {
    const { city, country } = req.body;
    if (!city) {
      return res.status(400).json({
        success: false,
        error: 'City name is required'
      });
    }
    const id = await db.addFavoriteCity(city, country);
    if (id) {
      res.json({
        success: true,
        message: 'City added to favorites',
        data: { id, city, country }
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'City already in favorites'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to add favorite city',
      message: error.message
    });
  }
});

app.delete('/api/favorites', async (req, res) => {
  try {
    const { city, country } = req.query;
    if (!city) {
      return res.status(400).json({
        success: false,
        error: 'City name is required'
      });
    }
    const removed = await db.removeFavoriteCity(city, country);
    if (removed) {
      res.json({
        success: true,
        message: 'City removed from favorites'
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'City not found in favorites'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to remove favorite city',
      message: error.message
    });
  }
});

setInterval(async () => {
  const cleaned = await db.cleanExpiredCache();
  if (cleaned > 0) {
    console.log(`🧹 Cleaned ${cleaned} expired cache entries`);
  }
}, 60 * 60 * 1000);

app.listen(PORT, async () => {
  console.log('='.repeat(50));
  console.log('🌤️  Weather API Backend Server');
  console.log('='.repeat(50));
  console.log(`API Key Status: ${WEATHER_API_KEY !== 'YOUR_API_KEY_HERE' ? '✅ Configured' : '⚠️  Not Configured'}`);
  
  const dbConnected = await db.testConnection();
  console.log(`Database Status: ${dbConnected ? '✅ Connected' : '⚠️  Not Connected'}`);
  
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('='.repeat(50));
  console.log('\nPress CTRL+C to stop the server\n');
  
  await db.cleanExpiredCache();
});
