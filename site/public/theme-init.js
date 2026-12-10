try { const t = localStorage.getItem('ivk-theme'); if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t; } catch {}
