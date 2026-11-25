import axios from "axios";

// Hardcoded base URL to prevent .env configuration errors
const baseURL = 'http://127.0.0.1:8000/api/v1';

const axiosInstance = axios.create({
    baseURL: baseURL,
    headers: {
        'Content-Type': 'application/json'
    }
})

// Request interceptor
axiosInstance.interceptors.request.use(
    function(config){
        const accessToken = localStorage.getItem('accessToken')
        if (accessToken){
            config.headers['Authorization'] = `Bearer ${accessToken}`
        }
        return config;
    },
    function(error) {
        return Promise.reject(error);
    }
)

// Response interceptors
axiosInstance.interceptors.response.use(
    function(response){
        return response
    }, 
    async function(error) {
        if (!error.response) {
            console.error('Network error or backend server is offline:', error);
            return Promise.reject(error);
        }

        const originalRequest = error.config;
        
        if(error.response.status === 401 && !originalRequest.retry){
            originalRequest.retry = true;
            const refreshToken = localStorage.getItem('refreshToken')
            try{
                const response = await axios.post(`${baseURL}/token/refresh/`, { refresh: refreshToken })
                console.log('New access token==>', response.data.access);
                localStorage.setItem('accessToken', response.data.access)
                originalRequest.headers['Authorization'] = `Bearer ${response.data.access}`
                return axiosInstance(originalRequest)
                
            }catch(refreshError){
                localStorage.removeItem('accessToken')
                localStorage.removeItem('refreshToken')
                window.location.href = '/login'
                return Promise.reject(refreshError)
            }
        }
        return Promise.reject(error);
    }
)

export default axiosInstance;