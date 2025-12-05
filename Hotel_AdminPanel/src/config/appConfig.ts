// Application configuration
const appConfig = {
  // App name from environment variable or default value
  appName: import.meta.env.VITE_APP_NAME || 'Holiday My Trip',

  // App description from environment variable or default value
  appDescription: import.meta.env.VITE_APP_DESCRIPTION || 'Holiday My Trip Management System',

  // API URL from environment variable or default value
  apiUrl: import.meta.env.VITE_APP_API_URL || 'http://localhost:3000/api/users',
};

export default appConfig;
