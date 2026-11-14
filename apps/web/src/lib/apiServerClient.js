export const API_SERVER_URL = '/hcgi/api';

function getSessionAuthorization() {
    try {
        const stored = localStorage.getItem('pocketbase_auth');
        if (!stored) return null;

        // Mirror the encoding expected by the API server: base64 of the raw
        // PocketBase auth store payload ({ token, record }).
        const bytes = new TextEncoder().encode(stored);
        const binary = String.fromCharCode(...bytes);
        return `Bearer ${btoa(binary)}`;
    } catch {
        return null;
    }
}

const apiServerClient = {
    fetch: async (url, options = {}) => {
        const headers = { ...(options.headers || {}) };
        const authorization = getSessionAuthorization();

        if (authorization && !headers.Authorization) {
            headers.Authorization = authorization;
        }

        return await window.fetch(API_SERVER_URL + url, { ...options, headers });
    }
};

export default apiServerClient;

export { apiServerClient };
