document.addEventListener('DOMContentLoaded', () => {
    // Application State
    let releaseData = null;
    let activeFilter = 'all';
    let searchQuery = '';
    let selectedUpdateForTweet = null;

    // DOM Elements
    const feedContent = document.getElementById('feed-content');
    const feedLoading = document.getElementById('feed-loading');
    const feedError = document.getElementById('feed-error');
    const feedEmpty = document.getElementById('feed-empty');
    const errorMessage = document.getElementById('error-message');
    const retryBtn = document.getElementById('retry-btn');
    const resetFiltersBtn = document.getElementById('reset-filters-btn');
    
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = refreshBtn.querySelector('.icon-refresh');
    const lastUpdatedTime = document.getElementById('last-updated-time');
    
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    const filterPills = document.querySelectorAll('.filter-pill');
    
    // Stats elements
    const statTotal = document.querySelector('#stat-total .stat-value');
    const statFeatures = document.getElementById('stat-features');
    const statIssues = document.getElementById('stat-issues');
    const statDeprecations = document.getElementById('stat-deprecations');
    const statChanged = document.getElementById('stat-changed');
    const miniStatCards = document.querySelectorAll('.mini-stat-card');

    // Tweet Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const closeTweetModal = document.getElementById('close-tweet-modal');
    const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
    const publishTweetBtn = document.getElementById('publish-tweet-btn');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCount = document.getElementById('char-count');
    const charProgress = document.getElementById('char-progress');
    const charCountText = document.querySelector('.char-count-text');
    const tweetWarning = document.getElementById('tweet-warning');

    // Toast element
    const toast = document.getElementById('toast-notification');
    const toastText = document.getElementById('toast-text');

    // Initialize Application
    fetchReleaseNotes();

    // Event Listeners
    refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));
    retryBtn.addEventListener('click', () => fetchReleaseNotes(true));
    resetFiltersBtn.addEventListener('click', resetFilters);
    
    // Search inputs
    searchInput.addEventListener('input', handleSearchInput);
    clearSearchBtn.addEventListener('click', clearSearch);
    
    // Filter pills
    filterPills.forEach(pill => {
        pill.addEventListener('click', (e) => {
            filterPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            activeFilter = pill.getAttribute('data-type');
            renderFeed();
        });
    });

    // Sidebar stat clicks filter items
    miniStatCards.forEach(card => {
        card.addEventListener('click', () => {
            const filterType = card.getAttribute('data-filter');
            // Find matching filter pill and trigger click
            const pill = document.querySelector(`.filter-pill[data-type="${filterType}"]`);
            if (pill) pill.click();
        });
    });

    // Tweet Modal Listeners
    closeTweetModal.addEventListener('click', hideTweetModal);
    cancelTweetBtn.addEventListener('click', hideTweetModal);
    tweetTextarea.addEventListener('input', handleTweetTextChange);
    publishTweetBtn.addEventListener('click', publishTweet);

    // Close modal on overlay click
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) hideTweetModal();
    });

    // ESC key to close modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && tweetModal.classList.contains('active')) {
            hideTweetModal();
        }
    });

    // Fetch Release Notes
    function fetchReleaseNotes(force = false) {
        showState('loading');
        refreshIcon.classList.add('spinning');
        refreshBtn.disabled = true;

        const url = force ? '/api/release-notes?refresh=true' : '/api/release-notes';

        fetch(url)
            .then(response => {
                if (!response.ok) throw new Error('Network response was not ok');
                return response.json();
            })
            .then(json => {
                if (json.success) {
                    releaseData = json.data;
                    updateStats(releaseData.stats, releaseData.total_updates);
                    updateLastFetched(json.last_fetched);
                    renderFeed();
                } else {
                    throw new Error(json.error || 'Failed to fetch release notes');
                }
            })
            .catch(error => {
                console.error('Fetch error:', error);
                errorMessage.textContent = error.message || 'Could not retrieve release notes from the Google Cloud RSS feed.';
                showState('error');
            })
            .finally(() => {
                refreshIcon.classList.remove('spinning');
                refreshBtn.disabled = false;
            });
    }

    // Reset all filters and search
    function resetFilters() {
        searchInput.value = '';
        clearSearchBtn.style.display = 'none';
        searchQuery = '';
        
        filterPills.forEach(p => p.classList.remove('active'));
        const allPill = document.querySelector('.filter-pill[data-type="all"]');
        if (allPill) allPill.classList.add('active');
        activeFilter = 'all';
        
        renderFeed();
    }

    // Handle Search Input
    function handleSearchInput(e) {
        searchQuery = e.target.value.toLowerCase().trim();
        clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
        renderFeed();
    }

    // Clear Search Input
    function clearSearch() {
        searchInput.value = '';
        clearSearchBtn.style.display = 'none';
        searchQuery = '';
        renderFeed();
    }

    // Update Stats counters
    function updateStats(stats, total) {
        statTotal.textContent = total || 0;
        statFeatures.textContent = stats.Feature || 0;
        statIssues.textContent = stats.Issue || 0;
        statDeprecations.textContent = stats.Deprecated || 0;
        statChanged.textContent = stats.Changed || 0;
    }

    // Update Last Fetched Timestamp
    function updateLastFetched(timestamp) {
        const date = new Date(timestamp * 1000);
        lastUpdatedTime.textContent = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }

    // Show different states (loading, content, error, empty)
    function showState(state) {
        feedLoading.style.display = state === 'loading' ? 'flex' : 'none';
        feedError.style.display = state === 'error' ? 'flex' : 'none';
        feedEmpty.style.display = state === 'empty' ? 'flex' : 'none';
        feedContent.style.display = state === 'content' ? 'flex' : 'none';
    }

    // Render Feed List
    function renderFeed() {
        if (!releaseData || !releaseData.grouped) {
            showState('error');
            return;
        }

        feedContent.innerHTML = '';
        let totalVisibleItems = 0;

        // Loop over date groups
        releaseData.grouped.forEach(group => {
            const filteredItems = group.items.filter(item => {
                // Type filter
                const matchesType = activeFilter === 'all' || item.type === activeFilter;
                
                // Search filter (searches title/date and text content)
                const matchesSearch = !searchQuery || 
                    item.plain_text.toLowerCase().includes(searchQuery) ||
                    item.date.toLowerCase().includes(searchQuery) ||
                    item.type.toLowerCase().includes(searchQuery);
                
                return matchesType && matchesSearch;
            });

            if (filteredItems.length > 0) {
                totalVisibleItems += filteredItems.length;

                // Create Date Group Element
                const dateGroup = document.createElement('div');
                dateGroup.className = 'date-group';
                
                // Date Header
                const dateHeader = document.createElement('div');
                dateHeader.className = 'date-header';
                dateHeader.innerHTML = `
                    <div class="date-text">${group.date}</div>
                    <div class="date-line"></div>
                `;
                dateGroup.appendChild(dateHeader);

                // Cards Grid
                const cardsGrid = document.createElement('div');
                cardsGrid.className = 'cards-grid';

                filteredItems.forEach(item => {
                    const card = createUpdateCard(item);
                    cardsGrid.appendChild(card);
                });

                dateGroup.appendChild(cardsGrid);
                feedContent.appendChild(dateGroup);
            }
        });

        if (totalVisibleItems === 0) {
            showState('empty');
        } else {
            showState('content');
        }
    }

    // Create individual Card Element
    function createUpdateCard(item) {
        const card = document.createElement('div');
        card.className = `update-card card-${item.type.toLowerCase()}`;
        card.setAttribute('data-id', item.id);

        // Header
        const header = document.createElement('div');
        header.className = 'card-header';
        
        const badge = document.createElement('span');
        badge.className = `badge badge-${item.type.toLowerCase()}`;
        badge.textContent = item.type;
        header.appendChild(badge);

        const actions = document.createElement('div');
        actions.className = 'card-actions';

        // Copy link action button
        const copyBtn = document.createElement('button');
        copyBtn.className = 'card-action-btn';
        copyBtn.title = 'Copy reference link';
        copyBtn.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
            </svg>
        `;
        copyBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            copyToClipboard(item.link);
        });
        actions.appendChild(copyBtn);
        header.appendChild(actions);
        card.appendChild(header);

        // Body
        const body = document.createElement('div');
        body.className = 'card-body';
        body.innerHTML = item.content_html;
        card.appendChild(body);

        // Footer
        const footer = document.createElement('div');
        footer.className = 'card-footer';

        const sourceLink = document.createElement('a');
        sourceLink.className = 'update-source-link';
        sourceLink.href = item.link;
        sourceLink.target = '_blank';
        sourceLink.rel = 'noopener noreferrer';
        sourceLink.innerHTML = `
            <span>docs.cloud.google.com</span>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                <polyline points="15 3 21 3 21 9"/>
                <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
        `;
        footer.appendChild(sourceLink);

        // Tweet Share button
        const tweetBtn = document.createElement('button');
        tweetBtn.className = 'tweet-btn';
        tweetBtn.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            <span>Tweet</span>
        `;
        tweetBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openTweetComposer(item);
        });
        footer.appendChild(tweetBtn);
        card.appendChild(footer);

        return card;
    }

    // Copy to clipboard helper
    function copyToClipboard(text) {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(() => {
                showToast('Link copied to clipboard!');
            }).catch(err => {
                fallbackCopy(text);
            });
        } else {
            fallbackCopy(text);
        }
    }

    function fallbackCopy(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            showToast('Link copied to clipboard!');
        } catch (err) {
            console.error('Fallback copy failed', err);
        }
        document.body.removeChild(textArea);
    }

    // Show Toast Notification
    function showToast(message) {
        toastText.textContent = message;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // Open Tweet Composer Modal
    function openTweetComposer(item) {
        selectedUpdateForTweet = item;
        
        // Build pre-filled text
        // Twitter allows 280 characters. Let's create a dynamic tweet:
        // "🚀 New BigQuery Feature (June 15, 2026):\n[Snippet]\n\nLink: [Link] #BigQuery #GCP"
        const emoji = item.type === 'Feature' ? '🚀' : (item.type === 'Issue' ? '🔧' : (item.type === 'Deprecated' ? '⚠️' : '⚡'));
        const header = `${emoji} BigQuery ${item.type} (${item.date}):\n`;
        const footer = `\n\nLink: ${item.link} #BigQuery #GoogleCloud`;
        
        // Determine available length for snippet
        const baseLength = header.length + footer.length;
        const availableSnippetLength = 280 - baseLength;
        
        let snippet = item.plain_text;
        if (snippet.length > availableSnippetLength) {
            snippet = snippet.substring(0, availableSnippetLength - 3) + '...';
        }
        
        tweetTextarea.value = `${header}${snippet}${footer}`;
        
        // Show modal
        tweetModal.classList.add('active');
        tweetModal.setAttribute('aria-hidden', 'false');
        tweetTextarea.focus();
        
        // Trigger character recalculation
        handleTweetTextChange();
    }

    function hideTweetModal() {
        tweetModal.classList.remove('active');
        tweetModal.setAttribute('aria-hidden', 'true');
        selectedUpdateForTweet = null;
    }

    // Handle tweet character count dynamic updates
    function handleTweetTextChange() {
        const text = tweetTextarea.value;
        const count = text.length;
        charCount.textContent = count;
        
        // Update character count classes & progress bar
        const percentage = Math.min((count / 280) * 100, 100);
        charProgress.style.width = `${percentage}%`;
        
        // Color classes
        charProgress.classList.remove('warning', 'danger');
        charCountText.classList.remove('over');
        tweetWarning.style.display = 'none';
        publishTweetBtn.disabled = false;

        if (count > 280) {
            charProgress.classList.add('danger');
            charCountText.classList.add('over');
            tweetWarning.style.display = 'block';
            // We still allow clicking "Post" but warn them that Twitter might reject it or truncate it
        } else if (count > 250) {
            charProgress.classList.add('warning');
        }
    }

    // Launch Twitter Intent
    function publishTweet() {
        const text = tweetTextarea.value;
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        
        window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
        hideTweetModal();
        showToast('Redirected to Twitter composer!');
    }
});
