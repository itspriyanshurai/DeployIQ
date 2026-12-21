import axios from 'axios';
const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:5000/api',timeout:12000,headers:{'Content-Type':'application/json'}});
api.interceptors.response.use(r=>r.data,e=>Promise.reject(new Error(e.response?.data?.message||e.message||'Request failed')));
export const getList=async(path,params={})=>{const r=await api.get(path,{params});return r.data;};
export default api;
