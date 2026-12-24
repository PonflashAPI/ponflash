// the opening plays once per visit
try { if (sessionStorage.getItem('opened')) document.documentElement.classList.add('opened'); else sessionStorage.setItem('opened', '1'); } catch { document.documentElement.classList.add('opened'); }
