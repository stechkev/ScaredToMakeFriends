/*
	Floating "Back to top" button: appears after scrolling down, scrolls to the top
	and moves keyboard focus to the page heading so screen-reader users land there too.
*/
(function() {

	var button = document.querySelector('.back-to-top');
	if (!button) return;

	var SHOW_AFTER = 600; // px scrolled
	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

	function update() {
		button.classList.toggle('is-visible', window.scrollY > SHOW_AFTER);
	}

	button.addEventListener('click', function() {
		window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
		var heading = document.querySelector('#header h1');
		if (heading) {
			heading.setAttribute('tabindex', '-1');
			heading.focus({ preventScroll: true });
		}
	});

	window.addEventListener('scroll', update, { passive: true });
	update();

})();
