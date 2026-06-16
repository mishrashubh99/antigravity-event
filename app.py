import time
import requests
import feedparser
from bs4 import BeautifulSoup
from flask import Flask, render_template, jsonify, request
import re
import hashlib

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache for feed data
feed_cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION_SECS = 300 # 5 minutes

def generate_id(date_str, text_content):
    """Generates a stable unique ID for a release note item."""
    hash_input = f"{date_str}_{text_content[:100]}"
    return hashlib.md5(hash_input.encode('utf-8')).hexdigest()

def clean_html_content(html_soup):
    """Adjusts link attributes and cleans up the HTML for safe rendering."""
    for link in html_soup.find_all('a'):
        link['target'] = '_blank'
        link['rel'] = 'noopener noreferrer'
        # Convert relative docs links if any to absolute
        if link.get('href', '').startswith('/'):
            link['href'] = 'https://cloud.google.com' + link['href']
    return str(html_soup)

def parse_release_notes():
    """Fetches and parses the BigQuery release notes RSS feed."""
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        feed_data = feedparser.parse(response.content)
    except Exception as e:
        print(f"Error fetching feed: {e}")
        return None

    parsed_dates = []
    all_updates = []
    
    # Statistics
    stats = {
        "Feature": 0,
        "Issue": 0,
        "Deprecated": 0,
        "Changed": 0,
        "General": 0
    }

    for entry in feed_data.entries:
        date_title = entry.title # e.g. "June 15, 2026"
        entry_link = entry.link
        
        # Get content
        html_content = ""
        if 'content' in entry and len(entry.content) > 0:
            html_content = entry.content[0].value
        elif 'summary' in entry:
            html_content = entry.summary
            
        if not html_content:
            continue
            
        # Parse HTML to separate updates by <h3>
        soup = BeautifulSoup(html_content, 'html.parser')
        
        current_type = "General"
        current_elements = []
        
        # We want to group everything under each <h3>
        # We can iterate through the elements inside the body
        for child in list(soup.children):
            if child.name == 'h3':
                # Save previous group if it exists
                if current_elements:
                    # Create html representation of elements
                    group_soup = BeautifulSoup("", "html.parser")
                    for el in current_elements:
                        group_soup.append(el)
                    
                    cleaned_html = clean_html_content(group_soup)
                    plain_text = group_soup.get_text().strip()
                    
                    if plain_text:
                        stats[current_type] = stats.get(current_type, 0) + 1
                        update_id = generate_id(date_title, plain_text)
                        
                        all_updates.append({
                            "id": update_id,
                            "date": date_title,
                            "type": current_type,
                            "content_html": cleaned_html,
                            "plain_text": plain_text,
                            "link": entry_link
                        })
                
                current_type = child.get_text().strip()
                # Normalize types to match stats categories
                if "Feature" in current_type:
                    current_type = "Feature"
                elif "Issue" in current_type or "Fix" in current_type or "Bug" in current_type:
                    current_type = "Issue"
                elif "Deprecat" in current_type:
                    current_type = "Deprecated"
                elif "Chang" in current_type:
                    current_type = "Changed"
                else:
                    current_type = "General"
                    
                current_elements = []
            elif child.name in ['p', 'ul', 'ol', 'pre', 'div', 'span'] or (not child.name and child.strip()):
                if child.name:
                    current_elements.append(child)
                else:
                    # Wrap raw text node in a paragraph
                    p = soup.new_tag("p")
                    p.string = child.strip()
                    current_elements.append(p)

        # Append the last group
        if current_elements:
            group_soup = BeautifulSoup("", "html.parser")
            for el in current_elements:
                group_soup.append(el)
            
            cleaned_html = clean_html_content(group_soup)
            plain_text = group_soup.get_text().strip()
            
            if plain_text:
                stats[current_type] = stats.get(current_type, 0) + 1
                update_id = generate_id(date_title, plain_text)
                
                all_updates.append({
                    "id": update_id,
                    "date": date_title,
                    "type": current_type,
                    "content_html": cleaned_html,
                    "plain_text": plain_text,
                    "link": entry_link
                })
                
    # Format and group updates by date
    grouped_updates = {}
    for update in all_updates:
        dt = update["date"]
        if dt not in grouped_updates:
            grouped_updates[dt] = []
        grouped_updates[dt].append(update)
        
    grouped_list = []
    for dt, items in grouped_updates.items():
        grouped_list.append({
            "date": dt,
            "items": items
        })
        
    # Sort grouped list by date (feedparser usually gives them descending, so we maintain that order)
    return {
        "grouped": grouped_list,
        "flat_list": all_updates,
        "stats": stats,
        "total_updates": len(all_updates)
    }

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    now = time.time()
    force_refresh = request.args.get('refresh') == 'true'
    
    # Check cache
    if not force_refresh and feed_cache["data"] and (now - feed_cache["last_fetched"] < CACHE_DURATION_SECS):
        return jsonify({
            "success": True,
            "cached": True,
            "last_fetched": feed_cache["last_fetched"],
            "data": feed_cache["data"]
        })
        
    data = parse_release_notes()
    if data:
        feed_cache["data"] = data
        feed_cache["last_fetched"] = now
        return jsonify({
            "success": True,
            "cached": False,
            "last_fetched": now,
            "data": data
        })
    else:
        # If fetch fails, return cache if available
        if feed_cache["data"]:
            return jsonify({
                "success": True,
                "cached": True,
                "error": "Failed to fetch fresh data. Returning cached notes.",
                "last_fetched": feed_cache["last_fetched"],
                "data": feed_cache["data"]
            })
        return jsonify({
            "success": False,
            "error": "Failed to retrieve release notes and no cached data is available."
        }), 500

if __name__ == '__main__':
    # Running on 5001 to avoid AirPlay port conflict on macOS
    app.run(debug=True, host='127.0.0.1', port=5001)
