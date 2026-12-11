(() => {
	try {
		if (localStorage.getItem('mudcrab-motion') === 'paused') {
			document.documentElement.setAttribute('data-motion', 'paused');
		}
		let saved = localStorage.getItem('mudcrab-theme');
		if (saved === 'nordic-frost' || saved === 'frost') saved = 'mudcrab-light';
		if (saved === 'mudcrab' || saved === 'mudcrab-light') {
			document.documentElement.setAttribute('data-theme', saved);
		}
	} catch {
		// Keep default theme when storage is unavailable
	}
})();
