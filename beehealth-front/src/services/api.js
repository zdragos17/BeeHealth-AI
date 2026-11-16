import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8080/api/v1',
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Obține tokenul CSRF înaintea requesturilor care schimbă date.
// Cookie-ul de sesiune este trimis automat prin withCredentials.
api.interceptors.request.use(async (config) => {
    if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
    }

    const method = (config.method || 'get').toLowerCase();
    const changesData = ['post', 'put', 'patch', 'delete'].includes(method);

    if (changesData && !config.url?.includes('/auth/csrf')) {
        const csrfResponse = await api.get('/auth/csrf');
        config.headers['X-XSRF-TOKEN'] = csrfResponse.data.token;
    }

    return config;
});

export default api;