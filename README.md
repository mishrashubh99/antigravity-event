# BigQuery Release Notes Explorer ⚡

A modern, high-fidelity web application built with **Python Flask** and **Vanilla Web technologies** (HTML5, CSS3, JavaScript) that parses, groups, search-filters, and shares Google Cloud BigQuery release notes. 

Additionally, this repository contains a Kaggle-ready structured dataset of BigQuery release note events.

---

## 🚀 Features

- **Granular Parsing**: Splitting compound daily releases into discrete update events (e.g. *Feature*, *Issue*, *Deprecated*, *Changed*) using BeautifulSoup.
- **Modern Dashboard**: A gorgeous space-dark themed UI with HSL colors, card glow effects, and a glassmorphic layout.
- **Dynamic Live Search**: Client-side filtering across update text, publication dates, and update categories.
- **X (Twitter) Integration**: Open an interactive tweet composer overlay with a character progress bar (280-char limit) and edit pre-filled release summaries before posting.
- **Copy Link**: Copy the direct official GCP documentation link for any update with simple toast notifications.
- **Local In-Memory Cache**: 5-minute caching to reduce network load and prevent API throttling.

---

## 📁 Repository Structure

```
agy-cli-projects/
├── app.py                         # Flask application & RSS parsing backend
├── generate_kaggle_dataset.py     # Script to generate CSV/JSON datasets
├── bigquery_release_notes.csv     # Extracted Kaggle dataset (CSV)
├── bigquery_release_notes.json    # Extracted Kaggle dataset (JSON)
├── kaggle_dataset_description.md  # Dataset documentation for Kaggle upload
├── templates/
│   └── index.html                 # Semantic HTML5 dashboard template
└── static/
    ├── css/
    │   └── styles.css             # Glassmorphic UI styling
    └── js/
        └── main.js                # Search, modal, and copy logic
```

---

## 🛠️ Setup & Local Running

1. **Install Dependencies**:
   Ensure you have Python 3 and pip installed. Run:
   ```bash
   pip install flask requests feedparser beautifulsoup4
   ```

2. **Start the Flask Server**:
   To start the app locally, run:
   ```bash
   python3 app.py
   ```
   *Note: The app is configured to run on port `5001` to avoid macOS AirPlay default port (`5000`) conflicts.*

3. **Access the App**:
   Open your browser and navigate to: **[http://127.0.0.1:5001/](http://127.0.0.1:5001/)**

---

## 📊 Kaggle Profile Integration

This repository includes a dataset of BigQuery release notes. To add it to your Kaggle profile:
1. Go to **[kaggle.com/datasets/new](https://kaggle.com/datasets/new)**.
2. Upload the `bigquery_release_notes.csv` file.
3. Name it **"Google Cloud BigQuery Release Notes"**.
4. Use the contents of `kaggle_dataset_description.md` as the description.

---

## 🔗 Git Integration

To push this project to your GitHub account:
```bash
git push -u origin main
```
The remote repository is configured to:
`https://github.com/mishrashubh99/antigravity-event-talks-app.git`
