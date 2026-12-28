import axios from "axios";

export default axios.create({
  baseURL: process.env.REACT_APP_API_URL || (process.env.NODE_ENV === "production"
    ? "https://fake-news-detector-api-jh62.onrender.com"
    : "http://127.0.0.1:8000"),
  timeout: 120000,
});
