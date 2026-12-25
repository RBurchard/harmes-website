window.HELP_IMPROVE_VIDEOJS = false;

// More Works Dropdown Functionality
function toggleMoreWorks() {
    const dropdown = document.getElementById('moreWorksDropdown');
    const button = document.querySelector('.more-works-btn');
    
    if (dropdown && button) {
        if (dropdown.classList.contains('show')) {
            dropdown.classList.remove('show');
            button.classList.remove('active');
        } else {
            dropdown.classList.add('show');
            button.classList.add('active');
        }
    }
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const container = document.querySelector('.more-works-container');
    const dropdown = document.getElementById('moreWorksDropdown');
    const button = document.querySelector('.more-works-btn');
    
    if (container && dropdown && button && !container.contains(event.target)) {
        dropdown.classList.remove('show');
        button.classList.remove('active');
    }
});

// Close dropdown on escape key
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const dropdown = document.getElementById('moreWorksDropdown');
        const button = document.querySelector('.more-works-btn');
        if (dropdown && button) {
            dropdown.classList.remove('show');
            button.classList.remove('active');
        }
    }
});

// Copy BibTeX to clipboard
function copyBibTeX() {
    const bibtexElement = document.getElementById('bibtex-code');
    const button = document.querySelector('.copy-bibtex-btn');
    const copyText = button ? button.querySelector('.copy-text') : null;
    
    if (bibtexElement && button) {
        navigator.clipboard.writeText(bibtexElement.textContent).then(function() {
            button.classList.add('copied');
            if (copyText) copyText.textContent = 'Copied!';
            
            setTimeout(function() {
                button.classList.remove('copied');
                if (copyText) copyText.textContent = 'Copy';
            }, 2000);
        }).catch(function(err) {
            console.error('Failed to copy: ', err);
            const textArea = document.createElement('textarea');
            textArea.value = bibtexElement.textContent;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            
            button.classList.add('copied');
            if (copyText) copyText.textContent = 'Copied!';
            setTimeout(function() {
                button.classList.remove('copied');
                if (copyText) copyText.textContent = 'Copy';
            }, 2000);
        });
    }
}

// Scroll to top functionality
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// Show/hide scroll to top button
window.addEventListener('scroll', function() {
    const scrollButton = document.querySelector('.scroll-to-top');
    if (scrollButton) {
        if (window.pageYOffset > 300) {
            scrollButton.classList.add('visible');
        } else {
            scrollButton.classList.remove('visible');
        }
    }
});

// Video carousel autoplay when in view
function setupVideoCarouselAutoplay() {
    const carouselVideos = document.querySelectorAll('.results-carousel video');
    if (carouselVideos.length === 0) return;
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const video = entry.target;
            if (entry.isIntersecting) {
                video.play().catch(e => {
                    console.log('Autoplay prevented:', e);
                });
            } else {
                video.pause();
            }
        });
    }, {
        threshold: 0.5
    });
    
    carouselVideos.forEach(video => {
        observer.observe(video);
    });
}

// Escape HTML utility
function escapeHTML(str) {
    if (!str) return '';
    return String(str).replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Format author list
function formatAuthors(authorships) {
    if (!authorships || !authorships.length) return 'Unknown authors';
    const names = authorships
        .map(a => (a.author && a.author.display_name) ? a.author.display_name : (a.name || ''))
        .filter(Boolean);
    if (!names.length) return 'Unknown authors';
    if (names.length <= 5) {
        return names.join(', ');
    }
    return names.slice(0, 4).join(', ') + ', et al.';
}

// Render publication cards into DOM
function renderPublications(publications, listElement, badgeElement, ZENODO_ID, ARXIV_ID) {
    if (!listElement) return;

    if (!publications || publications.length === 0) {
        return;
    }

    if (badgeElement) {
        badgeElement.innerHTML = `<i class="fas fa-book-open mr-1"></i> ${publications.length} publication${publications.length === 1 ? '' : 's'}`;
    }

    listElement.innerHTML = publications.map(work => {
        const title = escapeHTML(work.title || 'Untitled Publication');
        const authors = escapeHTML(formatAuthors(work.authorships));
        const year = work.publication_year || (work.publication_date ? work.publication_date.split('-')[0] : '');

        const loc = work.primary_location || {};
        const source = loc.source || {};
        let venue = source.display_name || '';
        if (venue.includes('arXiv')) {
            const arxivMatch = (work.doi || '').match(/26\d{2}\.\d{4,5}/);
            venue = arxivMatch ? `arXiv:${arxivMatch[0]}` : 'arXiv';
        } else if (venue.includes('Symposium on Wearable Computers')) {
            venue = 'ISWC';
        } else if (venue.includes('Research Square')) {
            venue = 'Research Square (Preprint)';
        } else if (venue.includes('Zenodo')) {
            venue = 'Zenodo';
        } else if (venue.includes('University of Birmingham Research Portal')) {
            venue = 'University of Birmingham Research Portal (Preprint)';
        }

        const refs = work.referenced_works || [];
        const citesZenodo = Boolean(work._citesZenodo) || refs.some(r => r.includes(ZENODO_ID));
        const citesArxiv = Boolean(work._citesArxiv) || refs.some(r => r.includes(ARXIV_ID));

        let citeBadge = '';
        if (citesZenodo && citesArxiv) {
            citeBadge = `<span class="tag is-success is-light is-rounded" title="This publication cites both the HARMES paper and dataset"><i class="fas fa-check-double mr-1"></i> Cites Paper & Dataset</span>`;
        } else if (citesZenodo) {
            citeBadge = `<span class="tag is-info is-light is-rounded" title="This publication cites the HARMES Zenodo dataset"><i class="fas fa-database mr-1"></i> Cites Dataset</span>`;
        } else if (citesArxiv) {
            citeBadge = `<span class="tag is-link is-light is-rounded" title="This publication cites the HARMES paper"><i class="fas fa-file-alt mr-1"></i> Cites Paper</span>`;
        } else {
            citeBadge = `<span class="tag is-info is-light is-rounded"><i class="fas fa-quote-right mr-1"></i> Cites HARMES</span>`;
        }

        const landingUrl = loc.landing_page_url || work.doi || `https://openalex.org/${work.id}`;
        const doiUrl = work.doi || '';
        const pdfUrl = loc.pdf_url || '';

        return `
        <div class="publication-card">
          <div class="publication-card-title">
            <a href="${escapeHTML(landingUrl)}" target="_blank" rel="noopener noreferrer">
              ${title}
            </a>
          </div>
          <div class="publication-card-authors">
            <i class="fas fa-user-friends mr-1 is-size-7"></i> ${authors}
          </div>
          <div class="publication-card-meta">
            <div class="publication-card-tags">
              ${year ? `<span class="tag is-dark is-light is-rounded"><strong>${escapeHTML(String(year))}</strong></span>` : ''}
              ${venue ? `<span class="tag is-primary is-light is-rounded">${escapeHTML(venue)}</span>` : ''}
              ${citeBadge}
            </div>
            <div class="publication-card-actions">
              ${doiUrl ? `
                <a href="${escapeHTML(doiUrl)}" target="_blank" rel="noopener noreferrer" class="button is-small is-rounded is-outlined is-dark" title="Open DOI">
                  <span class="icon is-small"><i class="fas fa-external-link-alt"></i></span>
                  <span>DOI</span>
                </a>
              ` : ''}
              ${pdfUrl ? `
                <a href="${escapeHTML(pdfUrl)}" target="_blank" rel="noopener noreferrer" class="button is-small is-rounded is-outlined is-danger" title="Open PDF">
                  <span class="icon is-small"><i class="fas fa-file-pdf"></i></span>
                  <span>PDF</span>
                </a>
              ` : ''}
              <a href="${escapeHTML(landingUrl)}" target="_blank" rel="noopener noreferrer" class="button is-small is-rounded is-outlined is-link" title="View Publication">
                <span class="icon is-small"><i class="fas fa-book"></i></span>
                <span>View</span>
              </a>
            </div>
          </div>
        </div>`;
    }).join('');
}

// Automatically populate publications citing HARMES
async function loadPublications() {
    const listElement = document.getElementById('publications-list');
    const badgeElement = document.getElementById('publications-count-badge');
    if (!listElement) return;

    const ZENODO_ID = 'W7156615923'; // OpenAlex work ID for 10.5281/zenodo.19425718
    const ARXIV_ID = 'W7160246476';  // OpenAlex work ID for arXiv:2605.02596
    const CACHE_KEY = 'harmes_citing_pubs_v2';
    const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

    const selfIds = new Set([
        ZENODO_ID,
        ARXIV_ID,
        'https://openalex.org/' + ZENODO_ID,
        'https://openalex.org/' + ARXIV_ID
    ]);

    const selfDois = [
        '2605.02596',
        '19425718',
        '19425719',
        '23416820'
    ];

    // Check localStorage cache to avoid querying on every page refresh
    try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed && parsed.timestamp && (Date.now() - parsed.timestamp < CACHE_TTL_MS) && Array.isArray(parsed.publications)) {
                renderPublications(parsed.publications, listElement, badgeElement, ZENODO_ID, ARXIV_ID);
                return;
            }
        }
    } catch (e) {
        // LocalStorage disabled or unavailable; fall through to fetch
    }

    try {
        // Query both OpenAlex citation graph and full-text identifier mentions
        // (catches repository preprints whose Zenodo/arXiv references aren't linked in referenced_works)
        const citesUrl = `https://api.openalex.org/works?filter=cites:${ZENODO_ID}|${ARXIV_ID}&sort=publication_date:desc&per-page=50`;
        const zenodoFulltextUrl = `https://api.openalex.org/works?filter=fulltext.search:${encodeURIComponent('("19425718" OR "19425719" OR "23416820")')}&sort=publication_date:desc&per-page=50`;
        const arxivFulltextUrl = `https://api.openalex.org/works?filter=fulltext.search:${encodeURIComponent('"2605.02596"')}&sort=publication_date:desc&per-page=50`;

        const fetchJson = async (url) => {
            const resp = await fetch(url);
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            return resp.json();
        };

        const settled = await Promise.allSettled([
            fetchJson(citesUrl),
            fetchJson(zenodoFulltextUrl),
            fetchJson(arxivFulltextUrl)
        ]);

        const anySucceeded = settled.some(r => r.status === 'fulfilled');
        if (!anySucceeded) {
            console.warn('All OpenAlex publication queries failed.');
            return;
        }

        const byTitle = new Map();

        const mergeWorks = (results, viaZenodo, viaArxiv) => {
            for (const work of results) {
                if (selfIds.has(work.id)) continue;
                const doi = (work.doi || '').toLowerCase();
                if (selfDois.some(d => doi.includes(d))) continue;
                if (work.title && work.title.toLowerCase().startsWith('harmes: a multi-modal dataset')) {
                    continue;
                }

                const normTitle = (work.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                const key = normTitle || work.id;
                const refs = work.referenced_works || [];
                const citesZ = viaZenodo || refs.some(r => r.includes(ZENODO_ID));
                const citesA = viaArxiv || refs.some(r => r.includes(ARXIV_ID));

                if (byTitle.has(key)) {
                    const existing = byTitle.get(key);
                    const mergedZ = existing._citesZenodo || citesZ;
                    const mergedA = existing._citesArxiv || citesA;
                    // Prefer a record with a DOI over one without
                    const preferred = (!existing.doi && work.doi) ? work : existing;
                    preferred._citesZenodo = mergedZ;
                    preferred._citesArxiv = mergedA;
                    byTitle.set(key, preferred);
                } else {
                    work._citesZenodo = citesZ;
                    work._citesArxiv = citesA;
                    byTitle.set(key, work);
                }
            }
        };

        if (settled[0].status === 'fulfilled') {
            mergeWorks(settled[0].value.results || [], false, false);
        }
        if (settled[1].status === 'fulfilled') {
            mergeWorks(settled[1].value.results || [], true, false);
        }
        if (settled[2].status === 'fulfilled') {
            mergeWorks(settled[2].value.results || [], false, true);
        }

        const publications = Array.from(byTitle.values()).sort((a, b) => {
            const dateA = a.publication_date || String(a.publication_year || '');
            const dateB = b.publication_date || String(b.publication_year || '');
            return dateB.localeCompare(dateA);
        });

        if (publications.length === 0) {
            return;
        }

        // Cache results in localStorage
        try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({
                timestamp: Date.now(),
                publications: publications
            }));
        } catch (e) {
            // Storage quota or disabled; ignore
        }

        renderPublications(publications, listElement, badgeElement, ZENODO_ID, ARXIV_ID);

    } catch (err) {
        console.error('Failed to auto-populate publications:', err);
    }
}

// Theme Toggle (Light / Dark / System Auto - shared preference with rburchard.github.io)
const THEME_STORAGE_KEY = 'rb-theme-preference';
const SUN_ICON_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
const MOON_ICON_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';

function getSavedTheme() {
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        return (saved === 'dark' || saved === 'light') ? saved : null;
    } catch (e) {
        return null;
    }
}

function getPreferredTheme() {
    const saved = getSavedTheme();
    if (saved) {
        return saved;
    }
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
        themeMeta.setAttribute('content', theme === 'dark' ? '#091524' : '#2563eb');
    }
    const btn = document.getElementById('theme-toggle');
    if (btn) {
        const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        btn.innerHTML = theme === 'dark' ? SUN_ICON_SVG : MOON_ICON_SVG;
    }
}

function initThemeToggle() {
    applyTheme(getPreferredTheme());

    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', function () {
            const current = document.documentElement.getAttribute('data-theme') || getPreferredTheme();
            const next = current === 'dark' ? 'light' : 'dark';
            try {
                localStorage.setItem(THEME_STORAGE_KEY, next);
            } catch (e) {
                // Storage disabled or quota exceeded; theme still updates for session
            }
            applyTheme(next);
        });
    }

    if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onOsChange = function (e) {
            if (!getSavedTheme()) {
                applyTheme(e.matches ? 'dark' : 'light');
            }
        };
        if (typeof mq.addEventListener === 'function') {
            mq.addEventListener('change', onOsChange);
        } else if (typeof mq.addListener === 'function') {
            mq.addListener(onOsChange);
        }
    }
}

// Benchmark Performance Table (loaded from static/data/benchmarks.json)
const FALLBACK_BENCHMARKS = {
    last_updated: '2026-12-24',
    entries: [
        {
            id: 'salsa-2026-ssl',
            paper_title: 'Learning Self-Supervised Multimodal Health Time Series Representations by Selecting from a Library of Shared Dynamical Systems',
            short_citation: 'Chen et al. (2026) — SALSA',
            year: 2026,
            paper_url: 'https://arxiv.org/abs/2612.35302',
            pdf_url: 'https://arxiv.org/pdf/2612.35302',
            f1_score: 0.876,
            f1_display: '0.876 (Macro)',
            modalities: ['IMU', 'Audio'],
            architecture: 'SALSA (Dilated Conv + 1-Layer Transformer + Linear Probe)',
            evaluation: '5-fold CV (Subject-wise)',
            window_size: 'Not specified (patch-based)',
            specialities: 'Self-supervised pretraining on 15 classes; frozen embeddings + linear probe (87.9% Bal. Acc.)'
        },
        {
            id: 'harmes-2026-gmf-3fold',
            paper_title: 'A Comparison of Fusion Techniques for Multi-Modal Human Activity Recognition on the HARMES Dataset',
            short_citation: 'Mohamady et al. (2026) — GMF',
            year: 2026,
            paper_url: 'https://arxiv.org/abs/2606.27886',
            pdf_url: 'https://arxiv.org/pdf/2606.27886',
            f1_score: 0.827,
            f1_display: '0.827 (Macro)',
            modalities: ['IMU', 'Audio', 'Environmental'],
            architecture: 'Gated Multi-modal Fusion (GMF)',
            evaluation: '3-fold CV',
            window_size: '10 s (500 samples @ 50 Hz)',
            specialities: 'Intermediate multiplicative gating; 50% window overlap (16 classes incl. Null)'
        },
        {
            id: 'harmes-2026-gmf-lopo',
            paper_title: 'A Comparison of Fusion Techniques for Multi-Modal Human Activity Recognition on the HARMES Dataset',
            short_citation: 'Mohamady et al. (2026) — GMF',
            year: 2026,
            paper_url: 'https://arxiv.org/abs/2606.27886',
            pdf_url: 'https://arxiv.org/pdf/2606.27886',
            f1_score: 0.819,
            f1_display: '0.819 (Macro)',
            modalities: ['IMU', 'Audio', 'Environmental'],
            architecture: 'Gated Multi-modal Fusion (GMF)',
            evaluation: 'LOPO',
            window_size: '10 s (500 samples @ 50 Hz)',
            specialities: 'Intermediate multiplicative gating; non-overlapping windows (+5.9 pp over baseline)'
        },
        {
            id: 'harmes-2026-baseline',
            paper_title: 'HARMES: A Multi-Modal Dataset for Wearable Human Activity Recognition with Motion, Environmental Sensing and Sound',
            short_citation: 'Burchard et al. (2026)',
            year: 2026,
            paper_url: 'https://arxiv.org/abs/2605.02596',
            pdf_url: 'https://arxiv.org/pdf/2605.02596',
            f1_score: 0.76,
            f1_display: '0.760 (Macro)',
            modalities: ['IMU', 'Audio'],
            architecture: 'Late-Fusion Concatenation',
            evaluation: 'LOPO',
            window_size: '5 s (50 Hz)',
            specialities: 'Original HARMES dataset baseline (both-wrist IMUs + audio; 0.75 with humidity)'
        },
        {
            id: 'wisp-2026-ad',
            paper_title: 'WISP: Composable Representations for Wrist-Worn Activity Recognition',
            short_citation: 'Wu et al. (2026) — Attend & Discriminate',
            year: 2026,
            paper_url: 'https://research.birmingham.ac.uk/en/publications/1cff8467-2d8f-4a59-8706-9ce7e2dd2aa4',
            pdf_url: 'https://pure-oai.bham.ac.uk/ws/files/322205203/WISP_arxiv_preview_20261007_191401UTC.pdf',
            f1_score: 0.468,
            f1_display: '0.468 (Macro)',
            modalities: ['IMU'],
            architecture: 'Attend-and-Discriminate',
            evaluation: '5-fold CV (Subject-disjoint)',
            window_size: '5 s (50 Hz)',
            specialities: '3-axis wrist accelerometer only; averaged across left/right wrists (16 classes incl. Null)'
        }
    ]
};

function getModalityClass(modality) {
    const m = (modality || '').toLowerCase();
    if (m.includes('imu') || m.includes('motion') || m.includes('acc') || m.includes('gyro')) return 'mod-imu';
    if (m.includes('audio') || m.includes('sound') || m.includes('mic')) return 'mod-audio';
    if (m.includes('env') || m.includes('temp') || m.includes('hum') || m.includes('press')) return 'mod-env';
    return 'mod-other';
}

function populateSelectOptions(selectEl, values, defaultLabel) {
    if (!selectEl) return;
    const current = selectEl.value;
    selectEl.innerHTML = `<option value="">${escapeHTML(defaultLabel)}</option>` +
        values.map(v => `<option value="${escapeHTML(v)}">${escapeHTML(v)}</option>`).join('');
    if (values.includes(current)) {
        selectEl.value = current;
    }
}

function getPaperGroup(entry) {
    return (entry.short_citation || entry.paper_title || 'Unknown').split(' — ')[0].trim();
}

function renderPerformanceTable(entries, state) {
    const tbody = document.getElementById('performance-table-body');
    const countBadge = document.getElementById('performance-count-badge');
    if (!tbody) return;

    const query = (state.search || '').trim().toLowerCase();
    const paperFilter = state.paper || '';
    const modFilter = state.modality || '';
    const evalFilter = state.evaluation || '';

    const filtered = entries.filter(entry => {
        if (paperFilter && getPaperGroup(entry) !== paperFilter) return false;
        if (modFilter && !(entry.modalities || []).includes(modFilter)) return false;
        if (evalFilter && entry.evaluation !== evalFilter) return false;
        if (query) {
            const haystack = [
                entry.short_citation,
                entry.paper_title,
                entry.architecture,
                entry.evaluation,
                entry.window_size,
                entry.specialities,
                (entry.modalities || []).join(' ')
            ].join(' ').toLowerCase();
            if (!haystack.includes(query)) return false;
        }
        return true;
    });

    const sorted = [...filtered].sort((a, b) => {
        const dir = state.sortDir === 'asc' ? 1 : -1;
        const key = state.sortKey;
        if (key === 'f1_score') {
            return ((Number(a.f1_score) || 0) - (Number(b.f1_score) || 0)) * dir;
        }
        const valA = key === 'paper' ? (a.short_citation || a.paper_title || '') : (a[key] || '');
        const valB = key === 'paper' ? (b.short_citation || b.paper_title || '') : (b[key] || '');
        return String(valA).localeCompare(String(valB)) * dir;
    });

    if (countBadge) {
        const total = entries.length;
        const shown = sorted.length;
        const label = shown === total
            ? `${total} result${total === 1 ? '' : 's'}`
            : `${shown} of ${total} results`;
        countBadge.innerHTML = `<i class="fas fa-chart-bar mr-1"></i> ${label}`;
    }

    if (sorted.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="7" class="has-text-centered has-text-grey py-5">
              No benchmark entries match the current filters.
            </td>
          </tr>`;
        return;
    }

    tbody.innerHTML = sorted.map(entry => {
        const citation = escapeHTML(entry.short_citation || `${entry.paper_title || 'Untitled'} (${entry.year || ''})`);
        const title = escapeHTML(entry.paper_title || '');
        const paperUrl = escapeHTML(entry.paper_url || entry.pdf_url || '#');
        const f1Val = Number(entry.f1_score);
        const f1Text = escapeHTML(entry.f1_display || (Number.isFinite(f1Val) ? f1Val.toFixed(2) : '—'));
        const f1BadgeClass = f1Val >= 0.8 ? 'is-success' : 'is-info';

        const modsHtml = (entry.modalities || []).map(mod =>
            `<span class="tag is-light is-rounded perf-mod-tag ${getModalityClass(mod)}">${escapeHTML(mod)}</span>`
        ).join('');

        return `
        <tr>
          <td class="perf-paper-cell">
            <a href="${paperUrl}" target="_blank" rel="noopener noreferrer" class="perf-paper-link">
              ${citation}
            </a>
            ${title ? `<div class="perf-paper-subtitle">${title}</div>` : ''}
          </td>
          <td class="perf-f1-cell">
            <span class="tag ${f1BadgeClass} is-light is-rounded perf-f1-badge">${f1Text}</span>
          </td>
          <td class="perf-modalities-cell">
            <div class="perf-tag-group">${modsHtml}</div>
          </td>
          <td>${escapeHTML(entry.architecture || '—')}</td>
          <td><span class="tag is-link is-light is-rounded">${escapeHTML(entry.evaluation || '—')}</span></td>
          <td class="perf-window-cell">${escapeHTML(entry.window_size || '—')}</td>
          <td class="perf-notes-cell">${escapeHTML(entry.specialities || '—')}</td>
        </tr>`;
    }).join('');
}

async function loadPerformance() {
    const tbody = document.getElementById('performance-table-body');
    if (!tbody) return;

    let data = FALLBACK_BENCHMARKS;
    try {
        const resp = await fetch('static/data/benchmarks.json', { cache: 'no-cache' });
        if (resp.ok) {
            const json = await resp.json();
            if (json && Array.isArray(json.entries) && json.entries.length > 0) {
                data = json;
            }
        }
    } catch (e) {
        // Fallback to embedded data (e.g., when opened via file://)
    }

    const updatedBadge = document.getElementById('performance-updated-badge');
    if (updatedBadge && data.last_updated) {
        updatedBadge.innerHTML = `<i class="far fa-calendar-alt mr-1"></i> Updated: ${escapeHTML(data.last_updated)}`;
    }

    const entries = data.entries || [];
    const allPapers = Array.from(new Set(entries.map(getPaperGroup).filter(Boolean))).sort();
    const allModalities = Array.from(new Set(entries.flatMap(e => e.modalities || []))).sort();
    const allEvals = Array.from(new Set(entries.map(e => e.evaluation).filter(Boolean))).sort();

    const searchInput = document.getElementById('perf-search');
    const paperSelect = document.getElementById('perf-paper-filter');
    const modSelect = document.getElementById('perf-modality-filter');
    const evalSelect = document.getElementById('perf-eval-filter');

    populateSelectOptions(paperSelect, allPapers, 'All Papers');
    populateSelectOptions(modSelect, allModalities, 'All Modalities');
    populateSelectOptions(evalSelect, allEvals, 'All Evaluations');

    const state = {
        search: '',
        paper: '',
        modality: '',
        evaluation: '',
        sortKey: 'f1_score',
        sortDir: 'desc'
    };

    const update = () => renderPerformanceTable(entries, state);

    if (searchInput) {
        searchInput.addEventListener('input', e => {
            state.search = e.target.value;
            update();
        });
    }
    if (paperSelect) {
        paperSelect.addEventListener('change', e => {
            state.paper = e.target.value;
            update();
        });
    }
    if (modSelect) {
        modSelect.addEventListener('change', e => {
            state.modality = e.target.value;
            update();
        });
    }
    if (evalSelect) {
        evalSelect.addEventListener('change', e => {
            state.evaluation = e.target.value;
            update();
        });
    }

    const headers = document.querySelectorAll('#performance-table th.sortable-col');
    headers.forEach(th => {
        th.addEventListener('click', () => {
            const key = th.getAttribute('data-sort');
            if (!key) return;
            if (state.sortKey === key) {
                state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
            } else {
                state.sortKey = key;
                state.sortDir = key === 'f1_score' ? 'desc' : 'asc';
            }
            headers.forEach(h => {
                h.classList.remove('is-sorted-asc', 'is-sorted-desc');
                const ind = h.querySelector('.sort-indicator');
                if (ind) ind.textContent = '';
            });
            th.classList.add(state.sortDir === 'asc' ? 'is-sorted-asc' : 'is-sorted-desc');
            const ind = th.querySelector('.sort-indicator');
            if (ind) ind.textContent = state.sortDir === 'asc' ? '▲' : '▼';
            update();
        });
    });

    update();
}

// Initialise upon page load
function initPage() {
    // Bulma Carousel / Slider if present
    if (typeof bulmaCarousel !== 'undefined') {
        bulmaCarousel.attach('.carousel', {
            slidesToScroll: 1,
            slidesToShow: 1,
            loop: true,
            infinite: true,
            autoplay: true,
            autoplaySpeed: 5000,
        });
    }

    if (typeof bulmaSlider !== 'undefined') {
        bulmaSlider.attach();
    }

    initThemeToggle();
    setupVideoCarouselAutoplay();
    loadPublications();
    loadPerformance();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPage);
} else {
    initPage();
}
