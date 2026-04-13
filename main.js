const form = document.getElementById('weatherForm');
const cityInput = document.getElementById('city');
const formMessage = document.getElementById('formMessage');
const weatherResult = document.getElementById('weatherResult');

const GEO_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_BASE = 'https://api.open-meteo.com/v1/forecast';

const weatherCodes = {
  0: 'Ciel dégagé',
  1: 'Principalement dégagé',
  2: 'Partiellement nuageux',
  3: 'Couvert',
  45: 'Brouillard',
  48: 'Brouillard givrant',
  51: 'Bruine légère',
  53: 'Bruine modérée',
  55: 'Bruine dense',
  56: 'Bruine verglaçante légère',
  57: 'Bruine verglaçante dense',
  61: 'Pluie faible',
  63: 'Pluie modérée',
  65: 'Pluie forte',
  66: 'Pluie verglaçante légère',
  67: 'Pluie verglaçante forte',
  71: 'Neige faible',
  73: 'Neige modérée',
  75: 'Neige forte',
  77: 'Grains de neige',
  80: 'Averses de pluie faibles',
  81: 'Averses de pluie modérées',
  82: 'Averses de pluie violentes',
  85: 'Averses de neige faibles',
  86: 'Averses de neige fortes',
  95: 'Orages',
  96: 'Orages avec grêle légère',
  99: 'Orages avec grêle forte',
};

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();

  if (!city) {
    displayMessage('Veuillez entrer une ville.', 'error');
    return;
  }

  clearResult();
  displayMessage('Chargement…', 'info');

  try {
    const weather = await fetchWeather(city);
    renderWeather(weather);
    displayMessage(`Météo pour ${weather.cityName}`, 'success');
  } catch (error) {
    displayMessage(error.message, 'error');
  }
});

async function fetchWeather(city) {
  const location = await fetchLocation(city);
  const weatherData = await fetchCurrentWeather(location.latitude, location.longitude, location.timezone);

  return {
    cityName: `${location.name}, ${location.country}`,
    description: weatherCodes[weatherData.current_weather.weathercode] || 'Données météo indisponibles',
    temperature: weatherData.current_weather.temperature,
    humidity: getHumidity(weatherData, weatherData.current_weather.time),
    windSpeed: weatherData.current_weather.windspeed,
  };
}

async function fetchLocation(city) {
  const url = `${GEO_BASE}?name=${encodeURIComponent(city)}&count=1&language=fr`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Impossible de trouver la ville.');
  }

  const data = await response.json();

  if (!data.results || !data.results.length) {
    throw new Error('Ville introuvable. Vérifiez l’orthographe.');
  }

  return data.results[0];
}

async function fetchCurrentWeather(latitude, longitude, timezone) {
  const url = `${WEATHER_BASE}?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=relativehumidity_2m&timezone=${encodeURIComponent(timezone)}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Impossible de récupérer les données météo.');
  }

  return response.json();
}

function getHumidity(weatherData, currentTime) {
  const index = weatherData.hourly.time.indexOf(currentTime);
  if (index === -1) {
    return '—';
  }

  return weatherData.hourly.relativehumidity_2m[index];
}

function renderWeather(data) {
  weatherResult.innerHTML = `
    <div class="result-card">
      <div class="result-header">
        <h2>${data.cityName}</h2>
        <span>${data.description}</span>
      </div>
      <div class="result-body">
        <div class="result-item">
          <strong>${Math.round(data.temperature)}°C</strong>
          <span>Température</span>
        </div>
        <div class="result-item">
          <strong>${data.humidity === '—' ? '—' : data.humidity + '%'} </strong>
          <span>Humidité</span>
        </div>
        <div class="result-item">
          <strong>${data.windSpeed} m/s</strong>
          <span>Vent</span>
        </div>
      </div>
    </div>
  `;
}

function displayMessage(text, type) {
  formMessage.textContent = text;
  formMessage.className = `form-message ${type}`;
}

function clearResult() {
  weatherResult.innerHTML = '';
}
