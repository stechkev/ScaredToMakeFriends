/*
	Podcast episodes, rendered from data/episodes.json
	(written by scripts/fetch_feed.py via the "Update podcast feed" GitHub Action).

	- On the home page, fills the three .feature sections inside #latest-episodes.
	- On episodes.html, renders every episode into #episode-list.

	Feed text is inserted with textContent only, never as HTML.
*/
(function() {

	var DATA_URL = 'data/episodes.json';

	function slug(ep) {
		return 'ep-' + (ep.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
	}

	function formatDate(iso) {
		if (!iso) return '';
		var d = new Date(iso);
		if (isNaN(d)) return '';
		return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
	}

	function formatDuration(value) {
		if (!value) return '';
		var parts = String(value).split(':').map(Number);
		if (parts.some(isNaN)) return '';
		var seconds = parts.reduce(function(total, n) { return total * 60 + n; }, 0);
		var h = Math.floor(seconds / 3600), m = Math.round((seconds % 3600) / 60);
		return h ? h + ' hr ' + m + ' min' : m + ' min';
	}

	function meta(ep) {
		return [formatDate(ep.published), formatDuration(ep.duration)].filter(Boolean).join(' · ');
	}

	function truncate(text, max) {
		if (!text || text.length <= max) return text || '';
		return text.slice(0, text.lastIndexOf(' ', max)) + '…';
	}

	function el(tag, className, text) {
		var node = document.createElement(tag);
		if (className) node.className = className;
		if (text) node.textContent = text;
		return node;
	}

	function renderLatest(container, episodes) {
		var sections = container.querySelectorAll('section.feature');
		sections.forEach(function(section, i) {
			var ep = episodes[i];
			if (!ep) { section.style.display = 'none'; return; }
			var link = section.querySelector('a.image');
			var img = section.querySelector('img');
			var content = section.querySelector('.content');
			link.href = 'episodes.html#' + slug(ep);
			img.referrerPolicy = 'no-referrer';
			img.src = ep.image;
			img.alt = ep.title;
			content.textContent = '';
			content.appendChild(el('p', 'episode-meta', meta(ep)));
			content.appendChild(el('h3', null, ep.title));
			content.appendChild(el('p', null, truncate(ep.summary, 220)));
		});
	}

	function renderAll(container, data) {
		var title = document.getElementById('show-title');
		if (title && data.show && data.show.title) title.textContent = data.show.title;
		container.textContent = '';
		data.episodes.forEach(function(ep) {
			var item = el('article', 'episode');
			item.id = slug(ep);

			var art = el('img', 'episode-art');
			art.referrerPolicy = 'no-referrer';
			art.src = ep.image;
			art.alt = '';
			art.loading = 'lazy';
			item.appendChild(art);

			var body = el('div', 'episode-body');
			body.appendChild(el('p', 'episode-meta', meta(ep)));
			body.appendChild(el('h2', null, ep.title));
			body.appendChild(el('p', 'episode-summary', ep.summary));
			if (ep.audio) {
				var audio = el('audio');
				audio.controls = true;
				audio.preload = 'none';
				// Name each player after its episode so screen readers don't hear "audio" 16 times.
				audio.setAttribute('aria-label', 'Listen to ' + (ep.title || 'this episode'));
				audio.src = ep.audio;
				body.appendChild(audio);
			}
			item.appendChild(body);
			container.appendChild(item);
		});
		if (location.hash) {
			var target = document.getElementById(location.hash.slice(1));
			if (target) target.scrollIntoView();
		}
	}

	var latest = document.getElementById('latest-episodes');
	var list = document.getElementById('episode-list');
	if (!latest && !list) return;

	fetch(DATA_URL, { cache: 'no-cache' })
		.then(function(res) {
			if (!res.ok) throw new Error('HTTP ' + res.status);
			return res.json();
		})
		.then(function(data) {
			if (latest) renderLatest(latest, data.episodes);
			if (list) renderAll(list, data);
		})
		.catch(function(err) {
			console.error('Could not load episodes:', err);
			if (list) list.textContent = 'Episodes could not be loaded right now.';
		});

})();
