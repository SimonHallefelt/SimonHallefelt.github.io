// Builds the algorithm cards and loads each code listing on demand.
// The listings live in algorithms/<folder>/<language>.html as plain source text.
(() => {
    const algorithms = [
        {
            folder: 'BFS',
            title: 'Breadth-First Search',
            description: 'Finds the shortest path between two nodes in an unweighted graph by exploring it one layer at a time, then walks back through each node\'s predecessor to rebuild the path.',
            complexity: 'O(V + E)',
            languages: ['rust', 'java', 'c++', 'javaScript'],
        },
        {
            folder: 'Dijkstra',
            title: 'Dijkstra\'s Shortest Paths',
            description: 'Finds the shortest distance from one node to every other node in a graph with non-negative edge weights. A priority queue always expands the closest node that is not yet settled, so each node is final the first time it is taken from the queue.',
            complexity: 'O((V + E) log V)',
            languages: ['rust'],
        },
        {
            folder: 'Strongly Connected Component',
            title: 'Strongly Connected Components',
            description: 'Tarjan\'s algorithm. One depth-first search assigns every node an index and a low-link value, and uses a stack to split a directed graph into groups of nodes that can all reach each other.',
            complexity: 'O(V + E)',
            languages: ['rust'],
        },
        {
            folder: 'Stable Matchings',
            title: 'Stable Matching',
            description: 'The Gale–Shapley (deferred acceptance) algorithm. Members of one group propose in order of preference, and the other group keeps the best offer so far, until no pair would rather be matched with each other than with their partners.',
            complexity: 'O(n²)',
            languages: ['rust'],
        },
        {
            folder: 'Segment Tree',
            title: 'Segment Tree',
            description: 'A binary tree over an array where every node combines the two nodes below it. Changing one element and combining any range both take logarithmic time, for any associative operation such as sum, minimum, maximum or greatest common divisor.',
            complexity: 'O(log n) per operation',
            languages: ['rust'],
        },
        {
            folder: 'Fenwick Tree',
            title: 'Fenwick Tree',
            description: 'A binary indexed tree: a compact array where each slot stores the sum of a block of elements whose length is the lowest set bit of its index. Adding to an element and summing a range both take logarithmic time, with very little memory or code.',
            complexity: 'O(log n) per operation',
            languages: ['c++'],
        },
        {
            folder: 'Suffix Array',
            title: 'Suffix Array',
            description: 'Sorts every suffix of a text, so all suffixes that start with a given pattern end up next to each other. A binary search over the sorted suffixes then finds any pattern in the text quickly.',
            complexity: 'O(m log n) search',
            languages: ['rust'],
        },
        {
            folder: 'Greatest Common Divider',
            title: 'Greatest Common Divisor',
            description: 'Euclid\'s algorithm: repeatedly replace the larger number with the remainder of dividing it by the smaller one, until the remainder is zero.',
            complexity: 'O(log min(n, m))',
            languages: ['rust'],
        },
    ];

    // Display names, and the Prism grammar used to highlight each language.
    // This Prism build has no C++ grammar, so C++ uses the generic C-like one.
    const languageInfo = {
        'rust': { label: 'Rust', prism: 'rust' },
        'java': { label: 'Java', prism: 'java' },
        'c++': { label: 'C++', prism: 'clike' },
        'javaScript': { label: 'JavaScript', prism: 'javascript' },
    };

    const container = document.getElementById('algorithms');
    const jumpList = document.getElementById('algo-jump');
    const cache = new Map();

    // Decode entities like &lt; without interpreting any markup in the file.
    const decoder = document.createElement('textarea');
    const decode = text => { decoder.innerHTML = text; return decoder.value; };

    async function loadCode(folder, language) {
        const key = `${folder}/${language}`;
        if (!cache.has(key)) {
            const url = `algorithms/${encodeURIComponent(folder)}/${encodeURIComponent(language)}.html`;
            cache.set(key, fetch(url).then(r => {
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                return r.text();
            }).then(decode));
        }
        return cache.get(key);
    }

    async function show(card, algo, language) {
        card.querySelectorAll('.tab').forEach(tab => {
            const selected = tab.dataset.lang === language;
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
        });

        const panel = card.querySelector('.code-panel');
        const info = languageInfo[language] || { prism: 'clike' };
        const pre = document.createElement('pre');
        const code = document.createElement('code');
        pre.className = `language-${info.prism}`;
        code.className = `language-${info.prism}`;
        pre.appendChild(code);

        try {
            code.textContent = (await loadCode(algo.folder, language)).trim();
        } catch (err) {
            code.textContent = 'Could not load this listing.';
            console.error(`Failed to load ${algo.folder} (${language})`, err);
        }
        panel.replaceChildren(pre);
        if (window.Prism) Prism.highlightElement(code);
    }

    algorithms.forEach((algo, index) => {
        const id = `algo-${index}`;
        const card = document.createElement('article');
        card.className = 'algo';
        card.id = algo.folder.toLowerCase().replace(/\s+/g, '-');
        card.setAttribute('data-reveal', '');
        card.innerHTML = `
            <div class="algo-head">
                <div>
                    <h2 id="${id}-title">${algo.title}</h2>
                    <p>${algo.description}</p>
                </div>
                <div class="algo-meta">
                    <span class="badge complexity" title="Time complexity">${algo.complexity}</span>
                </div>
            </div>
            <div class="tabs" role="tablist" aria-labelledby="${id}-title">
                ${algo.languages.map(lang => `
                    <button class="tab" role="tab" type="button" data-lang="${lang}"
                        aria-controls="${id}-panel" aria-selected="false" tabindex="-1">${(languageInfo[lang] || { label: lang }).label}</button>
                `).join('')}
            </div>
            <div class="code-panel" id="${id}-panel" role="tabpanel" aria-labelledby="${id}-title">
                <pre><code class="loading">Loading…</code></pre>
            </div>`;

        const tabs = [...card.querySelectorAll('.tab')];
        tabs.forEach((tab, i) => {
            tab.addEventListener('click', () => show(card, algo, tab.dataset.lang));
            tab.addEventListener('keydown', e => {
                const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                if (!step) return;
                const next = tabs[(i + step + tabs.length) % tabs.length];
                next.focus();
                next.click();
            });
        });

        container.appendChild(card);
        show(card, algo, algo.languages[0]);

        // Quick-access link at the top of the page
        if (jumpList) {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = `#${card.id}`;
            a.textContent = algo.title;
            li.appendChild(a);
            jumpList.appendChild(li);
        }
    });

    // The cards are built here, so a link like algorithms.html#dijkstra
    // has to be scrolled to once they exist.
    if (location.hash) {
        const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) requestAnimationFrame(() => target.scrollIntoView());
    }

    // Cards are added after main.js has set up its observer, so reveal them here.
    if (document.documentElement.classList.contains('js-reveal')) {
        // Two frames: let the hidden state paint first so the transition runs.
        requestAnimationFrame(() => requestAnimationFrame(() => {
            container.querySelectorAll('[data-reveal]').forEach((el, i) => {
                el.style.setProperty('--delay', `${i * 0.06}s`);
                el.classList.add('is-visible');
            });
        }));
    }
})();
