
// A simple in-memory search indexer and searcher running in a worker.
// This is a simplified implementation for demonstration purposes.
// For a production app, consider a more robust library like FlexSearch or a managed service.

let invertedIndex = {}; // { token: { docId: tf, ... } }
let documentStore = {}; // { docId: { id, title, slug, ... } }
let fieldLengths = {}; // { docId: length, ... }
let totalDocs = 0;
let avgDocLength = 0;
let prefixMap = {}; // { prefix: [tokenId, ...], ... }

const STOP_WORDS = new Set(['and', 'or', 'the', 'a', 'an', 'in', 'is', 'it']);
const PREFIX_MIN_LENGTH = 2;
const PREFIX_MAX_LENGTH = 12;

function tokenize(text) {
    if (!text) return [];
    return text
        .toLowerCase()
        .replace(/[^\w\s-]/g, '') // remove punctuation except word chars, spaces, hyphens
        .split(/\s+/)
        .filter(token => token.length > 1 && !STOP_WORDS.has(token));
}

function updatePrefixMap(token, docId) {
    for (let i = PREFIX_MIN_LENGTH; i <= Math.min(token.length, PREFIX_MAX_LENGTH); i++) {
        const prefix = token.substring(0, i);
        if (!prefixMap[prefix]) {
            prefixMap[prefix] = new Set();
        }
        prefixMap[prefix].add(docId);
    }
}


function createIndex(documents) {
    invertedIndex = {};
    documentStore = {};
    fieldLengths = {};
    prefixMap = {};

    totalDocs = documents.length;
    let totalLength = 0;

    documents.forEach(doc => {
        documentStore[doc.id] = doc;
        const tokens = {
            name: tokenize(doc.name),
            description: tokenize(doc.description),
            category: tokenize(doc.category),
            brand: tokenize(doc.brand),
            features: doc.features ? doc.features.flatMap(f => tokenize(f)) : [],
            variants: doc.variants ? doc.variants.flatMap(v => tokenize(v)) : [],
        };

        const docTokens = new Set();
        let docLength = 0;

        for (const field in tokens) {
            tokens[field].forEach(token => {
                if (!invertedIndex[token]) {
                    invertedIndex[token] = {};
                }
                if (!invertedIndex[token][doc.id]) {
                    invertedIndex[token][doc.id] = 0;
                }
                invertedIndex[token][doc.id]++; // Term Frequency (TF)
                docTokens.add(token);
                updatePrefixMap(token, doc.id);
            });
            docLength += tokens[field].length;
        }
        fieldLengths[doc.id] = docLength;
        totalLength += docLength;
    });

    avgDocLength = totalDocs > 0 ? totalLength / totalDocs : 0;
    
    // Convert prefix map sets to arrays for easier use
    for (const prefix in prefixMap) {
        prefixMap[prefix] = Array.from(prefixMap[prefix]);
    }

    self.postMessage({ type: 'indexCreated' });
}

function search(query) {
    const queryTokens = tokenize(query);
    if (queryTokens.length === 0) {
        self.postMessage({ type: 'searchResults', payload: [] });
        return;
    }

    const scores = {};
    const matchedDocs = new Set();

    queryTokens.forEach(token => {
        // Exact matches
        if (invertedIndex[token]) {
            Object.keys(invertedIndex[token]).forEach(docId => {
                matchedDocs.add(docId);
            });
        }
        // Prefix matches for the last token
        if (prefixMap[token]) {
             prefixMap[token].forEach(docId => matchedDocs.add(docId));
        }
    });

    matchedDocs.forEach(docId => {
        let score = 0;
        const doc = documentStore[docId];

        queryTokens.forEach(token => {
            let tokenScore = 0;
            const docLength = fieldLengths[docId] || avgDocLength;

            // Basic TF-IDF like scoring
            if (invertedIndex[token] && invertedIndex[token][docId]) {
                const tf = invertedIndex[token][docId];
                const numDocsWithTerm = Object.keys(invertedIndex[token]).length;
                const idf = Math.log(totalDocs / (1 + numDocsWithTerm));
                
                // BM25-like normalization (simplified)
                const k1 = 1.5;
                const b = 0.75;
                tokenScore = idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (docLength / avgDocLength)));
            }

            // Field-level boosts
            if (doc.name && tokenize(doc.name).includes(token)) tokenScore *= 3;
            if (doc.category && tokenize(doc.category).includes(token)) tokenScore *= 2;
            if (doc.brand && tokenize(doc.brand).includes(token)) tokenScore *= 2;
            if (doc.variants && doc.variants.some(v => tokenize(v).includes(token))) tokenScore *= 4; // SKU boost

            score += tokenScore;
        });

        // Boost for exact name match
        if (doc.name.toLowerCase() === query.toLowerCase()) {
            score *= 5;
        }

        scores[docId] = score;
    });

    const sortedDocs = Object.keys(scores)
        .sort((a, b) => scores[b] - scores[a])
        .map(docId => documentStore[docId]);

    self.postMessage({ type: 'searchResults', payload: sortedDocs.slice(0, 50) }); // Limit results
}


function autocomplete(data) {
    const { query, limit = 5 } = data;
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.length < PREFIX_MIN_LENGTH) {
        self.postMessage({ type: 'autocompleteResults', payload: [] });
        return;
    }
    
    const suggestions = new Set();

    // 1. Check prefixes
    if (prefixMap[lowerQuery]) {
        // Find all tokens that start with the query
        Object.keys(invertedIndex).forEach(token => {
            if (token.startsWith(lowerQuery)) {
                suggestions.add(token);
            }
        });
    }

    // 2. Add product names that start with the query
    Object.values(documentStore).forEach(doc => {
        if (doc.name.toLowerCase().startsWith(lowerQuery)) {
            suggestions.add(doc.name);
        }
    });

    const sortedSuggestions = Array.from(suggestions)
        .sort((a, b) => a.length - b.length) // Shorter suggestions first
        .slice(0, limit);
        
    self.postMessage({ type: 'autocompleteResults', payload: sortedSuggestions });
}


self.onmessage = function(e) {
    const { type, payload } = e.data;
    switch (type) {
        case 'createIndex':
            createIndex(payload);
            break;
        case 'search':
            search(payload);
            break;
        case 'autocomplete':
            autocomplete(payload);
            break;
        default:
            console.error(`Unknown worker message type: ${type}`);
    }
};
