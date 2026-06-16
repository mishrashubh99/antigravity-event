import time
import requests
import feedparser
import csv
import json
import hashlib
from bs4 import BeautifulSoup
import os

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CSV_PATH = "bigquery_release_notes.csv"
JSON_PATH = "bigquery_release_notes.json"

def generate_id(date_str, text_content):
    hash_input = f"{date_str}_{text_content[:100]}"
    return hashlib.md5(hash_input.encode('utf-8')).hexdigest()

def parse_and_export():
    print("Fetching feed data...")
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        feed_data = feedparser.parse(response.content)
    except Exception as e:
        print(f"Error fetching feed: {e}")
        return False

    all_updates = []
    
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
            
        soup = BeautifulSoup(html_content, 'html.parser')
        
        current_type = "General"
        current_elements = []
        
        for child in list(soup.children):
            if child.name == 'h3':
                if current_elements:
                    group_soup = BeautifulSoup("", "html.parser")
                    for el in current_elements:
                        group_soup.append(el)
                    
                    plain_text = group_soup.get_text().strip()
                    if plain_text:
                        all_updates.append({
                            "id": generate_id(date_title, plain_text),
                            "date": date_title,
                            "type": current_type,
                            "description": plain_text,
                            "html_content": str(group_soup),
                            "documentation_link": entry_link
                        })
                
                current_type = child.get_text().strip()
                # Normalize types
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
                    p = soup.new_tag("p")
                    p.string = child.strip()
                    current_elements.append(p)

        # Append last group
        if current_elements:
            group_soup = BeautifulSoup("", "html.parser")
            for el in current_elements:
                group_soup.append(el)
            
            plain_text = group_soup.get_text().strip()
            if plain_text:
                all_updates.append({
                    "id": generate_id(date_title, plain_text),
                    "date": date_title,
                    "type": current_type,
                    "description": plain_text,
                    "html_content": str(group_soup),
                    "documentation_link": entry_link
                })
                
    # Write to CSV
    print(f"Writing {len(all_updates)} rows to CSV...")
    with open(CSV_PATH, 'w', newline='', encoding='utf-8') as csvfile:
        fieldnames = ['id', 'date', 'type', 'description', 'html_content', 'documentation_link']
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        writer.writeheader()
        for update in all_updates:
            writer.writerow(update)
            
    # Write to JSON
    print(f"Writing {len(all_updates)} items to JSON...")
    with open(JSON_PATH, 'w', encoding='utf-8') as jsonfile:
        json.dump(all_updates, jsonfile, indent=2, ensure_ascii=False)
        
    print("Export complete!")
    return True

if __name__ == "__main__":
    parse_and_export()
