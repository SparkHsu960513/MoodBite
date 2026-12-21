// Vercel（包含自訂網域）與本機會自動使用同源 API；GitHub Pages 則使用前端備援模式。
const isGitHubPages = window.location.hostname.endsWith('github.io');
window.MOODBITE_API_BASE = isGitHubPages ? '' : window.location.origin;
