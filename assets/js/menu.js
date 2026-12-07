/*
	Site menu (hamburger): opens/closes the panel, keeps aria-expanded in sync,
	closes on Escape or an outside click, and marks the current page.
*/
(function() {

	var toggle = document.querySelector('.site-menu-toggle');
	var panel = document.getElementById('site-menu-panel');
	if (!toggle || !panel) return;

	function setOpen(open) {
		toggle.setAttribute('aria-expanded', String(open));
		toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
		panel.hidden = !open;
		if (open) {
			var first = panel.querySelector('a');
			if (first) first.focus();
		}
	}

	toggle.addEventListener('click', function() {
		setOpen(toggle.getAttribute('aria-expanded') !== 'true');
	});

	document.addEventListener('keydown', function(e) {
		if (e.key === 'Escape' && !panel.hidden) {
			setOpen(false);
			toggle.focus();
		}
	});

	document.addEventListener('click', function(e) {
		if (!panel.hidden && !e.target.closest('.site-menu')) setOpen(false);
	});

	// Mark the current page (index.html, or the site root, counts as Home).
	var here = location.pathname.split('/').pop() || 'index.html';
	panel.querySelectorAll('a').forEach(function(a) {
		if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
	});

})();
