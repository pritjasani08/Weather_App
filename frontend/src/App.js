import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

function App() {
  const [city, setCity] = useState('');
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!city.trim()) {
      setError('Please enter a city name');
      return;
    }

    setLoading(true);
    setError(null);
    setWeatherData(null);

    try {
      const response = await axios.get(`${BACKEND_URL}/api/weather`, {
        params: { city: city.trim() },
        timeout: 10000
      });

      if (response.data.success) {
        setWeatherData(response.data.data);
        setError(null);
      } else {
        setError(response.data.message || 'Failed to fetch weather data');
      }
    } catch (err) {
      if (err.response) {
        const errorData = err.response.data;
        setError(errorData.message || 'An error occurred');
      } else if (err.code === 'ECONNABORTED') {
        setError('Request timeout. Please try again.');
      } else if (err.code === 'ERR_NETWORK') {
        setError('Cannot connect to backend server. Please make sure the backend is running.');
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <div className="container">
        <header className="header">
          <h1 className="main-title">🌤️ Weather Application</h1>
          <p className="subtitle">Get real-time weather information for any city</p>
        </header>

        <form onSubmit={handleSearch} className="search-form">
          <div className="input-group">
            <input
              type="text"
              className="city-input"
              placeholder="Enter city name (e.g., London, New York, Tokyo)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              className="search-button"
              disabled={loading}
            >
              {loading ? '⏳ Searching...' : '🔍 Search'}
            </button>
          </div>
        </form>

        {error && (
          <div className="error-message">
            ❌ {error}
          </div>
        )}

        {weatherData && (
          <div className="weather-card">
            <div className="weather-header">
              <h2 className="city-name">
                {weatherData.city}, {weatherData.country}
              </h2>
              <div className="weather-icon-container">
                <img
                  src={`http://openweathermap.org/img/wn/${weatherData.weatherIcon}@2x.png`}
                  alt={weatherData.weatherDescription}
                  className="weather-icon"
                />
                <p className="weather-description">{weatherData.weatherDescription}</p>
              </div>
            </div>

            <div className="weather-metrics">
              <div className="metric-card">
                <span className="metric-label">Temperature</span>
                <span className="metric-value">{weatherData.temperature}°C</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Feels Like</span>
                <span className="metric-value">{weatherData.feelsLike}°C</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Humidity</span>
                <span className="metric-value">{weatherData.humidity}%</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Wind Speed</span>
                <span className="metric-value">{weatherData.windSpeed} m/s</span>
              </div>
            </div>

            <details className="additional-info">
              <summary>📊 Additional Information</summary>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Pressure:</span>
                  <span className="info-value">{weatherData.pressure} hPa</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Visibility:</span>
                  <span className="info-value">
                    {weatherData.visibility
                      ? `${(weatherData.visibility / 1000).toFixed(2)} km`
                      : 'N/A'}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Sunrise:</span>
                  <span className="info-value">{weatherData.sunrise}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Sunset:</span>
                  <span className="info-value">{weatherData.sunset}</span>
                </div>
              </div>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
